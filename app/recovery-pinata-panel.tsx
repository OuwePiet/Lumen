"use client"
import {useEffect,useRef,useState} from "react"
import {viaModernIdentity} from "./deso-identity-modern"
import {readRecoveryCreated,readRecoveryOwned,resolveRecoveryAccount} from "./nft-recovery-read"
type Entry = {id:string;cid:string;name:string;size:number;network:string}
export default function RecoveryPinataPanel({publicKey}:{publicKey:string}) {
  const [fixedAccount,setFixedAccount] = useState(true); const secret = useRef<HTMLInputElement>(null);const previousReport=useRef<HTMLInputElement>(null)
  const account=useRef<HTMLInputElement>(null)
  const running = useRef<AbortController|null>(null)
  const [arIds,setArIds]=useState<string[]>([]);const [files,setFiles] = useState<Entry[]>([])
  const [status,setStatus] = useState("")
  const [busy,setBusy] = useState(false)
  const [complete,setComplete] = useState(false)
  useEffect(()=>{
    const stop=()=>{running.current?.abort(); if(secret.current) secret.current.value=""}
    window.addEventListener("pagehide",stop)
    return ()=>{stop();window.removeEventListener("pagehide",stop)}
  },[publicKey])
  async function scan() {
    if(running.current) return
    let token=secret.current?.value.trim() || ""
    if(secret.current) secret.current.value=""
    if(!fixedAccount&&!token){setStatus("Voer een tijdelijke Pinata JWT in.");return}
    const controller=new AbortController()
    running.current=controller;setBusy(true);setFiles([]);setComplete(false)
    const entries:Entry[]=[]
    try {
      const jwt=await viaModernIdentity.jwt()
      for(const network of ["public","private"]) {
        let cursor:string|null=null
        const seen=new Set<string>()
        do {
          controller.signal.throwIfAborted()
          const res: Response=await fetch("/api/via/recovery-pinata",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":publicKey,"x-pinata-token":token,"x-pinata-account":fixedAccount?"nftz":"manual"},body:JSON.stringify({network,pageToken:cursor}),cache:"no-store",signal:controller.signal})
          const data: {files:Entry[];nextPageToken:string|null}=await res.json()
          if(!res.ok || !Array.isArray(data.files)) throw new Error("Inventarisatie mislukt: "+res.status)
          entries.push(...data.files)
          setFiles([...entries]);setStatus(network+": "+entries.length+" bestanden")
          cursor=data.nextPageToken
          if(cursor && seen.has(cursor)) throw new Error("Herhaalde paginering")
          if(cursor) seen.add(cursor)
        } while(cursor)
      }
      setComplete(true);setStatus("Inventarisatie voltooid: "+entries.length+" bestanden")
    } catch(e) {setStatus(controller.signal.aborted?"Gestopt; inventaris onvolledig":e instanceof Error?e.message:"Inventarisatie mislukt")}
    finally {token="";running.current=null;setBusy(false)}
  }
  async function downloadPublic(network:"public"|"private"="public") {
    if(running.current || !complete) return
    const picker=(window as unknown as {showDirectoryPicker?: (options:{mode:string})=>Promise<FileSystemDirectoryHandle>}).showDirectoryPicker
    if(!picker){setStatus("Deze browser ondersteunt geen directe mapkeuze.");return}
    const controller=new AbortController()
    running.current=controller;setBusy(true)
    let token=network==="private"?(secret.current?.value.trim()||""):"";if(secret.current)secret.current.value="";const source="Pinata "+network;const report: {cid:string;status:string;sha256?:string;bytes?:number}[]=[];let total=0,received=0,lastUpdate=0,planned=0;let plannedEntries:Entry[]=[];let failure="";const started=performance.now()
    try {
      if(network==="private"&&!fixedAccount&&!token)throw new Error("Tijdelijke JWT vereist");const root=await picker.call(window,{mode:"readwrite"});const dir=network==="private"?await root.getDirectoryHandle("Pinata-private",{create:true}):root;const jwt=network==="private"?await viaModernIdentity.jwt():""
      const hashModule="/recovery-hashes/sha2.js"
      const {sha256}=await import(/* webpackIgnore: true */ hashModule)
      const prior=new Map<string,{sha256:string;bytes:number}>();const selected=previousReport.current?.files?.[0];if(selected){if(selected.size>30*1024*1024)throw new Error("Rapport te groot");const parsed=JSON.parse(await selected.text());if(parsed.source!==source||!Array.isArray(parsed.files))throw new Error("Ongeldig overdrachtsrapport");for(const item of parsed.files){if(["SHA256_MATCH","EXISTING_SHA256_MATCH","LOCAL_REPORT_MATCH"].includes(item.status)&&typeof item.cid==="string"&&/^[a-f0-9]{64}$/.test(item.sha256)&&Number.isSafeInteger(item.bytes)&&item.bytes>=0)prior.set(item.cid,{sha256:item.sha256,bytes:item.bytes})}}const unique=[...new Map(files.filter(f=>f.network===network).map(f=>[f.cid,f])).values()]
      plannedEntries=unique;planned=unique.length;total=unique.reduce((sum,f)=>sum+Math.max(0,f.size),0);for(const f of unique){
        controller.signal.throwIfAborted()
        if(!/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})$/.test(f.cid)){report.push({cid:f.cid,status:"INVALID_CID"});continue}
        let created=false;
        try {
          let exists=false
          try {await dir.getFileHandle(f.cid);exists=true} catch(e){if(!(e instanceof DOMException)||e.name!=="NotFoundError")throw e}

          const baseline=prior.get(f.cid);if(exists&&baseline){const local=await (await dir.getFileHandle(f.cid)).getFile();if(local.size===baseline.bytes){const hash=sha256.create();const reader=local.stream().getReader();try{while(true){controller.signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;hash.update(value)}}finally{await reader.cancel().catch(()=>{})}const digest=Array.from(hash.digest() as Uint8Array,b=>b.toString(16).padStart(2,"0")).join("");if(digest===baseline.sha256){report.push({cid:f.cid,status:"LOCAL_REPORT_MATCH",sha256:digest,bytes:local.size});total=Math.max(0,total-f.size);setStatus("Lokaal gecontroleerd: "+report.length+"/"+planned);continue}}}let target="https://nftz.mypinata.cloud/ipfs/"+f.cid;if(network==="private"){const signed=await fetch("/api/via/recovery-pinata",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":publicKey,"x-pinata-token":token,"x-pinata-account":fixedAccount?"nftz":"manual"},body:JSON.stringify({network,action:"downloadLink",cid:f.cid}),cache:"no-store",signal:controller.signal});const data=await signed.json();if(!signed.ok||typeof data.url!=="string")throw new Error("PRIVATE_LINK_FAILED");target=data.url}const response=await fetch(target,{signal:controller.signal,cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"})
          if(!response.ok||!response.body)throw new Error("DOWNLOAD_FAILED")
          const mime=response.headers.get("content-type")||""
          if(mime.includes("text/html")){await response.body.cancel();throw new Error("HTML_OR_DIRECTORY")}
          const handle=await dir.getFileHandle(f.cid,{create:true});created=!exists
          const writer=exists?null:await handle.createWritable()
          const reader=response.body.getReader()
          const hash=sha256.create();let bytes=0
          try {
            while(true){controller.signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;hash.update(value);bytes+=value.byteLength;received+=value.byteLength;const now=performance.now();if(now-lastUpdate>500){lastUpdate=now;const speed=received/Math.max(1,(now-started)/1000);const eta=Math.max(0,total-received)/speed;setStatus("Bestand "+(report.length+1)+"/"+planned+" | "+(received/1048576).toFixed(1)+" MiB ontvangen | "+(speed/1048576).toFixed(2)+" MiB/s | geschat "+Math.ceil(eta/60)+" min resterend");}if(writer)await writer.write(value)}
            if(bytes!==f.size)throw new Error("SIZE_MISMATCH")
            if(writer)await writer.close()
          } catch(e){await reader.cancel().catch(()=>{});if(writer)await writer.abort().catch(()=>{});throw e}
          const expected=Array.from(hash.digest() as Uint8Array,b=>b.toString(16).padStart(2,"0")).join("")
          const saved=await handle.getFile();const check=sha256.create();const r=saved.stream().getReader()
          try{while(true){controller.signal.throwIfAborted();const {done,value}=await r.read();if(done)break;check.update(value)}}finally{await r.cancel().catch(()=>{})}
          const actual=Array.from(check.digest() as Uint8Array,b=>b.toString(16).padStart(2,"0")).join("")
          if(created&&(actual!==expected||saved.size!==bytes)){await dir.removeEntry(f.cid);created=false}
          report.push({cid:f.cid,status:actual===expected&&saved.size===bytes?(exists?"EXISTING_SHA256_MATCH":"SHA256_MATCH"):(exists?"EXISTING_CONFLICT":"VERIFY_FAILED"),sha256:actual,bytes})
        } catch(e){if(created){try{await dir.removeEntry(f.cid)}catch{report.push({cid:f.cid,status:"PARTIAL_CLEANUP_FAILED"});if(controller.signal.aborted)break;continue}}report.push({cid:f.cid,status:controller.signal.aborted?"ABORTED":e instanceof Error&&["SIZE_MISMATCH","PRIVATE_LINK_FAILED","HTML_OR_DIRECTORY","DOWNLOAD_FAILED"].includes(e.message)?e.message:"FAILED"});if(controller.signal.aborted)break}
        setStatus("Bestanden verwerkt: "+report.length+"/"+unique.length)
      }
    } catch {failure="Overdracht gestopt of map, sleutel of rapport niet beschikbaar."}
    finally {
      token="";const processed=new Set(report.map(f=>f.cid));for(const entry of plannedEntries){if(!processed.has(entry.cid))report.push({cid:entry.cid,status:"NOT_PROCESSED"})}const url=URL.createObjectURL(new Blob([JSON.stringify({source,cidVerified:false,failure,planned,receivedBytes:received,aborted:controller.signal.aborted,complete:!controller.signal.aborted&&planned>0&&report.length===planned&&report.every(f=>["SHA256_MATCH","EXISTING_SHA256_MATCH","LOCAL_REPORT_MATCH"].includes(f.status)),files:report},null,2)],{type:"application/json"}))
      const a=document.createElement("a");a.href=url;a.download="pinata-"+network+"-transfer-report.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
      running.current=null;setBusy(false)
      setStatus((failure?failure+" ":controller.signal.aborted?"Overdracht afgebroken: ":"Overdracht beeindigd: ")+report.filter(f=>["SHA256_MATCH","EXISTING_SHA256_MATCH","LOCAL_REPORT_MATCH"].includes(f.status)).length+" SHA256 gecontroleerd; "+report.filter(f=>!["SHA256_MATCH","EXISTING_SHA256_MATCH","LOCAL_REPORT_MATCH"].includes(f.status)).length+" niet bevestigd.")
    }
  }
  async function compareDeSo(){
    if(running.current||!complete)return
    const controller=new AbortController();running.current=controller;setBusy(true)
    try{
      const input=account.current?.value.trim()||""
      const key=input?await resolveRecoveryAccount(input):publicKey
      const created=await readRecoveryCreated(key,controller.signal)
      const owned=await readRecoveryOwned(key,controller.signal);setStatus("Gewone DeSo-publicaties ophalen");const posts=await readRecoveryCreated(key,controller.signal,true)
      const cids=new Set<string>();const arweave=new Set<string>()
      const walk=(value:unknown)=>{
        if(typeof value==="string"){for(const m of value.matchAll(/(?:https:\/\/arweave\.net\/|ar:\/\/)([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/g))arweave.add(m[1]);
          for(const m of value.matchAll(/(?:ipfs:\/\/|\/ipfs\/|\/files\/)(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})(?![A-Za-z0-9])/g))cids.add(m[1])
        }else if(Array.isArray(value)){for(const item of value)walk(item)}
        else if(value&&typeof value==="object"){for(const item of Object.values(value))walk(item)}
      }
      walk(created);walk(owned);walk(posts);setArIds([...arweave])
      const pinata=new Set(files.map(f=>f.cid))
      const matched=[...cids].filter(cid=>pinata.has(cid))
      const missingFromPinata=[...cids].filter(cid=>!pinata.has(cid))
      const result={source:"DeSo SDK",publicKey:key,createdPosts:created.length,ordinaryPosts:posts.length,arweaveReferences:[...arweave],arweaveVerified:false,ownedRecords:Object.keys(owned??{}).length,matched,missingFromPinata,contentVerified:false,scope:"Recognized references in returned NFT and ordinary post data only"}
      const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}))
      const a=document.createElement("a");a.href=url;a.download="deso-pinata-comparison.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
      setStatus("DeSo: "+cids.size+" CID-verwijzingen; "+matched.length+" in Pinata; "+missingFromPinata.length+" niet aangetroffen; "+arweave.size+" Arweave-verwijzingen.")
    }catch{setStatus(controller.signal.aborted?"DeSo vergelijking gestopt":"DeSo vergelijking mislukt")}
    finally{running.current=null;setBusy(false)}
  }
  async function downloadArweave(){
    if(running.current||!arIds.length)return
    const picker=(window as unknown as {showDirectoryPicker?:(options:{mode:string})=>Promise<FileSystemDirectoryHandle>}).showDirectoryPicker
    if(!picker){setStatus("Mapkeuze niet ondersteund");return}
    const controller=new AbortController();running.current=controller;setBusy(true)
    const report:{id:string;status:string;bytes?:number;sha256?:string}[]=[]
    try{
      const root=await picker.call(window,{mode:"readwrite"})
      const dir=await root.getDirectoryHandle("Arweave",{create:true})
      const hashModule="/recovery-hashes/sha2.js"
      const {sha256}=await import(/* webpackIgnore: true */ hashModule)
      for(const id of arIds){
        controller.signal.throwIfAborted()
        let created=false;
        try{
          if(!/^[A-Za-z0-9_-]{43}$/.test(id))throw new Error("INVALID_ID")
          let exists=false
          try{await dir.getFileHandle(id);exists=true}catch(e){if(!(e instanceof DOMException)||e.name!=="NotFoundError")throw e}
          const res=await fetch("https://arweave.net/"+id,{signal:controller.signal,cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"})
          if(!res.ok||!res.body)throw new Error("DOWNLOAD_FAILED")
          const handle=await dir.getFileHandle(id,{create:true});created=!exists
          const writer=exists?null:await handle.createWritable()
          const reader=res.body.getReader();const hash=sha256.create();let bytes=0
          try{
            while(true){controller.signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;hash.update(value);bytes+=value.byteLength;if(writer)await writer.write(value)}
            if(writer)await writer.close()
          }catch(e){if(writer)await writer.abort().catch(()=>{});throw e}
          finally{await reader.cancel().catch(()=>{})}
          const digest=Array.from(hash.digest() as Uint8Array,b=>b.toString(16).padStart(2,"0")).join("")
          const local=await handle.getFile();const check=sha256.create();const r=local.stream().getReader()
          try{while(true){controller.signal.throwIfAborted();const {done,value}=await r.read();if(done)break;check.update(value)}}finally{await r.cancel().catch(()=>{})}
          const actual=Array.from(check.digest() as Uint8Array,b=>b.toString(16).padStart(2,"0")).join("")
          if(created&&(actual!==digest||local.size!==bytes)){await dir.removeEntry(id);created=false}
          report.push({id,status:actual===digest&&local.size===bytes?"SHA256_MATCH":exists?"CONFLICT":"VERIFY_FAILED",bytes,sha256:actual})
        }catch{if(created){try{await dir.removeEntry(id)}catch{report.push({id,status:"PARTIAL_CLEANUP_FAILED"});if(controller.signal.aborted)break;continue}}report.push({id,status:controller.signal.aborted?"ABORTED":"FAILED"});if(controller.signal.aborted)break}
        setStatus("Arweave: "+report.length+"/"+arIds.length)
      }
    }catch{setStatus("Arweave-overdracht gestopt of map niet beschikbaar")}
    finally{
      const seen=new Set(report.map(f=>f.id));for(const id of arIds)if(!seen.has(id))report.push({id,status:"NOT_PROCESSED"})
      const url=URL.createObjectURL(new Blob([JSON.stringify({source:"Arweave gateway",transactionVerified:false,aborted:controller.signal.aborted,complete:!controller.signal.aborted&&arIds.length>0&&report.length===arIds.length&&report.every(f=>f.status==="SHA256_MATCH"),files:report},null,2)],{type:"application/json"}))
      const a=document.createElement("a");a.href=url;a.download="arweave-transfer-report.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
      running.current=null;setBusy(false)
    }
  }
  async function compareLocal(){
    if(running.current||!complete)return
    const picker=(window as unknown as {showDirectoryPicker?:(options:{mode:string})=>Promise<FileSystemDirectoryHandle>}).showDirectoryPicker
    if(!picker){setStatus("Mapkeuze niet ondersteund");return}
    const controller=new AbortController();running.current=controller;setBusy(true)
    try{
      const root=await picker.call(window,{mode:"read"})
      const results=[]
      const baseline=new Map<string,{sha256:string;bytes:number}>()
      const selected=previousReport.current?.files?.[0]
      if(selected){
        if(selected.size>30*1024*1024)throw new Error("Rapport te groot")
        const data=JSON.parse(await selected.text())
        if(!["Pinata public","Pinata private"].includes(data.source)||!Array.isArray(data.files))throw new Error("Ongeldig rapport")
        const network=data.source==="Pinata private"?"private":"public"
        for(const row of data.files)if(["SHA256_MATCH","EXISTING_SHA256_MATCH","LOCAL_REPORT_MATCH"].includes(row.status)&&typeof row.cid==="string"&&/^[a-f0-9]{64}$/.test(row.sha256)&&Number.isSafeInteger(row.bytes))baseline.set(network+":"+row.cid,{sha256:row.sha256,bytes:row.bytes})
      }
      const hashModule="/recovery-hashes/sha2.js"
      const {sha256}=await import(/* webpackIgnore: true */ hashModule)
      for(const f of new Map(files.map(f=>[f.network+":"+f.cid,f])).values()){
        controller.signal.throwIfAborted()
        if(!/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})$/.test(f.cid))continue
        let status="MISSING",bytes:number|null=null
        try{
          const dir=f.network==="private"?await root.getDirectoryHandle("Pinata-private"):root
          const local=await (await dir.getFileHandle(f.cid)).getFile()
          bytes=local.size;status=bytes===f.size?"SIZE_MATCH":"SIZE_MISMATCH";const expected=baseline.get(f.network+":"+f.cid);if(expected&&status==="SIZE_MATCH"){const hash=sha256.create();const reader=local.stream().getReader();try{while(true){controller.signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;hash.update(value)}}finally{await reader.cancel().catch(()=>{})}const digest=Array.from(hash.digest() as Uint8Array,b=>b.toString(16).padStart(2,"0")).join("");status=digest===expected.sha256&&bytes===expected.bytes?"LOCAL_REPORT_MATCH":"HASH_MISMATCH"}
        }catch(e){if(!(e instanceof DOMException)||e.name!=="NotFoundError")status="READ_FAILED"}
        results.push({network:f.network,cid:f.cid,expectedBytes:f.size,bytes,status})
        if(results.length%100===0)setStatus("Lokale controle: "+results.length)
      }
      const url=URL.createObjectURL(new Blob([JSON.stringify({source:"Pinata local comparison",contentVerified:false,files:results},null,2)],{type:"application/json"}))
      const a=document.createElement("a");a.href=url;a.download="pinata-local-comparison.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
      setStatus("Lokale vergelijking: "+results.filter(f=>f.status==="LOCAL_REPORT_MATCH").length+" SHA256 gelijk aan rapport; "+results.filter(f=>f.status==="SIZE_MATCH").length+" alleen grootte gelijk; "+results.filter(f=>!["SIZE_MATCH","LOCAL_REPORT_MATCH"].includes(f.status)).length+" afwijkend of ontbrekend.")
    }catch{setStatus(controller.signal.aborted?"Lokale vergelijking gestopt":"Lokale vergelijking mislukt")}
    finally{running.current=null;setBusy(false)}
  }
  async function compareInventory(file:File){
    if(running.current||!complete)return
    setBusy(true)
    try{
      if(file.size>50*1024*1024)throw new Error("Manifest te groot")
      const data=JSON.parse(await file.text())
      const rows=Array.isArray(data)?data:Array.isArray(data.files)?data.files:null
      if(!rows)throw new Error("Gebruik een JSON-manifest met bestanden en CID's")
      const valid=/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})$/
      const other=new Set<string>()
      let invalid=0
      for(const row of rows){const cid=row?.cid;if(typeof cid==="string"&&valid.test(cid))other.add(cid);else invalid++}
      if(!other.size)throw new Error("Geen geldige CID's in manifest")
      const pinata=new Set(files.map(f=>f.cid).filter(cid=>valid.test(cid)))
      const matched=[...other].filter(cid=>pinata.has(cid))
      const missing=[...other].filter(cid=>!pinata.has(cid))
      const onlyPinata=[...pinata].filter(cid=>!other.has(cid))
      const result={comparison:"Exacte CID-tekstvergelijking",sourceFile:file.name,invalidRows:invalid,inventoryComplete:complete,contentVerified:false,matched,missingFromPinata:missing,onlyPinata}
      const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}))
      const a=document.createElement("a");a.href=url;a.download="pinata-cid-comparison.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
      setStatus("CID-vergelijking: "+matched.length+" gelijk, "+missing.length+" niet in Pinata, "+onlyPinata.length+" alleen in Pinata, "+invalid+" ongeldige regels.")
    }catch(e){setStatus(e instanceof Error?e.message:"Vergelijking mislukt")}
    finally{setBusy(false)}
  }
  function exportCsv(){
    const columns=["network","id","cid","name","size"] as const
    const cell=(value:unknown)=>'"'+String(value??"").replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"'
    const csv=[["inventory_complete",...columns].join(","),...files.map(f=>[String(complete),...columns.map(k=>cell(f[k]))].join(","))].join("\r\n")
    const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}))
    const a=document.createElement("a");a.href=url;a.download="pinata-inventory.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function exportManifest(){
    const url=URL.createObjectURL(new Blob([JSON.stringify({complete,source:"Pinata",files},null,2)],{type:"application/json"}))
    const a=document.createElement("a");a.href=url;a.download="pinata-inventory.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <details open className="mx-auto my-3 max-w-[950px] rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-base leading-relaxed [&_summary]:cursor-pointer [&_summary]:font-semibold [&_button]:my-1 [&_button]:mr-2 [&_button]:min-h-11 [&_button]:rounded-lg [&_button]:border [&_button]:border-zinc-600 [&_button]:bg-zinc-800 [&_button]:px-3 [&_button]:py-2 [&_button]:disabled:opacity-50 [&_input]:my-2 [&_input]:block [&_input]:w-full [&_input]:min-w-0 [&_input]:rounded-lg [&_input]:border [&_input]:border-zinc-600 [&_input]:bg-zinc-900 [&_input]:p-2 [&_label]:mt-3 [&_label]:block [&_p]:my-3 max-sm:[&_button]:w-full"><summary>Beheer · Pinata</summary>
    <p>Gebruik een tijdelijke JWT met leesrechten voor inventarisatie. Besloten downloads vereisen daarnaast de Pinata-bevoegdheid org:files:write; voer de JWT opnieuw in. Openbare en besloten bestanden blijven gescheiden.</p>
    <label>Pinata-aansluiting<select className="block w-full rounded border border-zinc-600 bg-zinc-900 p-2" value={fixedAccount?"nftz":"manual"} disabled={busy} onChange={e=>setFixedAccount(e.target.value==="nftz")}><option value="nftz">Pinata – NFTz (vaste aansluiting)</option><option value="manual">Ander Pinata-account (JWT)</option></select></label><input ref={secret} type="password" autoComplete="off" aria-label="Tijdelijke Pinata JWT" hidden={fixedAccount} style={{display:fixedAccount?"none":undefined}} disabled={busy}/>
    <button disabled={busy} onClick={()=>void scan()}>Inventariseren</button>
    <label>Optioneel: eerder overdrachtsrapport (lokale controle, geen nieuw bronbewijs)<input ref={previousReport} type="file" accept=".json,application/json" disabled={busy}/></label><button disabled={busy||!complete} onClick={()=>void downloadPublic()}>Openbare bestanden naar map</button><button disabled={busy||!complete} onClick={()=>void downloadPublic("private")}>Besloten bestanden naar aparte map</button>
    <button disabled={!busy} onClick={()=>running.current?.abort()}>Stop</button>
    <button disabled={busy||!files.length} onClick={exportManifest}>JSON-manifest</button>
    <button disabled={busy||!files.length} onClick={exportCsv}>CSV-manifest</button>
    <label>DeSo-account (leeg = eigen account)<input ref={account} disabled={busy}/></label><button disabled={busy||!complete} onClick={()=>void compareDeSo()}>Vergelijk DeSo met Pinata</button><button disabled={busy||!arIds.length} onClick={()=>void downloadArweave()}>Arweave-bestanden naar map ({arIds.length})</button><button disabled={busy||!complete} onClick={()=>void compareLocal()}>Vergelijk lokale map</button><label>Vergelijk met extern CID-manifest (JSON)<input type="file" accept=".json,application/json" disabled={busy||!complete} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value="";if(f)void compareInventory(f)}}/></label><p role="status">{status}</p>
    <p>Openbaar: {files.filter(f=>f.network==="public").length} · Besloten: {files.filter(f=>f.network==="private").length}</p>
  </details>
}
