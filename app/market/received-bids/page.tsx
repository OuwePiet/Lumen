import Link from "next/link"
import NFTReceivedBids from "../../nft-received-bids"
import { getNFTsForUser, getAllBidsForNFT } from "deso-protocol"
import ReceivedBidsIdentityRedirect from "./received-bids-identity-redirect"

export const dynamic = "force-dynamic"

type Entry={SerialNumber?:number;OwnerPublicKeyBase58Check?:string}
type Post={HasUnlockable?:boolean;Body?:string;ProfileEntryResponse?: { Username?: string } | null}
type Owned={PostEntryResponse?:Post;NFTEntryResponses?:Entry[]}
type Bid={PublicKeyBase58Check?:string;SerialNumber?:number;BidAmountNanos?:number}

function title(body?:string){const t=(body??"").replace(/https?:\/\/nftz\.me\/\S+/gi,"").replace(/\s+/g," ").trim();return t?(t.length>78?t.slice(0,75)+"...":t):"Untitled NFT"}
function deso(n?:number){return typeof n==="number"?new Intl.NumberFormat("en-US",{maximumFractionDigits:9}).format(n/1_000_000_000):"—"}
function shortKey(k?:string){return k&&k.length>22?k.slice(0,10)+"…"+k.slice(-8):(k??"Unknown bidder")}

export default async function ReceivedBidsPage({searchParams}:{searchParams:Promise<{publicKey?:string}>}){
 const {publicKey}=await searchParams
 let rows:Array<{hash:string;post:Post;serial:number;bidder:string;amount:number;owner?:string}>=[]
 let error=""
 if(publicKey){
  try{
   const ownedData=await getNFTsForUser({UserPublicKeyBase58Check:publicKey,ReaderPublicKeyBase58Check:publicKey},{nodeURI:"https://node.deso.org"})
   const owned=Object.entries(ownedData.NFTsMap??{}).filter(([hash])=>/^[0-9a-fA-F]{64}$/.test(hash))
   const results=await Promise.all(owned.map(async([hash,record])=>{
    const serials=new Set((record.NFTEntryResponses??[]).map(e=>e.SerialNumber).filter((n):n is number=>typeof n==="number"))
    if(serials.size===0)return []
    const data=await getAllBidsForNFT({ReaderPublicKeyBase58Check:publicKey,PostHashHex:hash},{nodeURI:"https://node.deso.org"})
    return (data.BidEntryResponses??[]).filter((b)=>typeof b.PublicKeyBase58Check==="string"&&typeof b.SerialNumber==="number"&&serials.has(b.SerialNumber)&&typeof b.BidAmountNanos==="number"&&b.BidAmountNanos>0).map(b=>({hash,post:record.PostEntryResponse??{},serial:b.SerialNumber,bidder:b.PublicKeyBase58Check,amount:b.BidAmountNanos,owner:record.NFTEntryResponses?.find(e=>e.SerialNumber===b.SerialNumber)?.OwnerPublicKeyBase58Check}))
   }))
   rows=results.flat().sort((a,b)=>b.amount-a.amount)
  }catch{error="VIA could not load received NFT bids for this DeSo account right now."}
 }
 const q=publicKey?"?publicKey="+encodeURIComponent(publicKey):""
 return <main className="mx-auto min-h-screen max-w-5xl px-3 py-5 sm:px-5 text-zinc-100">
  <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]">VIA Marketplace</p><h1 className="mt-1 text-2xl font-semibold">Open Bids to Be Accepted</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Active native DeSo bids on NFT editions owned by this account. Accept Bid is available here for verified non-unlockable editions. Open the NFT for other bids.</p></div><Link href={"/market"+q} className="text-sm text-[#8fd4a9]">Back to Market</Link></div>
  {!publicKey?<><ReceivedBidsIdentityRedirect /><p className="mt-4 rounded-xl border border-zinc-800 bg-black/20 p-4 text-sm text-zinc-400">Connect your DeSo account from the VIA homepage to view received bids.</p></>:error?<p className="mt-4 text-sm text-amber-300">{error}</p>:rows.length===0?<p className="mt-4 rounded-xl border border-zinc-800 p-5 text-sm text-zinc-400">No active received NFT bids found.</p>:<div className="mt-4 grid gap-2">{rows.map((r,i)=><div key={r.hash+":"+r.serial+":"+r.bidder+":"+i}><Link href={"/nft/"+r.hash+(publicKey?"?returnTo=received-bids&publicKey="+encodeURIComponent(publicKey):"")} className="rounded-xl border border-zinc-800 bg-black/20 p-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">{title(r.post.Body)}</p><p className="mt-1 text-xs text-zinc-500">{r.post.ProfileEntryResponse?.Username?"@"+r.post.ProfileEntryResponse.Username+" · ":""}Edition #{r.serial} · {shortKey(r.bidder)}</p></div><p className="text-sm font-semibold text-[#9adbb2]">{deso(r.amount)} DESO</p></div></Link>{r.owner === publicKey && r.post.HasUnlockable === false ? <NFTReceivedBids postHash={r.hash} hasUnlockable={false} editions={[{serialNumber:r.serial,ownerPublicKey:r.owner}]} bids={[{serialNumber:r.serial,bidderPublicKey:r.bidder,bidAmountNanos:r.amount}]} /> : null}</div>)}</div>}
 </main>
}
