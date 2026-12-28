import {getVercelOidcTokenSync} from "@vercel/oidc"
import { NextResponse } from "next/server"
import { recoveryRate, recoveryProfile, inspectRecoveryPayment, paymentState, RECOVERY_RECIPIENT, RECOVERY_CREATOR_DEADLINE } from "../../../recovery-creator-payment"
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
    if (body.action === "admin-rate" || body.action === "admin-lookup") {
      if (recoveryRole(actor) !== "owner") return reply({ok:false},403)
      if (body.action === "admin-rate") return reply({ok:true,...await recoveryRate()})
      if (typeof body.username !== "string" || !/^[a-zA-Z0-9_]{1,25}$/.test(body.username)) return reply({ok:false},400)
      const profile = await recoveryProfile(body.username)
      const role = recoveryRole(profile.key)
      const status = role === "public" ? "free" : role
        ? "exempt" : await inspectRecoveryPayment(profile.key)
      return reply({ok:true,...profile,status})
    }
    if (Date.now() >= RECOVERY_CREATOR_DEADLINE || recoveryRole(actor)) return reply({ok:true,paymentRequired:false})
    if (actor === RECOVERY_RECIPIENT || !["status","reserve","cancel"].includes(body.action)) return reply({ok:false},400)
    return reply({ok:true,...await paymentState(actor,body.action,body.token)})
  } catch { return reply({ok:false},503) }
}

// Temporary preview diagnostic: fixed empty prefix, no user data or server secrets returned.
export async function GET() {
  if(process.env.VERCEL_ENV!=="preview") return reply({},404)
  const id=process.env.BLOB_STORE_ID?.replace(/^store_/,"")
  let token:string|undefined
  try {token=getVercelOidcTokenSync()} catch {return reply({oidc:false})}
  if(!id||!token) return reply({store:!!id,oidc:!!token})
  const checks=await Promise.all(["12","13"].map(async version=>{
    const res=await fetch("https://vercel.com/api/blob/?prefix=via-recovery%2Fhealth%2F&limit=1",{cache:"no-store",headers:{authorization:"Bearer "+token,"x-vercel-blob-store-id":id,"x-api-version":version,"x-api-blob-request-id":id+":"+Date.now()+":"+Math.random(),"x-api-blob-request-attempt":"0"}})
    const data=await res.json().catch(()=>({}))
    return {version,status:res.status,list:Array.isArray(data.blobs),environmentDenied:String(data.error?.message).includes("environment"),code:["forbidden","store_not_found","unauthorized","bad_request"].find(c=>c===data.error?.code)}
  }))
  return reply({checks})
}
