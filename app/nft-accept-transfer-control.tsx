"use client"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { viaModernIdentity, type ViaModernIdentityUser } from "./deso-identity-modern"
import { waitForTransactionFound, acceptNFTTransfer, identity } from "deso-protocol"
type Edition={serialNumber:number;isPending:boolean;ownerPublicKey?:string}
export default function NFTAcceptTransferControl({postHash,editions,showRejectLink=false}:{postHash:string;editions:Edition[];showRejectLink?:boolean}){
 const [session,setSession]=useState<ViaModernIdentityUser|null>(null); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false)
 const pending=editions.filter(e=>session&&e.isPending&&e.ownerPublicKey===session.publicKey)
 useEffect(()=>{void viaModernIdentity.currentUser().then(setSession);return viaModernIdentity.subscribe(setSession)},[])
 const lock=useRef(false)
 async function accept(serialNumber:number){
  if(!session||lock.current||!pending.some(e=>e.serialNumber===serialNumber))return
  lock.current=true;setBusy(true)
  const key=session.publicKey
  let submitting=false
  const assertAccount=async()=>{if((await identity.snapshot()).currentUser?.publicKey!==key)throw new Error("Account changed")}
  try{
   await assertAccount()
   setMessage("Preparing transfer directly with DeSo...")
   submitting=true
   const result=await acceptNFTTransfer({UpdaterPublicKeyBase58Check:key,NFTPostHashHex:postHash,SerialNumber:serialNumber,TransactionFees:[]},{localConstruction:false})
   const txnHash = result.submittedTransactionResponse?.TxnHashHex
   if (!txnHash) throw new Error("Missing DeSo transaction hash")
   await waitForTransactionFound(txnHash)
   setMessage("Submitted to DeSo. Refresh to verify ownership.")
  }catch{
   setMessage(submitting?"Submission outcome uncertain. Verify on DeSo before retrying.":"Transfer not submitted. Review account and permissions.")
  }finally{lock.current=false;setBusy(false)}
 }
 if(!session||pending.length===0)return null
 return <section className="mt-5 rounded-xl border border-[#285f40]/60 bg-black/25 p-4"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8fd4a9]">Incoming NFT</p><h2 className="mt-2 text-lg font-semibold">Accept Transfer</h2><p className="mt-2 text-sm text-zinc-400">DeSo marks these editions as pending for your active account. Ownership completes only after your signed acceptance.</p><div className="mt-3 flex flex-wrap gap-2">{pending.map(e=><div key={e.serialNumber} className="flex flex-wrap items-center gap-2"><span className="text-sm">NFT #{e.serialNumber}</span><button disabled={busy} onClick={()=>void accept(e.serialNumber)} className="rounded-lg border border-[#8fd4a9]/55 px-4 py-2 text-sm font-semibold text-[#9adbb2] disabled:text-zinc-600">Accept Transfer</button>{showRejectLink?<Link href={`/nft/${postHash}`} className="rounded-lg border border-red-500/60 px-4 py-2 text-sm font-semibold text-red-500">Reject/ Burn</Link>:null}</div>)}</div>{message?<p className="mt-3 text-xs text-zinc-400" role="status">{message}</p>:null}</section>
}
