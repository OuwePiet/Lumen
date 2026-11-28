"use client"
import Link from "next/link"
import { useEffect, useState } from "react"
import { getNFTEntriesForPost } from "deso-protocol"

type Sale = { total: number; available: number; price?: number; buyNow: boolean }
export default function NFTSaleStrip({ postHash }: { postHash: string }) {
  const [sale, setSale] = useState<Sale | null>(null)
  useEffect(() => {
    let active = true
    setSale(null)
    void getNFTEntriesForPost({ PostHashHex: postHash, ReaderPublicKeyBase58Check: "" }, { nodeURI: "https://node.deso.org" }).then(data => {
      if (!active || !Array.isArray(data.NFTEntryResponses)) return
      const entries = data.NFTEntryResponses
      const listed = entries.filter(entry => entry.IsForSale)
      const prices = listed.map(entry => entry.IsBuyNow ? entry.BuyNowPriceNanos : entry.MinBidAmountNanos).filter(price => Number.isSafeInteger(price) && price >= 0)
      setSale({ total: entries.length, available: listed.length, price: prices.length ? Math.min(...prices) : undefined, buyNow: listed.some(entry => entry.IsBuyNow) })
    }).catch(() => {})
    return () => { active = false }
  }, [postHash])
  const href = "/nft/" + encodeURIComponent(postHash)
  return <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-black p-3 text-xs text-white">
    <div className="mr-auto"><div>{sale ? sale.available + " of " + sale.total + " for sale" : "DeSo NFT"}</div>{sale?.price !== undefined ? <div className="text-zinc-300">from: {(sale.price / 1e9).toLocaleString(undefined, { maximumFractionDigits: 9 })} DESO</div> : null}</div>
    <Link href={href} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 font-semibold text-black"><img src="/via-leaf.svg" alt="" width="18" height="18" />View on VIA</Link>
    {sale && sale.available > 0 ? <Link href={href} className="rounded-full bg-white px-3 py-2 font-semibold text-black">{sale.buyNow ? "$ Purchase" : "Place bid"}</Link> : null}
  </div>
}
