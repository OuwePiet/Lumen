"use client"

import { useEffect, useState } from "react"
import { readViaLocalSettings, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"
import MintMediaStep from "./mint-media-step"
import MintPreflight from "./mint-preflight"
import MintPreflightLocalizer from "./mint-preflight-localizer"

export default function MintFlow({ category = "" }: { category?: string }) {
  const [postHash, setPostHash] = useState("")
  const [original,setOriginal]=useState<{hash:string;key:string;file:File|null}|null>(null)
  const [language, setLanguage] = useState<ViaLanguage>("English")
  useEffect(() => { const sync = () => setLanguage(readViaLocalSettings().interfaceLanguage); sync(); window.addEventListener(VIA_SETTINGS_EVENT, sync); return () => window.removeEventListener(VIA_SETTINGS_EVENT, sync) }, [])
  const labels = ({ Dutch: ["Keuze", "Voorwaarden", "Kosten"], English: ["Choice", "Terms", "Costs"], French: ["Choix", "Conditions", "Coûts"], Spanish: ["Elección", "Condiciones", "Costes"], Chinese: ["选择", "条件", "费用"], Hindi: ["चयन", "शर्तें", "लागत"] } satisfies Record<ViaLanguage, string[]>)[language]
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })

  return (
    <>
      <MintPreflightLocalizer />
      <nav aria-label="SUPER NFT steps" className="mb-3 grid grid-cols-3 gap-2">
        <button type="button" onClick={() => goTo("mint-choice")} className="min-h-11 rounded-xl border border-[#8fd4a9]/40 px-3 py-2 text-sm font-semibold text-[#b9e8c9]">{labels[0]}</button>
        <button type="button" onClick={() => goTo("mint-terms")} className="min-h-11 rounded-xl border border-[#8fd4a9]/40 px-3 py-2 text-sm font-semibold text-[#b9e8c9]">{labels[1]}</button>
        <button type="button" onClick={() => goTo("mint-costs")} className="min-h-11 rounded-xl border border-[#8fd4a9]/40 px-3 py-2 text-sm font-semibold text-[#b9e8c9]">{labels[2]}</button>
      </nav>
      <MintMediaStep category={category} onPostHash={setPostHash} onOriginal={(hash,key,file)=>setOriginal({hash,key,file})} />
      <MintPreflight initialPostHash={postHash} original={original} />
    </>
  )
}
