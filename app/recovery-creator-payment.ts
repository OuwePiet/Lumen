import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

type CreatorQuote = { actor: string; amountNanos: number; issuedAt: number; expiresAt: number }

function quoteSecret(): string {
  const secret = process.env.VIA_RECOVERY_PAYMENT_SECRET || ""
  if (secret.length < 32) throw new Error("Payment signing unavailable")
  return secret
}

export function signCreatorQuote(quote: CreatorQuote): string {
  const payload = Buffer.from(JSON.stringify(quote)).toString("base64url")
  return payload + "." + createHmac("sha256", quoteSecret()).update(payload).digest("base64url")
}

export function verifyCreatorQuote(token: string, actor: string): CreatorQuote | null {
  try {
    if (token.length > 2048) return null
    const parts = token.split(".")
    if (parts.length !== 2) return null
    const [payload, signature] = parts
    const expected = createHmac("sha256", quoteSecret()).update(payload).digest()
    const supplied = Buffer.from(signature, "base64url")
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null
    const q = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    if (q.actor !== actor || !Number.isSafeInteger(q.amountNanos) || q.amountNanos <= 0 ||
        !Number.isSafeInteger(q.issuedAt) || !Number.isSafeInteger(q.expiresAt) ||
        q.issuedAt > Date.now() || q.expiresAt <= q.issuedAt ||
        q.expiresAt - q.issuedAt > 600000 || q.expiresAt > RECOVERY_CREATOR_DEADLINE) return null
    return q
  } catch { return null }
}


export const RECOVERY_RECIPIENT = "BC1YLgBND6GqfWYb8HyY3hAm2UpT8aeFv2fX41sMPAu7uuVjuSQtDju"
export const RECOVERY_PRICE_USD_CENTS = 1000
export const RECOVERY_CREATOR_DEADLINE = Date.parse("2027-01-13T00:00:00+01:00")

export function creatorPaymentAmount(centsPerDeso: number): number {
  if (!Number.isFinite(centsPerDeso) || centsPerDeso <= 0) throw new Error("Invalid DeSo exchange rate")
  const nanos = Math.ceil(RECOVERY_PRICE_USD_CENTS * 1_000_000_000 / centsPerDeso)
  if (!Number.isSafeInteger(nanos) || nanos <= 0) throw new Error("Invalid payment amount")
  return nanos
}

// Quotes use the official DeSo rate; the client cannot supply an amount.
export async function issueCreatorQuote(actor: string) {
  if (process.env.VIA_RECOVERY_PAYMENT_ENABLED !== "true" || Date.now() >= RECOVERY_CREATOR_DEADLINE ||
      !/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(actor) || actor === RECOVERY_RECIPIENT) throw new Error("Payment unavailable")
  quoteSecret()
  const response = await fetch("https://node.deso.org/api/v0/get-exchange-rate", {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000)
  })
  if (!response.ok) throw new Error("Exchange rate unavailable")
  const data = await response.json()
  const issuedAt = Date.now()
  if (issuedAt >= RECOVERY_CREATOR_DEADLINE) throw new Error("Recovery is free")
  const quote = { actor, amountNanos: creatorPaymentAmount(data.USDCentsPerDeSoExchangeRate),
    issuedAt, expiresAt: Math.min(issuedAt + 600000, RECOVERY_CREATOR_DEADLINE) }
  return { ...quote, recipient: RECOVERY_RECIPIENT, token: signCreatorQuote(quote) }
}

// Entitlement is issued only after a confirmed payment and is bound to the payer.
export function signCreatorEntitlement(actor: string, transactionId: string): string {
  const payload = Buffer.from(JSON.stringify({actor,transactionId,expiresAt:RECOVERY_CREATOR_DEADLINE})).toString("base64url")
  return payload + "." + createHmac("sha256",quoteSecret()).update("recovery-entitlement:"+payload).digest("base64url")
}

