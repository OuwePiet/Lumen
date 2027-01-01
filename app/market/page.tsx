import type { Metadata } from "next"
import Link from "next/link"
import NFTAcceptTransferControl from "../nft-accept-transfer-control"
import { getNFTsForUser } from "deso-protocol"
import MarketLocalizedText from "./market-localized-text"
import MarketIdentityRedirect from "./market-identity-redirect"
export const metadata: Metadata = {
  title: "NFT Market",
  description: "Browse DeSo NFT listings, sale offers, bids and transfers through the VIA marketplace.",
}


export const dynamic = "force-dynamic"

type NFTEntry = {
  SerialNumber?: number
  IsForSale?: boolean
  IsPending?: boolean
  OwnerPublicKeyBase58Check?: string
  MinBidAmountNanos?: number
  IsBuyNow?: boolean
  BuyNowPriceNanos?: number
}

type Post = {
  Body?: string
  ProfileEntryResponse?: { Username?: string } | null
}

type NFTRecord = {
  PostEntryResponse?: Post | null
  NFTEntryResponses?: NFTEntry[] | null
}

type NFTMapResponse = {
  NFTsMap?: Record<string, NFTRecord>
}

function title(body?: string) {
  const text = (body ?? "").replace(/https?:\/\/nftz\.me\/\S+/gi, "").replace(/\s+/g, " ").trim()
  return text ? (text.length > 78 ? text.slice(0, 75) + "..." : text) : "Untitled NFT"
}

function formatDeso(nanos?: number) {
  if (typeof nanos !== "number" || !Number.isFinite(nanos)) return "—"
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 9 }).format(nanos / 1_000_000_000)
}

async function loadNFTs(publicKey: string, filter: { IsForSale?: boolean; IsPending?: boolean }) {
  return await getNFTsForUser({ UserPublicKeyBase58Check: publicKey, ReaderPublicKeyBase58Check: publicKey, ...filter }, { nodeURI: "https://node.deso.org" })
}

function flatten(map?: Record<string, NFTRecord>) {
  const rows: Array<{ hash: string; post: Post; entry: NFTEntry }> = []
  for (const [hash, record] of Object.entries(map ?? {})) {
    if (!/^[0-9a-fA-F]{64}$/.test(hash)) continue
    for (const entry of record.NFTEntryResponses ?? []) {
      rows.push({ hash, post: record.PostEntryResponse ?? {}, entry })
    }
  }
  return rows
}

