"use client"

import { useState } from "react"
import { useUI } from "../via-ui"
import MintMediaStep from "./mint-media-step"
import MintPreflight from "./mint-preflight"
import MintPreflightLocalizer from "./mint-preflight-localizer"

export default function MintFlow({ category = "" }: { category?: string }) {
  const [postHash, setPostHash] = useState("")
  const [original,setOriginal]=useState<{hash:string;key:string;file:File|null}|null>(null)
  const {ui} = useUI()
  const [step,setStep] = useState<"choice"|"terms"|"costs">("choice")
  const labels = ui("terms").split(/\s*\/\s*/)

  return (
    <div data-via-mint-flow>
      <MintPreflightLocalizer />
      <nav aria-label="SUPER NFT steps" className="mb-3 grid grid-cols-3 gap-2">
        <button type="button" aria-pressed={step === "choice"} onClick={() => setStep("choice")} style={{background:step === "choice" ? "#22c55e" : undefined}} className="min-h-11 rounded-xl border border-[#8fd4a9]/40 px-3 py-2 text-sm font-semibold text-[#b9e8c9]">{labels[0]}</button>
        <button type="button" aria-pressed={step === "terms"} onClick={() => setStep("terms")} style={{background:step === "terms" ? "#22c55e" : undefined}} className="min-h-11 rounded-xl border border-[#8fd4a9]/40 px-3 py-2 text-sm font-semibold text-[#b9e8c9]">{labels[1]}</button>
        <button type="button" aria-pressed={step === "costs"} onClick={() => setStep("costs")} style={{background:step === "costs" ? "#22c55e" : undefined}} className="min-h-11 rounded-xl border border-[#8fd4a9]/40 px-3 py-2 text-sm font-semibold text-[#b9e8c9]">{labels[2]}</button>
      </nav>
      <div hidden={step !== "choice"}><MintMediaStep category={category} onPostHash={setPostHash} onOriginal={(hash,key,file)=>setOriginal({hash,key,file})} /></div>
      <div hidden={step === "choice"}><MintPreflight initialPostHash={postHash} original={original} step={step === "costs" ? "costs" : "terms"} /></div>
    </div>
  )
}
