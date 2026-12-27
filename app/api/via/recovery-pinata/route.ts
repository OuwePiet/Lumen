import { NextResponse } from "next/server"
import { recoveryRole } from "../../../recovery-access"
export const dynamic = "force-dynamic"
const reply = (data: unknown, status = 200) => NextResponse.json(data, {status, headers: {"Cache-Control":"no-store"}})
export async function POST(request: Request) {
  // Never expose the shared NFTz connection to cross-origin requests.
  const origin = request.headers.get("origin")
  const host = request.headers.get("host")
  if (!["https://viadeso.online","https://www.viadeso.online"].includes(origin || "") ||
      host !== new URL(origin!).host || request.headers.get("sec-fetch-site") === "cross-site")
    return reply({error:"ACCESS_DENIED"},403)
  const key = request.headers.get("x-via-public-key") || ""
  const auth = request.headers.get("authorization") || ""
  if (recoveryRole(key) !== "owner" || !/^Bearer [^\s]{1,8192}$/.test(auth)) return reply({error:"ACCESS_DENIED"},403)
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20000)])
    const verified = await fetch("https://node.deso.org/api/v0/get-user-global-metadata", {
      method:"POST", headers:{"content-type":"application/json"},
      body:JSON.stringify({UserPublicKeyBase58Check:key,JWT:auth.slice(7)}),
      cache:"no-store", redirect:"error", signal
    })
    if (!verified.ok) return reply({error:"ACCESS_DENIED"},403)
    const fixed = request.headers.get("x-pinata-account") === "nftz"
    const token = fixed ? (process.env.VIA_RECOVERY_PINATA_JWT || "") : (request.headers.get("x-pinata-token") || "")
    if (fixed && !token) return reply({error:"PINATA_CONNECTION_NOT_CONFIGURED"},503)
    if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) || token.length > 8192) return reply({error:"INVALID_TOKEN"},400)
    const raw = await request.text()
    if (raw.length > 8192) return reply({error:"INVALID_REQUEST"},400)
    const {network, pageToken, action, cid} = JSON.parse(raw)
    if (action != null && action !== "downloadLink" && action !== "list") return reply({error:"READ_ONLY"},403)
    if (action === "downloadLink") {
      if (network !== "private" || typeof cid !== "string" || !/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})$/.test(cid)) return reply({error:"INVALID_CID"},400)
      const target = "https://nftz.mypinata.cloud/files/"+cid
      const signed = await fetch("https://api.pinata.cloud/v3/files/private/download_link", {
        method:"POST", headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",Accept:"application/json"},
        body:JSON.stringify({url:target,date:Math.floor(Date.now()/1000),expires:300,method:"GET"}),
        cache:"no-store",redirect:"error",signal
      })
      if (!signed.ok) return reply({error:"PINATA_LINK_"+signed.status},502)
      const body = await signed.json()
      if (typeof body.data !== "string") return reply({error:"INVALID_LINK"},502)
      const link = new URL(body.data)
      if (link.origin+link.pathname !== target || link.username || link.password || link.hash || !link.searchParams.has("X-Signature")) return reply({error:"INVALID_LINK"},502)
      return reply({url:link.href})
    }
    if (network !== "public" && network !== "private") return reply({error:"INVALID_NETWORK"},400)
    if (pageToken != null && (typeof pageToken !== "string" || pageToken.length > 4096)) return reply({error:"INVALID_CURSOR"},400)
    const url = new URL("https://api.pinata.cloud/v3/files/"+network)
    url.searchParams.set("limit","100")
    if (pageToken) url.searchParams.set("pageToken",pageToken)
    const result = await fetch(url,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store",redirect:"error",signal})
    if (!result.ok) return reply({error:"PINATA_"+result.status},result.status === 429 ? 429 : 502)
    const body = await result.json()
    if (!Array.isArray(body?.data?.files)) return reply({error:"INVALID_RESPONSE"},502)
    const files = body.data.files.map((f: Record<string,unknown>) => ({id:f.id,cid:f.cid,name:f.name,size:f.size,network,created_at:f.created_at,number_of_files:f.number_of_files,mime_type:f.mime_type,group_id:f.group_id}))
    return reply({files,nextPageToken:body.data.next_page_token ?? null})
  } catch { return reply({error:"INVENTORY_FAILED"},502) }
}
