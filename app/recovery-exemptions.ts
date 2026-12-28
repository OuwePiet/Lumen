import "server-only"
import {listPrivateJson, putPrivateJson} from "./via-private-blob"

function prefix(key:string) {
  if (!/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(key)) throw new Error("Invalid account")
  return "via-recovery/exemptions/"+(process.env.VERCEL_ENV === "production" ? "production":"preview")+"/"+key+"/"
}

// Consecutive immutable versions prevent stale administrator tabs overwriting newer decisions.
export async function exemption(key:string) {
  const result = await listPrivateJson(prefix(key),100)
  if (!result.ok) throw new Error("Storage unavailable")
  const rows = result.items as {version:number;active:boolean;key:string}[]
  rows.sort((a,b)=>a.version-b.version)
  if (rows.some((row,i)=>row.version!==i+1 || row.key!==key || typeof row.active!=="boolean"))
    throw new Error("Incomplete exemptions")
  return {version:rows.length,active:rows.at(-1)?.active ?? false}
}

export async function changeExemption(key:string, version:number, active:boolean, owner:string) {
  const current = await exemption(key)
  if (current.version!==version || current.active===active || version>=99) return false
  const next=version+1
  const written=await putPrivateJson(prefix(key)+next+".json",{key,owner,active,version:next,time:Date.now()})
  if (!written.ok) return false
  const saved = await exemption(key)
  return saved.version === next && saved.active === active
}
