import { NextResponse } from "next/server"
import { signCreatorEntitlement, verifyCreatorReceipt, RECOVERY_CREATOR_DEADLINE } from "../../../recovery-creator-payment"
import { recoveryRole } from "../../../recovery-access"
export const dynamic = "force-dynamic"
const reply = (data: object, status = 200) => NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}})
export async function POST(request: Request) {
  const origin = new URL(request.url).origin
  const actor = request.headers.get("x-via-public-key") || ""
  const jwt = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1] || ""
  if (!["https://viadeso.online","https://www.viadeso.online"].includes(origin) ||
      request.headers.get("origin") !== origin || request.headers.get("host") !== new URL(origin).host ||
      !/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(actor) || !jwt || jwt.length > 8192) return reply({ok:false},403)
  try {
    const raw = await request.text()
    if (raw.length > 4096) return reply({ok:false},400)
    const body = JSON.parse(raw)
    const auth = await fetch("https://node.deso.org/api/v0/get-user-global-metadata", {
      method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({UserPublicKeyBase58Check:actor,JWT:jwt}),
      cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
    })
    if (!auth.ok) return reply({ok:false},403)
    if (Date.now() >= RECOVERY_CREATOR_DEADLINE || recoveryRole(actor)) return reply({ok:true,paymentRequired:false})
    if (body.action === "verify" && typeof body.token === "string" && typeof body.transactionId === "string") {
      const confirmed = await verifyCreatorReceipt(actor,body.token,body.transactionId)
      return reply(confirmed ? {ok:true,confirmed:true,accessGranted:true,entitlement:signCreatorEntitlement(actor,body.transactionId)} : {ok:false,confirmed:false,accessGranted:false})
    }
    // Quote issuance remains locked until all access routes enforce paid entitlements.
    return reply({ok:false,code:"PAYMENT_NOT_RELEASED"},503)
  } catch { return reply({ok:false},503) }
}