export default async function MarketPage({ searchParams }: { searchParams: Promise<{ publicKey?: string }> }) {
  const { publicKey } = await searchParams
  let listings: ReturnType<typeof flatten> = []
  let transfers: ReturnType<typeof flatten> = []
  let error = false

  if (publicKey) {
    try {
      const [listingData, pendingData] = await Promise.all([
        loadNFTs(publicKey, { IsForSale: true }),
        loadNFTs(publicKey, { IsPending: true }),
      ])
      listings = flatten(listingData.NFTsMap)
      transfers = flatten(pendingData.NFTsMap)
    } catch {
      error = true
    }
  }

  const query = publicKey ? "?publicKey=" + encodeURIComponent(publicKey) : ""

  return (
    <main className="via-modern-panel mx-auto min-h-screen max-w-6xl bg-[var(--via-bg)] px-3 py-5 sm:px-5 text-zinc-100">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]"><MarketLocalizedText kind="marketplace" /></p>
        <h1 className="mt-1 text-2xl font-semibold"><MarketLocalizedText kind="heading" /></h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400"><MarketLocalizedText kind="intro" /></p>
      </header>

      <h2 className="mt-5 text-lg font-semibold text-[#9adbb2]">Your Zone</h2>
      <nav aria-label="Your Zone" className="mt-3 flex flex-wrap gap-2">
        <Link href="/collection" className="flex min-h-11 items-center rounded-lg border border-[var(--via-border)] px-3 py-2 text-sm text-zinc-300"><MarketLocalizedText kind="collection" /></Link>
        <Link href="/studio" className="flex min-h-11 items-center rounded-lg border border-[var(--via-border)] px-3 text-sm text-zinc-300">Mint</Link>
        <Link href={"/market/received-bids" + query} className="flex min-h-11 items-center rounded-lg border border-[var(--via-border)] px-3 py-2 text-sm text-zinc-300"><MarketLocalizedText kind="receivedBids" /></Link>
        <Link href={"/market/my-bids" + query} className="flex min-h-11 items-center rounded-lg border border-[var(--via-border)] px-3 py-2 text-sm text-zinc-300"><MarketLocalizedText kind="myBids" /></Link>
        <a href="#listings" className="flex min-h-11 items-center rounded-lg border border-[var(--via-border)] px-3 py-2 text-sm text-zinc-300"><MarketLocalizedText kind="listings" /></a>
        <a href="#transfers" className="flex min-h-11 items-center rounded-lg border border-[var(--via-border)] px-3 py-2 text-sm text-zinc-300"><MarketLocalizedText kind="transfers" /></a>
      </nav>

      {!publicKey ? (
        <><MarketIdentityRedirect /><p className="mt-4 rounded-xl border border-[var(--via-border)] bg-[var(--via-surface)] p-4 text-sm text-zinc-400">Connect your DeSo account from the VIA homepage to view its listings and transfers.</p></>
      ) : error ? <p className="mt-4 text-sm text-amber-300"><MarketLocalizedText kind="loadError" /></p> : (
        <>
          <section id="listings" className="mt-5 scroll-mt-24">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold"><MarketLocalizedText kind="listings" /></h2>
              <span className="text-xs text-zinc-500"><MarketLocalizedText kind="listedCount" count={listings.length} /></span>
            </div>
            {listings.length === 0 ? <p className="mt-3 text-sm text-zinc-500"><MarketLocalizedText kind="noForSale" /></p> : (
              <div className="mt-4 grid gap-2">
                {listings.map(({hash,post,entry},index)=><Link key={hash+":"+entry.SerialNumber+":"+index} href={"/nft/"+hash+(publicKey?"?returnTo=market&publicKey="+encodeURIComponent(publicKey):"")} className="rounded-xl border border-[var(--via-border)] bg-[var(--via-surface)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="text-sm font-semibold">{title(post.Body)}</p><p className="mt-1 text-xs text-zinc-500">{post.ProfileEntryResponse?.Username ? "@"+post.ProfileEntryResponse.Username+" · " : ""}<MarketLocalizedText kind="edition" /> #{entry.SerialNumber ?? "?"}</p></div>
                    <p className="text-sm text-[#9adbb2]">{entry.IsBuyNow && typeof entry.BuyNowPriceNanos === "number" ? <><MarketLocalizedText kind="buyNow" /> {formatDeso(entry.BuyNowPriceNanos)} DESO</> : <><MarketLocalizedText kind="minBid" /> {formatDeso(entry.MinBidAmountNanos)} DESO</>}</p>
                  </div>
                </Link>)}
              </div>
            )}
          </section>

          <section id="transfers" className="mt-5 scroll-mt-24">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold"><MarketLocalizedText kind="transfers" /></h2>
              <span className="text-xs text-zinc-500"><MarketLocalizedText kind="pendingCount" count={transfers.length} /></span>
            </div>
            {transfers.length === 0 ? <p className="mt-3 text-sm text-zinc-500"><MarketLocalizedText kind="noTransfers" /></p> : (
              <div className="mt-4 grid gap-2">
                {transfers.map(({hash,post,entry},index)=><div key={hash+":"+entry.SerialNumber+":"+index}><Link href={"/nft/"+hash+(publicKey?"?returnTo=market&publicKey="+encodeURIComponent(publicKey):"")} className="rounded-xl border border-[var(--via-border)] bg-[var(--via-surface)] p-3">
                  <p className="text-sm font-semibold">{title(post.Body)}</p>
                  <p className="mt-1 text-xs text-zinc-500">{post.ProfileEntryResponse?.Username ? "@"+post.ProfileEntryResponse.Username+" · " : ""}<MarketLocalizedText kind="edition" /> #{entry.SerialNumber ?? "?"} · <MarketLocalizedText kind="pendingOnDeSo" /></p>
                </Link>{entry.IsPending === true && entry.OwnerPublicKeyBase58Check === publicKey && typeof entry.SerialNumber === "number" ? <NFTAcceptTransferControl showRejectLink postHash={hash} editions={[{serialNumber:entry.SerialNumber,isPending:true,ownerPublicKey:entry.OwnerPublicKeyBase58Check}]} /> : null}</div>)}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}
