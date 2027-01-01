"use client"
import {useEffect,useState} from "react"
import {getDiamondsForUser,buildProfilePictureUrl} from "deso-protocol"
import Link from "next/link"
import type {ViaLanguage} from "../via-local-settings"
export default function ProfileDiamonds({publicKey,language}:{publicKey:string;language:ViaLanguage}){
 const t=(nl:string,en:string)=>language==="Dutch"?nl:en
 const [given,G]=useState(false),[data,D]=useState<Awaited<ReturnType<typeof getDiamondsForUser>>|null>(null),[error,E]=useState("")
 useEffect(()=>{let live=true;D(null);E("");getDiamondsForUser({PublicKeyBase58Check:publicKey,FetchYouDiamonded:given}).then(r=>{if(live)D(r)}).catch(e=>{if(live)E(String(e instanceof Error?e.message:e))});return()=>{live=false}},[publicKey,given])
 const rows=data?.DiamondSenderSummaryResponses??[]
 return <section className="grid gap-3 rounded-xl border border-zinc-800 p-4">
 <div className="flex gap-2">{[true,false].map(v=><button key={String(v)} type="button" aria-pressed={given===v} onClick={()=>G(v)} className="min-h-11 rounded-lg border border-zinc-700 px-3">{v?t("Gegeven","Given"):t("Ontvangen","Received")}</button>)}</div>
 <div className="grid grid-cols-3 gap-2 text-xs text-zinc-400"><span>{t("Gebruiker","User")}</span><span>{t("Hoogste niveau","Highest level")}</span><span>{t("Totaal","Total")}</span></div>
 {rows.map((r,i)=>{const p=r.ProfileEntryResponse,k=p?.PublicKeyBase58Check||(given?r.ReceiverPublicKeyBase58Check:r.SenderPublicKeyBase58Check);return <div key={k||i} className="grid grid-cols-3 items-center gap-2 border-t border-zinc-800 py-2 text-sm"><span className="min-w-0 break-all">{k&&<Link href={"/profile/"+encodeURIComponent(k)}><img src={buildProfilePictureUrl(k)} width={26} height={26} alt="" className="inline rounded-full mr-1"/>{p?.Username??k}</Link>}</span><span>{r.HighestDiamondLevel??"-"}</span><span>{r.TotalDiamonds}</span></div>})}
 <p role="status">{error||(!data?t("Laden","Loading"):!rows.length?t("Geen resultaten","No results"):"")}</p>
 </section>
}