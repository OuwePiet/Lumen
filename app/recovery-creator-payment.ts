import "server-only"
import {listPrivateJson,putPrivateJson} from "./via-private-blob"
import type { TransactionResponse } from "deso-protocol"
import { createHmac, timingSafeEqual } from "node:crypto"

const trialEnd = Date.parse("2027-01-01T00:00:00+01:00")
export function trialAccount(actor:string) {
  return process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "recovery-payment-preparation" &&
    actor === "BC1YLi3YU1jPgk4k6R5xvCKASZ1Ez27bej5VSDJUaTt1TLxBwTMiUL7"
}
function paymentPrefix(actor:string) {
  return (trialAccount(actor) ? "via-recovery/decus-test/" : "via-recovery/2027/")+actor+"/"
}

type CreatorQuote = { trial?:boolean; actor: string; amountNanos: number; issuedAt: number; expiresAt: number }

function quoteSecret(): string {
  const secret = process.env.VIA_RECOVERY_PAYMENT_SECRET || ""
  if (secret.length < 32) throw new Error("Payment signing unavailable")
  return secret
}

export function signCreatorQuote(quote: CreatorQuote): string {
  const payload = Buffer.from(JSON.stringify(quote)).toString("base64url")
  return payload + "." + createHmac("sha256", quoteSecret()).update(quote.trial ? "trial:"+payload : payload).digest("base64url")
}

