"use client"
import Link from "next/link"
import { useState, useEffect, useRef } from "react"
import { MoreHorizontal } from "lucide-react"
import XShareButton from "../x-share-button"
import FollowButton from "./follow-button"
import { useUI,useReadingCode } from "../via-ui"
import {ReadingPicker} from "../via-reading-picker"
import { translateViaTextLocally } from "../via-local-translation"
export default function PostActionsMenu({postHash,body,publicKey,authenticated=false,onReward,mobileActions}:{postHash:string;body:string;publicKey?:string;authenticated?:boolean;onReward?:()=>void;mobileActions?:React.ReactNode}) {
 const {ui}=useUI()
 const target=useReadingCode()
 const generation=useRef(0)
 useEffect(()=>{generation.current++;setTranslation("")},[body,target])
 const [translation,setTranslation]=useState("")
 const [opened,setOpened]=useState(false)
 const [copied,setCopied]=useState(false)
 const menu=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{
   if(!opened)return
   const close=(event:PointerEvent)=>{if(!menu.current?.contains(event.target as Node))menu.current?.removeAttribute("open")}
   const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")menu.current?.removeAttribute("open")}
   document.addEventListener("pointerdown",close)
   document.addEventListener("keydown",escape)
   return ()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape)}
 },[opened])
 const href="/social?post="+encodeURIComponent(postHash)
 const item="block w-full px-3 py-2 text-left text-xs text-zinc-300 hover:bg-white/10"
 const url=()=>window.location.origin+href
 return <details ref={menu} className="relative" onToggle={e=>setOpened(e.currentTarget.open)}><summary aria-label={ui("more")} className="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-full border border-zinc-800 text-zinc-300"><MoreHorizontal size={18}/></summary><div className="absolute right-0 z-30 mt-1 max-h-[50dvh] overflow-y-auto overscroll-contain w-56 max-w-[85vw] rounded-xl border border-zinc-700 bg-[#080b09] p-1 shadow-xl">
 {mobileActions?<div className="via-social-menu-mobile-actions">{mobileActions}</div>:null}
 <Link href={href} className={item}>{ui("open")}</Link>
 <button type="button" className={item} onClick={async()=>{try{await navigator.clipboard.writeText(url());setCopied(true)}catch{window.prompt(ui("link"),url())}}}>{copied?ui("copied"):ui("link")}</button>
 <XShareButton href={href} text={body.slice(0,180)} label="X" className={item}/>
 <button type="button" className={item} onClick={()=>window.open("https://wa.me/?text="+encodeURIComponent(url()),"_blank","noopener,noreferrer")}>WhatsApp</button>
 {opened && body.trim()?<div data-via-user-content="" className="p-2">
 <ReadingPicker/>
 <button type="button" className={item} onClick={async()=>{const id=++generation.current;setTranslation(ui("wait"));const result=await translateViaTextLocally(body,target);if(id===generation.current)setTranslation(result.text||ui("localFail"))}}>{ui("translate")} · {target.toUpperCase()}</button>
 <a className={item} href={"https://translate.google.com/?sl=auto&tl="+encodeURIComponent(target)+"&text="+encodeURIComponent(body)+"&op=translate"} target="_blank" rel="noopener noreferrer">Google Translate ↗</a>
 {translation?<p dir="auto" role="status" className="whitespace-pre-wrap break-words p-2 text-xs">{translation}</p>:null}</div>:null}
 {opened&&authenticated&&publicKey?<div className="[&_button]:w-full"><FollowButton followedPublicKey={publicKey}/></div>:null}
 {onReward?<button type="button" className={item} onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");onReward()}}>{ui("reward")}</button>:null}
 <button type="button" className={item} onClick={e=>e.currentTarget.closest("details")?.removeAttribute("open")}>{ui("close")}</button>
 </div></details>
}
