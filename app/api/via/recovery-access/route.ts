import { NextResponse } from "next/server"
import { recoveryRole, recoveryRequestAllowed, recoveryRequestTargets, recoveryPaidRequest } from "../../../recovery-access"
import { recoveryPublicationAllows } from "../../../recovery-publication"
export const dynamic = "force-dynamic"
const headers = {"Cache-Control":"no-store"}
export async function POST(request: Request) {
  const key = request.headers.get("x-via-public-key") || ""
  const jwt = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1] || ""
  const role = recoveryRole(key) ?? (recoveryPaidRequest(request,key) ? "creator" : null)
  const deny = () => NextResponse.json({ok:false},{status:403,headers})
  if (!role || !recoveryRequestAllowed(request,key) || !jwt || jwt.length > 8192) return deny()
  try {
    const response = await fetch("https://node.deso.org/api/v0/get-user-global-metadata", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({UserPublicKeyBase58Check:key,JWT:jwt}),cache:"no-store",redirect:"error",credentials:"omit",signal:AbortSignal.timeout(8000)})
    if (!response.ok) return deny()
    const allowedTargets = recoveryRequestTargets(request,key)
    if (allowedTargets === undefined) return deny()
    if (request.headers.get("content-type")?.startsWith("application/json")) {
      const raw = await request.text()
      if (raw.length > 2048) return deny()
      const {url,postHash} = JSON.parse(raw)
      if (typeof url !== "string" || typeof postHash !== "string") return deny()
      const u = new URL(url)
      const gateways = ["nftz.mypinata.cloud","gateway.pinata.cloud","ipfs.io","dweb.link","4everland.io"]
      if (u.protocol !== "https:" || u.port || u.username || u.password || u.search || u.hash || !gateways.includes(u.hostname) || !u.pathname.startsWith("/ipfs/")) return deny()
      if (!await recoveryPublicationAllows(key,postHash,url,request)) return deny()
    }
    return NextResponse.json({ok:true,role,allowedTargets},{headers})
  } catch { return deny() }
}
