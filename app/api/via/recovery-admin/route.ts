import { readFile } from "node:fs/promises"
import { NextResponse } from "next/server"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "no-store" }
export async function GET(request: Request) {
  const owner = process.env.VIA_RECOVERY_OWNER_PUBLIC_KEY?.trim()
  const key = request.headers.get("x-via-owner-public-key")?.trim()
  const auth = request.headers.get("authorization") || ""
  const jwt = auth.startsWith("Bearer ") ? auth.slice(7).trim() : ""
  if (!owner || !/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(owner))
    return NextResponse.json({ok:false,error:"OWNER_NOT_CONFIGURED"},{status:503,headers})
  if (key !== owner || !jwt || jwt.length > 8192)
    return NextResponse.json({ok:false},{status:403,headers})
  try {
    const verification = await fetch("https://node.deso.org/api/v0/get-user-global-metadata", {
      method:"POST", headers:{"content-type":"application/json"},
      body:JSON.stringify({UserPublicKeyBase58Check:owner,JWT:jwt}),
      cache:"no-store",redirect:"error",credentials:"omit",signal:AbortSignal.timeout(10000)
    })
    if (!verification.ok) return NextResponse.json({ok:false},{status:403,headers})
        const inventoryPath = process.env.VIA_RECOVERY_INVENTORY_PATH
    if (!inventoryPath) return NextResponse.json({ok:true,inventory:null},{headers})
    const raw = await readFile(inventoryPath,"utf8")
    const lines = raw.replace(/^\uFEFF/,"").trim().split(/\r?\n/)
    const inventory = lines.slice(1).map(line => {
      const match = line.match(/^"([^"]+)","([^"]+)","(\d+)","(\d+)","([^"]+)"$/)
      if(!match) throw new Error("Invalid inventory row")
      return {url:match[1],type:match[2],status:Number(match[3]),bytes:Number(match[4]),source:match[5]}
    })
    return NextResponse.json({ok:true,inventory},{headers})
  } catch {
    return NextResponse.json({ok:false},{status:503,headers})
  }
}
