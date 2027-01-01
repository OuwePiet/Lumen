"use client"
import {useEffect,useState} from "react"
import {getHodlersForUser,buildProfilePictureUrl} from "deso-protocol"
import Link from "next/link"
export default function ProfileCoinHolders({publicKey}:{publicKey:string}){
 const [data,D]=useState<Awaited<ReturnType<typeof getHodlersForUser>>|null>(null),[error,E]=useState("")
 useEffect(()=>{let live=true;D(null);E("");getHodlersForUser({PublicKeyBase58Check:publicKey,FetchHodlings:false,IsDAOCoin:false,FetchAll:true}).then(r=>{if(live)D(r)}).catch(e=>{if(live)E(String(e instanceof Error?e.message:e))});return()=>{live=false}},[publicKey])
 const rows=data?.Hodlers??[]
 return <section className="mt-5 grid gap-2 rounded-xl border border-zinc-800 p-3"><h2>Creator Coin holders</h2>{rows.map((r,i)=>{const p=r.ProfileEntryResponse,k=p?.PublicKeyBase58Check||r.HODLerPublicKeyBase58Check;return <div key={k||i} className="flex items-center justify-between gap-2 border-t border-zinc-800 py-2 text-sm"><span className="min-w-0 break-all">{k&&<Link href={"/profile/"+encodeURIComponent(k)}><img src={buildProfilePictureUrl(k)} width={26} height={26} alt="" className="inline rounded-full mr-1"/>{p?.Username??k}</Link>}</span><span>{(Number(r.BalanceNanos)/1e9).toLocaleString(undefined,{maximumFractionDigits:4})}</span></div>})}<p role="status">{error||(!data?"Loading":!rows.length?"No results":"")}</p></section>
}