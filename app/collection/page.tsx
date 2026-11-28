import type { Metadata } from "next"
import "../home-wide.css"
import "../creator-nft-watermark.css"

export const metadata: Metadata = {
  title: "VIAnft",
  description: "Create, collect and discover DeSo NFTs on VIA.",
}

import NFTGrid from "../nft-grid"
import ViaStoragePriceBoard from "../via-storage-price-board"
import CollectionHub from "./collection-hub"
import NfViaTopbar from "./nf-via-topbar"
import CreatorCollectionLocalizer from "./creator-collection-localizer"

export const dynamic = "force-dynamic"

export default function CollectionPage() {
  return (
    <div
      data-via-collection-page
      className="nf-via-page"
      style={{
        minHeight: "100vh",
        overflow: "hidden",
        position: "relative",
        isolation: "isolate",
        background: "#090d0b",
      }}
    >
      <CreatorCollectionLocalizer />

<div style={{ position: "relative", zIndex: 2 }}>
        <NfViaTopbar />
        <CollectionHub><NFTGrid /></CollectionHub>
        <div style={{ maxWidth: 1480, margin: "0 auto", padding: "0 20px 8px" }}>
          <ViaStoragePriceBoard />
        </div>
      </div>
    </div>
  )
}