export function verifyCreatorQuote(token: string, actor: string): CreatorQuote | null {
  try {
    if (token.length > 2048) return null
    const parts = token.split(".")
    if (parts.length !== 2) return null
    const [payload, signature] = parts
    const q = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    if (q.trial && !trialAccount(actor)) return null
    const expected = createHmac("sha256", quoteSecret()).update(q.trial ? "trial:"+payload : payload).digest()
    const supplied = Buffer.from(signature, "base64url")
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null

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

export function creatorPaymentAmount(centsPerDeso: number, price = RECOVERY_PRICE_USD_CENTS): number {
  if (!Number.isFinite(centsPerDeso) || centsPerDeso <= 0) throw new Error("Invalid DeSo exchange rate")
  const nanos = Math.ceil(price * 1_000_000_000 / centsPerDeso)
  if (!Number.isSafeInteger(nanos) || nanos <= 0) throw new Error("Invalid payment amount")
  return nanos
}

// Quotes use the official DeSo rate; the client cannot supply an amount.
export async function issueCreatorQuote(actor: string) {
  if (process.env.VIA_RECOVERY_PAYMENT_ENABLED !== "true" || Date.now() >= RECOVERY_CREATOR_DEADLINE ||
      !/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(actor) || actor === RECOVERY_RECIPIENT) throw new Error("Payment unavailable")
  quoteSecret()
  const trial = trialAccount(actor)
  const {cents} = await recoveryRate()
  const amountNanos = creatorPaymentAmount(cents,trial ? 1 : RECOVERY_PRICE_USD_CENTS)
  const issuedAt = Date.now()
  if (issuedAt >= RECOVERY_CREATOR_DEADLINE) throw new Error("Recovery is free")
  if (trial && issuedAt >= trialEnd) throw new Error("Trial ended")
  const quote = { actor, amountNanos, ...(trial ? {trial:true} : {}),
    issuedAt, expiresAt: Math.min(issuedAt + 600000, trial ? trialEnd : RECOVERY_CREATOR_DEADLINE) }
  return { ...quote, recipient: RECOVERY_RECIPIENT, token: signCreatorQuote(quote) }
}

// Entitlement is issued only after a confirmed payment and is bound to the payer.
export function signCreatorEntitlement(actor: string, transactionId: string): string {
  const payload = Buffer.from(JSON.stringify({actor,transactionId,expiresAt:RECOVERY_CREATOR_DEADLINE})).toString("base64url")
  return payload + "." + createHmac("sha256",quoteSecret()).update((trialAccount(actor) ? "trial-entitlement:" : "recovery-entitlement:")+payload).digest("base64url")
}

export function verifyCreatorEntitlement(token: string, actor: string): boolean {
  try {
    if (token.length > 2048 || Date.now() >= RECOVERY_CREATOR_DEADLINE) return false
    const parts = token.split(".")
    if (parts.length !== 2) return false
    const [payload,signature] = parts
    const expected = createHmac("sha256",quoteSecret()).update((trialAccount(actor) ? "trial-entitlement:" : "recovery-entitlement:")+payload).digest()
    const supplied = Buffer.from(signature,"base64url")
    if (supplied.length !== expected.length || !timingSafeEqual(supplied,expected)) return false
    const data = JSON.parse(Buffer.from(payload,"base64url").toString("utf8"))
    return data.actor === actor && data.expiresAt === RECOVERY_CREATOR_DEADLINE &&
      typeof data.transactionId === "string" && /^[1-9A-HJ-NP-Za-km-z]{40,70}$/.test(data.transactionId)
  } catch { return false }
}

async function nodePost(path:string, body:object) {
  const response = await fetch("https://node.deso.org/api/"+path, {
    method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(body),
    cache:"no-store", redirect:"error", signal:AbortSignal.timeout(8000)
  })
  if (!response.ok) throw new Error("DeSo unavailable")
  const data = await response.json()
  if (data.Error) throw new Error("Invalid DeSo response")
  return data
}

export async function checkRecipient() {
  const {Profile} = await nodePost("v0/get-single-profile",{Username:"Arnoud"})
  if (Profile?.Username?.toLowerCase() !== "arnoud" || Profile.PublicKeyBase58Check !== RECOVERY_RECIPIENT)
    throw new Error("Recipient mismatch")
}

export function matchesCreatorPayment(tx:TransactionResponse, actor:string, token:string) {
  const quote = verifyCreatorQuote(token,actor)
  const block = tx.BlockInfo
  if (!quote || actor === RECOVERY_RECIPIENT || tx.TransactionType !== "BASIC_TRANSFER" ||
      tx.TransactionMetadata?.TransactorPublicKeyBase58Check !== actor ||
      tx.ExtraData?.VIARecovery !== token || !/^[1-9A-HJ-NP-Za-km-z]{40,70}$/.test(tx.TransactionIDBase58Check) ||
      !/^(?!0{64})[a-f0-9]{64}$/i.test(tx.BlockHashHex) ||
      !block || !Number.isSafeInteger(block.Height) || block.Height <= 0 ||
      !Number.isSafeInteger(block.TimestampSecs) || block.TimestampSecs < Math.floor(quote.issuedAt/1000) ||
      block.TimestampSecs*1000 > Date.now() || !Array.isArray(tx.Outputs)) return false
  // Expiry gates submission. A late block must still unlock an already paid account.
  const outputs = tx.Outputs.filter(o => o.PublicKeyBase58Check === RECOVERY_RECIPIENT)
  return outputs.every(o => Number.isSafeInteger(o.AmountNanos) && o.AmountNanos > 0) &&
    outputs.reduce((total,o)=>total+o.AmountNanos,0) === quote.amountNanos
}

// The ID lookup passes a nil block in backend/routes/exchange.go. The public
// key index supplies BlockInfo and also lets us recover after a lost SDK reply.
export async function confirmedId(actor:string, token:string, blockUnconfirmed=false) {
  const quote = verifyCreatorQuote(token,actor)
  if (!quote) throw new Error("Invalid reservation")
  let cursor = 0
  for (;;) {
    const page = await nodePost("v1/transaction-info",{
      PublicKeyBase58Check:actor, LastPublicKeyTransactionIndex:cursor, Limit:50
    })
    const rows:TransactionResponse[] = page.Transactions
    if (!Array.isArray(rows)) throw new Error("Missing history")
    for (const tx of rows) {
      if (blockUnconfirmed && tx.ExtraData?.VIARecovery === token) throw new Error("Previous payment found")
      if (!matchesCreatorPayment(tx,actor,token)) continue
      const id = tx.TransactionIDBase58Check
      const detail = await nodePost("v1/transaction-info",{TransactionIDBase58Check:id})
      const record = detail.Transactions?.[0]
      if (record?.TransactionIDBase58Check === id && record.BlockHashHex === tx.BlockHashHex &&
          matchesCreatorPayment({...record,BlockInfo:tx.BlockInfo},actor,token)) return id
    }
    const next = page.LastPublicKeyTransactionIndex
    if (!Number.isSafeInteger(next) || next <= 0 || (cursor && next >= cursor) ||
        rows.some(tx => tx.BlockInfo && tx.BlockInfo.TimestampSecs < Math.floor(quote.issuedAt/1000))) return null
    cursor = next
  }
}

// Read the active account only. The SDK still calculates and validates the final fee.
export async function insufficientBalance(actor:string, amountNanos:number) {
  const data = await nodePost("v0/get-users-stateless",{PublicKeysBase58Check:[actor],SkipForLeaderboard:false})
  const user = data.UserList?.[0]
  if (user?.PublicKeyBase58Check !== actor || !Number.isSafeInteger(user.BalanceNanos) || user.BalanceNanos < 0)
    throw new Error("Cannot verify DeSo balance")
  return user.BalanceNanos <= amountNanos
}

// Only the documented DECUS preview stall can advance to slot 1. Keep slot 0
// intact and check it again on every status and reserve, including late receipts.
async function stalledTrial(actor:string,slot:number,token:string) {
  if (slot !== 0 || !trialAccount(actor)) return false
  const q = verifyCreatorQuote(token,actor)
  if (!q?.trial || q.amountNanos !== 31250000 || q.expiresAt >= Date.now() ||
      q.issuedAt < Date.parse("2026-12-28T10:41:00Z") ||
      q.issuedAt >= Date.parse("2026-12-28T10:43:00Z")) return false
  const page = await nodePost("v1/transaction-info",{
    PublicKeyBase58Check:actor, LastPublicKeyTransactionIndex:0, Limit:50
  })
  const history:TransactionResponse[] = page.Transactions
  const start = Math.floor(q.issuedAt/1000)
  return Array.isArray(history) &&
    history.some(t=>t.BlockInfo && t.BlockInfo.TimestampSecs < start) &&
    history.some(t=>t.BlockInfo?.Height === 43095723 && t.TransactionType === "AUTHORIZE_DERIVED_KEY") &&
    history.every(t=>t.ExtraData?.VIARecovery !== token && t.BlockInfo &&
      (t.BlockInfo.TimestampSecs < start || t.TransactionType === "AUTHORIZE_DERIVED_KEY"))
}

// One immutable slot per attempt.
export async function paymentState(actor:string, action:string, token?:string) {
  const prefix = paymentPrefix(actor)
  const records = await listPrivateJson(prefix,100)
  if (!records.ok) throw new Error("Storage unavailable")
  const rows = records.items as {slot:number; token?:string; cancelled?:string; entitlement?:string}[]
  const paid = rows.find(row=>row.entitlement && verifyCreatorEntitlement(row.entitlement,actor))
  if (paid) return {entitlement:paid.entitlement}
  let slot = 0
  for (;;) {
    const attempt = rows.find(row=>row.slot === slot && row.token)
    if (!attempt?.token) break
    if (rows.some(row=>row.slot === slot && row.cancelled === attempt.token)) {
      slot++
      continue
    }
    const id = await confirmedId(actor,attempt.token)
    if (id) {
      const entitlement = signCreatorEntitlement(actor,id)
      await putPrivateJson(prefix+"paid.json",{entitlement})
      return {entitlement}
    }
    if (slot === 0 && trialAccount(actor) &&
        (rows.some(row=>row.slot === 1 && row.token && !rows.some(other=>other.cancelled === row.token)) || await stalledTrial(actor,slot,attempt.token))) {
      slot++
      continue
    }
    if (action === "cancel" && token === attempt.token) {
      const result = await putPrivateJson(prefix+slot+"-cancel.json",{slot,cancelled:token})
      if (!result.ok) throw new Error("Cancellation not recorded")
      return {cancelled:true}
    }
    // A lower balance can also follow a successful transfer. Never unlock a retry on that basis.
    const previous = verifyCreatorQuote(attempt.token,actor)
    return {pending:true,...(previous?.trial && Date.now() < trialEnd ? {pendingNanos:previous.amountNanos,permissionUntil:trialEnd} : {}),insufficient:previous ? await insufficientBalance(actor,previous.amountNanos) : false}
  }
  if (trialAccount(actor)) {
    if (Date.now() >= trialEnd) return {trialEnded:true}
    // Never cancel or replace the original reservation for the full contribution.
    const original = await listPrivateJson("via-recovery/2027/"+actor+"/",100)
    if (!original.ok) throw new Error("Storage unavailable")
    const prior = original.items as {token?:string; cancelled?:string; entitlement?:string}[]
    for (const row of prior) {
      if (row.entitlement) return {pending:true}
      if (!row.token || prior.some(r=>r.cancelled === row.token)) continue
      const old = verifyCreatorQuote(row.token,actor)
      if (!old || old.expiresAt >= Date.now() || await confirmedId(actor,row.token,true)) return {pending:true}
    }
  }
  if (action === "status") {
    const quote = await issueCreatorQuote(actor)
    return await insufficientBalance(actor,quote.amountNanos) ? {insufficient:true} : {quote}
  }
  const quote = token && verifyCreatorQuote(token,actor)
  if (action !== "reserve" || !quote || !!quote.trial !== trialAccount(actor) || quote.expiresAt <= Date.now() ||
      rows.some(row=>row.cancelled === token)) return {expired:true}
  await checkRecipient()
  if (await insufficientBalance(actor,quote.amountNanos)) return {insufficient:true}
  const result = await putPrivateJson(prefix+slot+".json",{slot,token})
  return {reserved:result.ok}
}

// Owner previews never issue signed quotes or write reservations.
export async function recoveryRate() {
  await checkRecipient()
  const response = await fetch("https://node.deso.org/api/v0/get-exchange-rate", {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000)
  })
  if (!response.ok) throw new Error("Exchange rate unavailable")
  const data = await response.json()
  const cents = data.USDCentsPerDeSoExchangeRate
  return {cents,amountNanos:creatorPaymentAmount(cents),recipient:RECOVERY_RECIPIENT,checkedAt:Date.now()}
}

export async function recoveryProfile(username:string) {
  const {Profile} = await nodePost("v0/get-single-profile",{Username:username})
  if (Profile?.Username?.toLowerCase() !== username.toLowerCase() ||
      !/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(Profile.PublicKeyBase58Check)) throw new Error("Profile unavailable")
  return {username:Profile.Username as string,key:Profile.PublicKeyBase58Check as string}
}

export async function inspectRecoveryPayment(key:string) {
  const records = await listPrivateJson(paymentPrefix(key),100)
  if (!records.ok) throw new Error("Storage unavailable")
  const rows = records.items as {token?:string; cancelled?:string; entitlement?:string}[]
  if (rows.some(row=>row.entitlement && verifyCreatorEntitlement(row.entitlement,key))) return "paid"
  let pending = false
  for (const row of rows) {
    if (!row.token || rows.some(other=>other.cancelled === row.token)) continue
    if (await confirmedId(key,row.token)) return "paid"
    pending = true
  }
  return pending ? "pending" : "missing"
}
