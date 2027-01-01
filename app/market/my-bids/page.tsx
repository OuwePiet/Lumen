import Link from "next/link"
import NFTMyBids from "../../nft-my-bids"
import { getNFTBidsForUser } from "deso-protocol"
import MyBidsIdentityRedirect from "./my-bids-identity-redirect"

export const dynamic = "force-dynamic"

type Bid = {
  PostHashHex?: string | null
  SerialNumber?: number
  BidAmountNanos?: number
}

type Post = {
  Body?: string
  ProfileEntryResponse?: { Username?: string } | null
}

function title(body?: string) {
  const text = (body ?? "").replace(/https?:\/\/\S+/g, "").trim()
  return text ? text.slice(0, 80) : "Untitled NFT"
}

function formatDeso(nanos?: number) {
  if (typeof nanos !== "number") return "—"
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 9 }).format(nanos / 1_000_000_000)
}

export default async function MarketMyBidsPage({ searchParams }: { searchParams: Promise<{ publicKey?: string }> }) {
  const { publicKey } = await searchParams
  let bids: Bid[] = []
  let posts: Record<string, Post> = {}
  let error = ""

  if (publicKey) {
    try {
      const data = await getNFTBidsForUser({ UserPublicKeyBase58Check: publicKey, ReaderPublicKeyBase58Check: publicKey }, { nodeURI: "https://node.deso.org" })
      bids = (data.NFTBidEntries ?? []).filter((bid) =>
        typeof bid.BidAmountNanos === "number" &&
        bid.BidAmountNanos > 0 &&
        typeof bid.PostHashHex === "string" &&
        /^[0-9a-fA-F]{64}$/.test(bid.PostHashHex)
      )
      posts = data.PostHashHexToPostEntryResponse ?? {}
    } catch {
      error = "VIA could not load your DeSo bids right now."
    }
  }

  const marketHref = publicKey ? "/market?publicKey=" + encodeURIComponent(publicKey) : "/market"

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-3 py-5 sm:px-5 text-zinc-100">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]">VIA Marketplace</p>
          <h1 className="mt-1 text-2xl font-semibold">My Bids</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">One quiet overview of active NFT bids from a DeSo account. Cancel My Bid is available for the active account. Open an NFT to change its bid.</p>
        </div>
        <Link href={marketHref} className="text-sm text-[#8fd4a9] hover:text-[#9adbb2]">Back to Market</Link>
      </div>

      {!publicKey ? (
        <><MyBidsIdentityRedirect /><p className="mt-4 rounded-xl border border-zinc-800 bg-black/20 p-4 text-sm text-zinc-400">Connect your DeSo account from the VIA homepage to view your bids.</p></>
      ) : error ? <p className="mt-4 text-sm text-amber-300">{error}</p> : bids.length === 0 ? (
        <p className="mt-4 rounded-xl border border-zinc-800 p-5 text-sm text-zinc-400">No active NFT bids found for this DeSo account.</p>
      ) : (
        <div className="mt-4 grid gap-2">
          {bids.sort((a,b)=>(b.BidAmountNanos??0)-(a.BidAmountNanos??0)).map((bid,index) => {
            const hash = bid.PostHashHex ?? ""
            const post = posts[hash]
            return (
              <div key={hash+":"+bid.SerialNumber+":"+index}><Link href={"/nft/"+hash+(publicKey?"?returnTo=my-bids&publicKey="+encodeURIComponent(publicKey):"")} className="rounded-xl border border-zinc-800 bg-black/20 p-3 transition hover:border-zinc-700">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{title(post?.Body)}</p>
                    <p className="mt-1 text-xs text-zinc-500">{post?.ProfileEntryResponse?.Username ? "@"+post.ProfileEntryResponse.Username+" · " : ""}Edition #{bid.SerialNumber ?? "?"}</p>
                  </div>
                  <p className="text-sm font-semibold text-[#9adbb2]">{formatDeso(bid.BidAmountNanos)} DESO</p>
                </div>
              </Link>
              {publicKey && typeof bid.SerialNumber === "number" && typeof bid.BidAmountNanos === "number" ? <NFTMyBids postHash={hash} bids={[{serialNumber:bid.SerialNumber,bidderPublicKey:publicKey,bidAmountNanos:bid.BidAmountNanos}]} /> : null}
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}
