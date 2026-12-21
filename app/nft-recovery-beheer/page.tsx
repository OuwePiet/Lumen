"use client"
import { useState, useEffect, useRef } from "react"
import { useViaIdentitySession } from "../use-via-identity-session"
import { viaModernIdentity } from "../deso-identity-modern"
type InventoryRow = {url:string;type:string;status:number;bytes:number;source:string}
export default function RecoveryAdmin() {
  const session = useViaIdentitySession()
  const [verifiedKey,setVerifiedKey] = useState("")
  const [inventory,setInventory] = useState<InventoryRow[]>([])
  const [filter,setFilter] = useState("")
  const [checks,setChecks]=useState<Record<string,{status:string;bytes:number|null;checkedAt:string}>>({})
  const [checking,setChecking]=useState(false)
  const [sort,setSort]=useState("url")
  const controller=useRef<AbortController|null>(null)
  useEffect(()=>()=>controller.current?.abort(),[session?.publicKey])
  async function checkInventory(){
    if(checking||verifiedKey!==session?.publicKey)return
    const c=new AbortController();controller.current=c;setChecking(true);setChecks({})
    try{
      for(const row of inventory){
        if(c.signal.aborted)break
        let status="Onbekend",bytes:number|null=null
        try{
          const url=new URL("https://"+row.url)
          if(url.hostname!=="nftz.mypinata.cloud"||!url.pathname.startsWith("/ipfs/")||url.username||url.password)throw Error("Invalid URL")
          const response=await fetch(url.href,{method:"HEAD",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.any([c.signal,AbortSignal.timeout(10000)])})
          status=String(response.status)
          const length=response.headers.get("content-length")
          if(response.ok&&length!==null&&Number.isSafeInteger(Number(length))&&Number(length)>=0)bytes=Number(length)
          if(response.status===429){setChecks(old=>({...old,[row.url]:{status,bytes,checkedAt:new Date().toISOString()}}));break}
        }catch{if(c.signal.aborted)break}
        if(c.signal.aborted)break
        setChecks(old=>({...old,[row.url]:{status,bytes,checkedAt:new Date().toISOString()}}))
        await new Promise(resolve=>setTimeout(resolve,300))
      }
    }finally{setChecking(false)}
  }
  useEffect(()=>{setVerifiedKey("");setInventory([]);setChecks({})},[session?.publicKey])
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState("")
  async function verify() {
    setVerifiedKey("");setMessage("");setBusy(true)
    try {
      const current = await viaModernIdentity.currentUser()
      if (!current?.publicKey) {setMessage("Log eerst in op VIA.");return}
      const jwt = await viaModernIdentity.jwt()
      const result = await fetch("/api/via/recovery-admin",{
        cache:"no-store",headers:{Authorization:"Bearer "+jwt,"x-via-owner-public-key":current.publicKey}
      })
      if (!result.ok) {setMessage(result.status===503?"Beheerbeveiliging nog niet beschikbaar.":"Toegang geweigerd.");return}
      const data = await result.json()
      if(data.ok===true){setInventory(Array.isArray(data.inventory)?data.inventory:[]);setVerifiedKey(current.publicKey)}
    } catch {setMessage("Identity-verificatie niet beschikbaar.")}
    finally {setBusy(false)}
  }
  if (session?.publicKey !== "BC1YLiYZREAeJgL4337px5oGWDr1c5KKRNdd4mU5b4DKTG6MdMzqt3Q") return <p className="p-6">VIA Recovery Beheer: toegang niet beschikbaar.</p>
  return <main style={{maxWidth:950,margin:"auto",padding:24}}>
    <h1 className="text-2xl font-bold text-green-500">VIA Recovery Beheer</h1>
    <p>Uitsluitend voor OuwePiet.</p>
    <button className="rounded-lg border border-green-500 px-4 py-2 my-3" disabled={busy||!session?.publicKey} onClick={verify}>Controleer centrale Identity</button>
    <p role="status">{message}</p>
    {verifiedKey && verifiedKey===session?.publicKey && <section><h2>Identity geverifieerd</h2><details className="my-3 rounded-lg border border-green-500/40 p-3"><summary className="cursor-pointer">Handleiding Recovery Beheer</summary><p className="mt-2">Deze inventaris bevat historische onderzoeksresultaten. Zoek op CID, type of bron. Sorteer de tabel en start een actuele bereikbaarheidscontrole. Onbekende bestandsgroottes zijn geen nul bytes. De controle gebruikt HEAD-verzoeken en downloadt geen mediabestanden. Stop bij beperkingen van de opslagprovider. Bewaar historische en actuele resultaten afzonderlijk.</p></details><div className="my-4 rounded-xl border border-green-500/40 p-4">
<h3 className="text-lg font-bold">Stofkam Ultra 2 - historische inventaris</h3>
<p>{inventory.length} bestandskoppelingen | {(inventory.reduce((n,r)=>n+r.bytes,0)/1e9).toFixed(3)} GB</p>
<p>{inventory.filter(r=>r.status===200).length} eerder bereikbaar. Geen actuele bereikbaarheidstest.</p>
<input className="my-3 rounded border p-2" placeholder="Zoek CID, type of bron" value={filter} onChange={e=>setFilter(e.target.value)}/>
<div className="flex flex-wrap gap-3 my-3">
<button className="rounded border border-green-500 px-3 py-2" disabled={checking||!inventory.length} onClick={checkInventory}>Controleer actuele bereikbaarheid</button>
<button className="rounded border px-3 py-2" disabled={!checking} onClick={()=>controller.current?.abort()}>Stop controle</button>
<select className="rounded border p-2" value={sort} onChange={e=>setSort(e.target.value)}><option value="url">Sorteer op CID</option><option value="type">Bestandstype</option><option value="size">Grootste eerst</option></select>
</div>
<p role="status">{Object.keys(checks).length}/{inventory.length} gecontroleerd | {Object.values(checks).filter(r=>r.status==="200").length} HTTP 200 | {Object.values(checks).filter(r=>r.status==="Onbekend").length} onbekend | {(Object.values(checks).reduce((n,r)=>n+(r.bytes??0),0)/1e9).toFixed(3)} GB actueel gemeten</p>
<p className="text-sm opacity-80">Onbekend kan ook betekenen dat de browser de HEAD-aanvraag blokkeert. Bij HTTP 429 stopt de controle.</p>
<div className="overflow-auto max-h-96"><table className="w-full text-sm"><thead><tr><th>Bestandskoppeling</th><th>Type</th><th>Bytes</th><th>Historisch</th><th>Actueel</th></tr></thead><tbody>{inventory.filter(r=>[r.url,r.type,r.source].some(v=>v.toLowerCase().includes(filter.toLowerCase()))).sort((a,b)=>sort==="size"?b.bytes-a.bytes:sort==="type"?a.type.localeCompare(b.type):a.url.localeCompare(b.url)).map((r,i)=><tr key={i} className="border-b border-white/10"><td className="break-all p-2">{r.url}</td><td>{r.type}</td><td>{r.bytes.toLocaleString("nl-NL")}</td><td>{r.status}</td><td>{checks[r.url]?.status??"-"}</td></tr>)}</tbody></table></div>
</div><button onClick={()=>{controller.current?.abort();setVerifiedKey("");setInventory([]);setChecks({})}}>Beheer sluiten</button></section>}
  </main>
}
