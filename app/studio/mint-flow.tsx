"use client"

import { useState } from "react"
import MintMediaStep from "./mint-media-step"
import MintPreflight from "./mint-preflight"
import MintPreflightLocalizer from "./mint-preflight-localizer"

export default function MintFlow() {
  const [postHash, setPostHash] = useState("")

  return (
    <>
      <MintPreflightLocalizer />
      <MintMediaStep onPostHash={setPostHash} />
      <details className="my-3 rounded-xl border border-zinc-800 p-4 text-sm text-zinc-300">
        <summary className="cursor-pointer font-semibold">NFT terms</summary>
        <p className="mt-2">Review the NFT settings, royalties and network costs below. DeSo handles transaction authorization and minting.</p>
      </details>
      <MintPreflight initialPostHash={postHash} />
    </>
  )
}
