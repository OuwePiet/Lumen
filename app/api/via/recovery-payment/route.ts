import { NextResponse } from "next/server"
import { paymentState, RECOVERY_RECIPIENT, RECOVERY_CREATOR_DEADLINE } from "../../../recovery-creator-payment"
import { recoveryRole, recoveryOrigin } from "../../../recovery-access"
export const dynamic = "force-dynamic"
const reply = (data: object, status = 200) => NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}})
export async function POST(request: Request) {
  const origin = new URL(request.url).origin
  const actor = request.headers.get("x-via-public-key") || ""
  const jwt = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1] || ""
  if (!recoveryOrigin(origin) ||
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
    if (actor === RECOVERY_RECIPIENT || !["status","reserve","cancel"].includes(body.action)) return reply({ok:false},400)
    return reply({ok:true,...await paymentState(actor,body.action,body.token)})
  } catch { return reply({ok:false},503) }
}
