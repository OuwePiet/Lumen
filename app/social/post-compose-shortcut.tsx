"use client"
import { Pencil, X } from "lucide-react"
import { useRef, useEffect, useState } from "react"
import { readViaLocalSettings, VIA_SETTINGS_EVENT } from "../via-local-settings"
import PostComposer from "./post-composer"
export default function PostComposeShortcut({ showHeader = false }: { showHeader?: boolean } = {}) {
  const [hand,setHand]=useState("both")
  useEffect(()=>{const sync=()=>setHand(readViaLocalSettings().handPreference ?? "both");sync();window.addEventListener(VIA_SETTINGS_EVENT,sync);return ()=>window.removeEventListener(VIA_SETTINGS_EVENT,sync)},[])
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    {showHeader && <button type="button" onClick={() => dialog.current?.showModal()} className="via-social-header-compose inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300/50 bg-[#0b3324] px-4 text-sm font-semibold text-emerald-100"><Pencil size={19} aria-hidden="true" /><span>Write a post</span></button>}
    <button type="button" onClick={() => dialog.current?.showModal()} aria-label="Write a post" title="Write a post" data-hand={hand} className="via-social-floating-compose fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-300/40 bg-[#0b3324] text-emerald-100 shadow-xl sm:bottom-6 sm:right-6"><Pencil size={25} aria-hidden="true" /></button>
    <dialog ref={dialog} aria-label="Write a post" className="m-auto max-h-[90dvh] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto rounded-xl border border-zinc-700 bg-[#080b09] p-4 text-white backdrop:bg-black/80">
      <div className="mb-3 flex items-center justify-between"><h2>Write a post</h2><button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="grid h-11 w-11 place-items-center"><X /></button></div>
      <PostComposer onDone={() => dialog.current?.close()} onCancel={() => dialog.current?.close()} />
    </dialog>
  </>
}