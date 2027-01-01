"use client"
import {useState} from "react"
import {getSinglePost} from "deso-protocol"
export type MintReceipt={hash:string;postHash:string;key:string;original?:File|null}
type Zip={file:(name:string,data:string|Blob)=>void;generateAsync:(options:{type:"blob";compression:"STORE"})=>Promise<Blob>}
type ZipConstructor=new()=>Zip
let loader:Promise<ZipConstructor>|undefined
function loadZip(){
 const w=window as unknown as {JSZip?:ZipConstructor}
 if(w.JSZip)return Promise.resolve(w.JSZip)
 return loader??=new Promise<ZipConstructor>((resolve,reject)=>{
 const script=document.createElement("script");script.src="/recovery-zip/jszip.min.js"
 script.onload=()=>{if(w.JSZip)resolve(w.JSZip);else{loader=undefined;reject(Error("ZIP library unavailable"))}}
 script.onerror=()=>{loader=undefined;script.remove();reject(Error("ZIP library unavailable"))};document.head.appendChild(script)
 })
}
const hex=/^[a-f0-9]{64}$/i
export default function MintBackup({receipt}:{receipt:MintReceipt}){
 const [busy,B]=useState(false),[message,M]=useState(""),[confirmed,C]=useState(false)
 const [proof,P]=useState<{blockHash:string;blockHeight:string}|null>(null)
 async function verify(){
 B(true);M("")
 try{
 const query="query Mint($filter:TransactionFilter!){transactions(first:1,filter:$filter){nodes{transactionHash blockHash blockHeight publicKey txnType txIndexMetadata}}}"
 const r=await fetch("https://graphql-prod.deso.com/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables:{filter:{transactionHash:{equalTo:receipt.hash}}}}),signal:AbortSignal.timeout(20000)})
 const j=await r.json(),t=j.data?.transactions?.nodes?.[0]
 if(!r.ok||j.errors?.length||t?.transactionHash!==receipt.hash||t.publicKey!==receipt.key||t.txnType!==15||t.txIndexMetadata?.NFTPostHashHex!==receipt.postHash||!hex.test(t.blockHash)||/^0+$/.test(t.blockHash)||!(Number(t.blockHeight)>0))throw Error("Mint confirmation not available yet. Check again without minting again.")
 P({blockHash:t.blockHash,blockHeight:String(t.blockHeight)});C(true);M("Mint confirmed on DeSo.")
 }catch(e){M(e instanceof Error?e.message:"Confirmation unavailable")}finally{B(false)}
 }
 async function download(){
 if(!proof||busy)return;B(true);M("")
 try{
 const r=await getSinglePost({PostHashHex:receipt.postHash,ReaderPublicKeyBase58Check:""},{nodeURI:"https://node.deso.org"})
 const post=r.PostFound
 if(!post||post.PostHashHex!==receipt.postHash||post.PosterPublicKeyBase58Check!==receipt.key||!post.IsNFT)throw Error("NFT data could not be verified")
 const urls=[...(post.ImageURLs??[]),...(post.VideoURLs??[])]
 const JSZip=await loadZip(),zip=new JSZip(),checks:string[]=[],missing:string[]=[]
 const metadata={platform:"viadeso.online",blockchain:"DeSo",hash:receipt.hash,postHash:receipt.postHash,key:receipt.key,...proof,description:post.Body,ImageURLs:post.ImageURLs??[],VideoURLs:post.VideoURLs??[],exportedAt:new Date().toISOString(),mediaStatus:receipt.original?"original included plus available public copies":"public copies only",missing}
 if(receipt.original){
 const file=receipt.original
 const name="original/"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_")
 const digest=await crypto.subtle.digest("SHA-256",await file.arrayBuffer())
 checks.push(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("")+"  "+name)
 zip.file(name,file)
 }
 for(const [i,url] of urls.entries()){
 try{const u=new URL(url);if(u.protocol!=="https:"||u.username||u.password)throw Error("URL")
 const response=await fetch(u.href,{signal:AbortSignal.timeout(30000),credentials:"omit",referrerPolicy:"no-referrer"})
 if(!response.ok)throw Error("HTTP")
 const blob=await response.blob();if(!blob.size||blob.size>100*1024*1024||! /^(image|video|audio)\//i.test(blob.type))throw Error("Unsupported media")
 const name="media/"+(i+1)+"-"+(u.pathname.split("/").pop()||"file").replace(/[^a-zA-Z0-9._-]/g,"_")
 const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());checks.push(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("")+"  "+name);zip.file(name,blob)
 }catch{missing.push(url)}
 }
 zip.file("metadata.json",JSON.stringify(metadata,null,2))
 zip.file("VIA-NFT-Bewijs.txt",["VIA - verified DeSo mint record","Creator: "+receipt.key,"Post hash: "+receipt.postHash,"Mint transaction: "+receipt.hash,"Block: "+proof.blockHash,"Height: "+proof.blockHeight,"Original included: "+Boolean(receipt.original),"Missing public media: "+missing.length,"This is a mint record, not proof of current ownership."].join("\n")); zip.file("README.txt","Verified DeSo mint record. Public media copies are not necessarily original files. Missing media URLs are listed in metadata.json. This archive is not an independent ownership certificate.")
 zip.file("SHA256SUMS.txt",checks.join("\n"))
 const blob=await zip.generateAsync({type:"blob",compression:"STORE"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="VIA-"+receipt.postHash.slice(0,16)+".zip";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
 M(missing.length||!urls.length?"Download started: incomplete media backup. Keep your original separately.":"Download started: public media copies and verified mint record. Keep your original separately.")
 }catch(e){M(e instanceof Error?e.message:"ZIP failed")}finally{B(false)}
 }
 return <section className="mt-4 rounded-[20px] border border-emerald-500/35 bg-[#0b1c15] p-5"><h3 className="font-bold text-white">Personal NFT backup / Persoonlijke NFT-back-up</h3><p className="mt-2 text-sm text-zinc-300">Verified mint record and available public media. {receipt.original?"Original upload included.":"No original upload available; keep it separately."}</p><button type="button" disabled={busy} onClick={()=>void(confirmed?download():verify())} className="mt-4 min-h-11 w-full rounded-xl bg-emerald-400 px-4 py-3 font-bold text-black disabled:opacity-50">{busy?"Working...":confirmed?"Download NFT-pakket (.zip)":"Verify mint / Controleer mint"}</button><p role="status" className="mt-2 text-sm text-zinc-300">{message}</p></section>
}
