"use client"
import { viaModernIdentity } from "./deso-identity-modern"

export type RecoveryQuote = {
  trial?:boolean
  actor:string
  recipient:string
  amountNanos:number
  expiresAt:number
  token:string
}

export async function sendRecoveryPayment(actor:string, quote:RecoveryQuote) {
  if (actor !== quote.actor || Date.now() >= quote.expiresAt ||
      !Number.isSafeInteger(quote.amountNanos) || quote.amountNanos <= 0 ||
      quote.recipient !== "BC1YLgBND6GqfWYb8HyY3hAm2UpT8aeFv2fX41sMPAu7uuVjuSQtDju") {
    throw new Error("Invalid Recovery quote")
  }
  const params: Parameters<typeof viaModernIdentity.sendDeso>[0] = {
    SenderPublicKeyBase58Check: actor,
    RecipientPublicKeyOrUsername: quote.recipient,
    AmountNanos: quote.amountNanos,
    ExtraData: { VIARecovery: quote.token }
  }
  const result = await viaModernIdentity.sendDeso(params)
  return result.submittedTransactionResponse?.TxnHashHex
}

// Only definite failures before broadcast may release the reservation.
export function paymentFailure(error:unknown) {
  const type = (error as {type?:string})?.type
  const message = String((error as {message?:unknown})?.message ?? "")
  if (type === "NO_MONEY" || /RuleErrorInsufficientBalance|not sufficient|insufficient balance/i.test(message)) return "balance"
  if (type === "IDENTITY_WINDOW_CLOSED" || ["Active DeSo account changed","Invalid Recovery quote"].includes(message)) return "cancel"
  return "unknown"
}