export function verifyCreatorEntitlement(token: string, actor: string): boolean {
  try {
    if (token.length > 2048 || Date.now() >= RECOVERY_CREATOR_DEADLINE) return false
    const parts = token.split(".")
    if (parts.length !== 2) return false
    const [payload,signature] = parts
    const expected = createHmac("sha256",quoteSecret()).update("recovery-entitlement:"+payload).digest()
    const supplied = Buffer.from(signature,"base64url")
    if (supplied.length !== expected.length || !timingSafeEqual(supplied,expected)) return false
    const data = JSON.parse(Buffer.from(payload,"base64url").toString("utf8"))
    return data.actor === actor && data.expiresAt === RECOVERY_CREATOR_DEADLINE &&
      typeof data.transactionId === "string" && /^[1-9A-HJ-NP-Za-km-z]{40,70}$/.test(data.transactionId)
  } catch { return false }
}

// A signed quote and its confirmed chain transaction form an actor-bound receipt.
// Reusing the same receipt for the same actor is intentionally idempotent.
export async function verifyCreatorReceipt(actor: string, token: string, transactionId: string): Promise<boolean> {
  if (Date.now() >= RECOVERY_CREATOR_DEADLINE) return false
  const quote = verifyCreatorQuote(token, actor)
  if (!quote) return false
  return readConfirmedCreatorPayment(transactionId, actor, quote)
}

// Normalized evidence must originate from a verified confirmed chain transaction.
export function matchesCreatorPayment(evidence: {sender:string; recipient:string; amountNanos:number; confirmed:boolean; timestampMs:number; transactionId:string}, actor:string, quote:{amountNanos:number; issuedAt:number; expiresAt:number}, now = Date.now()): boolean {
  return now < RECOVERY_CREATOR_DEADLINE && /^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(actor) && actor !== RECOVERY_RECIPIENT && evidence.sender === actor && evidence.recipient === RECOVERY_RECIPIENT && evidence.confirmed === true && /^[1-9A-HJ-NP-Za-km-z]{40,70}$/i.test(evidence.transactionId) && Number.isSafeInteger(quote.amountNanos) && quote.amountNanos > 0 && Number.isSafeInteger(evidence.amountNanos) && evidence.amountNanos === quote.amountNanos && Number.isFinite(evidence.timestampMs) && evidence.timestampMs >= quote.issuedAt && evidence.timestampMs <= quote.expiresAt && evidence.timestampMs <= now && evidence.timestampMs < RECOVERY_CREATOR_DEADLINE
}
export async function readConfirmedCreatorPayment(transactionId: string, actor: string, quote: {amountNanos:number;issuedAt:number;expiresAt:number}): Promise<boolean> {
  if (!/^[1-9A-HJ-NP-Za-km-z]{40,70}$/.test(transactionId)) return false
  try {
    const response = await fetch("https://node.deso.org/api/v1/transaction-info", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({TransactionIDBase58Check:transactionId,IsMempool:false}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)})
    if (!response.ok) return false
    const data = await response.json()
    if (data.Error || !Array.isArray(data.Transactions)) return false
    const tx = data.Transactions.find((t: any) => t.TransactionIDBase58Check === transactionId)
    if (!tx || tx.TransactionType !== "BASIC_TRANSFER" || !/^[a-f0-9]{64}$/i.test(tx.BlockHashHex || "") || /^0+$/.test(tx.BlockHashHex) || !Number.isSafeInteger(tx.BlockInfo?.Height) || tx.BlockInfo.Height <= 0 || !Array.isArray(tx.Outputs)) return false
    const outputs = tx.Outputs.filter((o: any) => o.PublicKeyBase58Check === RECOVERY_RECIPIENT)
    if (!outputs.length || outputs.some((o: any) => !Number.isSafeInteger(o.AmountNanos) || o.AmountNanos <= 0)) return false
    return matchesCreatorPayment({sender:tx.TransactionMetadata?.TransactorPublicKeyBase58Check,recipient:RECOVERY_RECIPIENT,amountNanos:outputs.reduce((sum:number,o:any)=>sum+o.AmountNanos,0),confirmed:true,timestampMs:tx.BlockInfo.TimestampSecs*1000,transactionId},actor,quote)
  } catch { return false }
}