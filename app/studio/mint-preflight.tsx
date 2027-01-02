"use client"
import MintBackup, { type MintReceipt } from "./mint-backup"
import { mintCost } from "./mint-cost"

import { FormEvent, useEffect, useMemo, useRef, useState } from "react"
import { viaModernIdentity, type ViaModernIdentityUser } from "../deso-identity-modern"

import { waitForTransactionFound, createNFT, identity } from "deso-protocol"

type MintQuote = {
  resolved?: boolean
  source?: string
  reason?: string
  quotedAt?: string
  createdAt?: string
  quotedForPublicKey?: string
  quote?: {
    feeNanos?: number | null
    spendAmountNanos?: number | null
    totalInputNanos?: number | null
    changeAmountNanos?: number | null
  }

  mint?: {
    nftPostHashHex?: string
    numCopies?: number
    hasUnlockable?: boolean
    isForSale?: boolean
    minBidAmountNanos?: number
    creatorRoyaltyBasisPoints?: number
    coinRoyaltyBasisPoints?: number
    isBuyNow?: boolean
    buyNowPriceNanos?: number
  }
}

const field = "w-full rounded-[11px] border border-zinc-700/80 bg-[#050807] px-3 py-3 text-base text-zinc-100 outline-none focus:border-[#8fd4a9]/55 focus:ring-2 focus:ring-[#8fd4a9]/10"
const check = "h-4 w-4 accent-[#8fd4a9]"

function nanos(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? `${value.toLocaleString()} nanos` : "Not returned"
}

function sumKnownNanos(...values: Array<number | null | undefined>) {
  return values.every((value) => typeof value === "number" && Number.isFinite(value)) ? values.reduce<number>((sum, value) => sum + Number(value), 0) : null
}

export default function MintPreflight({ initialPostHash = "", original, step = "terms" }: { step?: "terms" | "costs"; initialPostHash?: string; original?: {hash:string;key:string;file:File|null}|null }) {
  const [session, setSession] = useState<ViaModernIdentityUser | null>(null)
  const [mintAccounts, setMintAccounts] = useState<ViaModernIdentityUser[]>([])
  const [accountSwitchBusy, setAccountSwitchBusy] = useState(false)
  const [postHash, setPostHash] = useState(initialPostHash)
  const [copies, setCopies] = useState("1")
  const [forSale, setForSale] = useState(false)
  const [buyNow, setBuyNow] = useState(false)
  const [minBid, setMinBid] = useState("0")
  const [buyNowPrice, setBuyNowPrice] = useState("0")
  const [creatorRoyalty, setCreatorRoyalty] = useState("0")
  const [coinRoyalty, setCoinRoyalty] = useState("0")
  const [unlockable, setUnlockable] = useState(false)
  const [loading, setLoading] = useState(false)
  const requestInFlight = useRef(false)
  const requestSequence = useRef(0)
  const [result, setResult] = useState<MintQuote | null>(null)
  const [quotedPublicKey, setQuotedPublicKey] = useState("")
  const [message, setMessage] = useState("Enter mint terms to request a fresh DeSo constructor quote.")
  const [preflightFailed, setPreflightFailed] = useState(false)
  const [mintStatus, setMintStatus] = useState<"idle"|"preparing"|"approval"|"submitting"|"done"|"error">("idle")
  const [mintMessage, setMintMessage] = useState("")
  const [receipt,setReceipt]=useState<MintReceipt|null>(null)

  useEffect(() => {
    if (initialPostHash && /^[0-9a-fA-F]{64}$/.test(initialPostHash)) setPostHash(initialPostHash)
  }, [initialPostHash])

  useEffect(() => {
    void Promise.all([viaModernIdentity.currentUser(), viaModernIdentity.alternateUsers()]).then(([user, alternates]) => {
      setSession(user)
      setMintAccounts(user ? [user, ...alternates.filter((candidate) => candidate.publicKey !== user.publicKey)] : alternates)
    })
    return viaModernIdentity.subscribe((user) => {
      requestSequence.current += 1
      setSession(user)
      void viaModernIdentity.alternateUsers().then((alternates) => setMintAccounts(user ? [user, ...alternates.filter((candidate) => candidate.publicKey !== user.publicKey)] : alternates))
      setMintStatus("idle")
      setMintMessage("DeSo Identity changed. Refresh the optional cost estimate.")
    })
  }, [])

  useEffect(() => {
    requestSequence.current += 1
    setResult(null)
    setQuotedPublicKey("")
    setPreflightFailed(false)
    setMessage("Terms changed. Refresh the optional DeSo cost estimate.")
  }, [postHash, copies, forSale, buyNow, minBid, buyNowPrice, creatorRoyalty, coinRoyalty, unlockable])

const visibleCostBoundaryNanos = result?.resolved ? sumKnownNanos(result.quote?.feeNanos, result.quote?.spendAmountNanos) : null
  const quoteSessionMismatch = Boolean(result?.resolved && quotedPublicKey && session?.publicKey !== quotedPublicKey)
  const quoteReadinessCode = !result?.resolved ? "unresolved" : quoteSessionMismatch ? "identity_changed" : !quotedPublicKey || quotedPublicKey !== session?.publicKey ? "owner_mismatch" : "ready"
  const quoteReadinessReason = quoteReadinessCode === "unresolved" ? "No resolved quote" : quoteReadinessCode === "identity_changed" ? "Identity changed" : quoteReadinessCode === "owner_mismatch" ? "Quote owner mismatch" : ""
  const quoteUsable = quoteReadinessCode === "ready"

  const validationMessage = useMemo(() => {
    if (!session) return "Log in with DeSo Identity to request a mint quote."
    if (!/^[0-9a-fA-F]{64}$/.test(postHash.trim())) return "Enter a valid 64-character DeSo NFT post hash."
    if (!Number.isSafeInteger(Number(copies)) || Number(copies) < 1) return "Copies must be a positive whole number. DeSo determines the maximum."
    if (![minBid, buyNowPrice, creatorRoyalty, coinRoyalty].map(Number).every((n) => Number.isSafeInteger(n) && n >= 0)) return "Prices and royalties must be non-negative whole numbers."
    return ""
  }, [session, postHash, copies, minBid, buyNowPrice, creatorRoyalty, coinRoyalty, buyNow, forSale, unlockable])

  const valid = useMemo(() => {
    const ints = [copies, minBid, buyNowPrice, creatorRoyalty, coinRoyalty].map(Number)
    return Boolean(session && /^[0-9a-fA-F]{64}$/.test(postHash.trim()) && ints.every(Number.isSafeInteger) && ints.every((n) => n >= 0) && Number(copies) >= 1)
  }, [session, postHash, copies, minBid, buyNowPrice, creatorRoyalty, coinRoyalty, buyNow, forSale, unlockable])

  async function switchMintAccount(publicKey: string) {
    if (!session || publicKey === session.publicKey || accountSwitchBusy) return
    setAccountSwitchBusy(true)
    requestSequence.current += 1
    setResult(null); setQuotedPublicKey(""); setPreflightFailed(false); setMintStatus("idle")
    setMessage("Switching active DeSo account. The previous cost estimate is cleared.")
    try {
      await viaModernIdentity.setActiveUser(publicKey)
    } catch {
      setMessage("The DeSo account could not be switched. Nothing was minted.")
    } finally {
      setAccountSwitchBusy(false)
    }
  }

  const mintLock=useRef(false)
  function mintParams(key:string){
    return {UpdaterPublicKeyBase58Check:key,NFTPostHashHex:postHash.trim(),NumCopies:Number(copies),HasUnlockable:unlockable,IsForSale:forSale,MinBidAmountNanos:forSale?Number(minBid):0,NFTRoyaltyToCreatorBasisPoints:Number(creatorRoyalty),NFTRoyaltyToCoinBasisPoints:Number(coinRoyalty),IsBuyNow:forSale&&buyNow,BuyNowPriceNanos:forSale&&buyNow?Number(buyNowPrice):0,AdditionalDESORoyaltiesMap:{},AdditionalCoinRoyaltiesMap:{},TransactionFees:[]}
  }
  async function assertMintAccount(key:string){
    if((await identity.snapshot()).currentUser?.publicKey!==key)throw new Error("Account changed")
  }
  async function requestPreflight(){
    if(!valid||!session||requestInFlight.current||mintLock.current)return
    requestInFlight.current=true
    const requestId=++requestSequence.current,key=session.publicKey,params=mintParams(key)
    setLoading(true);setResult(null);setPreflightFailed(false)
    try{
      await assertMintAccount(key)
      const {constructedTransactionResponse:tx}=await createNFT(params,{broadcast:false,checkPermissions:false,localConstruction:false})
      await assertMintAccount(key)
      if(requestId!==requestSequence.current)return
      const {fee,spend}=mintCost(tx.FeeNanos,tx.TotalInputNanos,tx.ChangeAmountNanos)
      if(!tx.TransactionHex||!Number.isSafeInteger(fee)||fee<0||!Number.isSafeInteger(spend)||spend<0||!Number.isSafeInteger(fee+spend))throw new Error("Invalid quote")
      const now=Date.now()
      setResult({resolved:true,source:"deso-create-nft-constructor",quotedAt:new Date(now).toISOString(),createdAt:new Date(now).toISOString(),quotedForPublicKey:key,quote:{feeNanos:fee,spendAmountNanos:spend,totalInputNanos:tx.TotalInputNanos,changeAmountNanos:tx.ChangeAmountNanos}})
      setQuotedPublicKey(key);setMessage("Unsigned DeSo quote loaded. Nothing signed or submitted.")
    }catch{if(requestId===requestSequence.current){setPreflightFailed(true);setMessage("Direct DeSo quote unavailable.")}}
    finally{requestInFlight.current=false;setLoading(false)}
  }
  async function prepareMint(){
    if(!session||!valid||mintLock.current||accountSwitchBusy)return
    const key=session.publicKey,params=mintParams(session.publicKey)

    mintLock.current=true;setReceipt(null);setMintStatus("preparing")
    let submitting=false
    try{
      await assertMintAccount(key)
      submitting=true;setMintStatus("submitting")
      const response=await createNFT(params,{localConstruction:false})
      const hash=response.submittedTransactionResponse?.TxnHashHex
      if(!hash||!/^[a-f0-9]{64}$/i.test(hash))throw Error("Missing transaction hash")
      await waitForTransactionFound(hash)
      setReceipt({hash,postHash:params.NFTPostHashHex,key,original:original?.hash===params.NFTPostHashHex&&original.key===key?original.file:null})
      setMintStatus("done");setMintMessage("NFT mint submitted to DeSo. Refresh to verify.")
    }catch{setMintStatus("error");setMintMessage(submitting?"Submission uncertain. Verify on DeSo before retrying.":"Mint not submitted. Check the active DeSo account.")}
    finally{mintLock.current=false;setResult(null)}
  }

  function resetPreflight() {
    requestSequence.current += 1
    setResult(null)
    setQuotedPublicKey("")
    setPreflightFailed(false)
    setMessage("Mint quote cleared. Enter or confirm terms, then request a fresh DeSo quote.")
  }

  async function runPreflight(event: FormEvent) {
    event.preventDefault()
    await requestPreflight()
  }

  return (
    <section id="mint-terms" className="mb-4 scroll-mt-24 rounded-[14px] border border-zinc-800/80 bg-zinc-950/55 p-5 sm:p-6" aria-labelledby="mint-preflight-heading">
      <div hidden={step !== "terms"}><div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8fd4a9]">NFT mint preflight</p><h2 id="mint-preflight-heading" className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">Set terms. Optionally check live cost. Mint through DeSo.</h2><p className="mt-3 text-sm leading-6 text-zinc-400">VIA uses DeSo's native create-nft constructor. This visible step only prepares an unsigned transaction to read the current fee/spend context; it cannot sign, broadcast, charge or mint.</p><p className="mt-3 rounded-[10px] border border-amber-900/40 bg-amber-950/10 px-3 py-2 text-xs leading-5 text-amber-100/80">Sensitive-content rule: if the source post contains nudity, sexual or other explicit media, mark that post as explicit/sensitive before minting. VIA then carries the creator-declared DeSo metadata into NFT display and shields the media by default. VIA does not place the entire platform behind an 18+ gate.</p></div>
        <span className="rounded-[9px] border border-[#8fd4a9]/30 bg-[#0c1711]/40 px-3 py-2 text-xs font-semibold text-[#8fd4a9]">No blockchain write</span>
      </div>

      {!session ? <p className="mt-5 rounded-[11px] border border-amber-900/50 bg-amber-950/15 px-4 py-3 text-sm text-amber-100/80">Log in with DeSo Identity first. VIA will use only the active public key for this preflight.</p> : <div className="mt-5 rounded-[11px] border border-zinc-800/80 bg-black/20 p-4"><label className="grid gap-2"><span className="text-sm font-semibold text-zinc-200">Mint from DeSo account</span><select value={session.publicKey} disabled={accountSwitchBusy || mintStatus === "preparing" || mintStatus === "approval" || mintStatus === "submitting"} onChange={(e)=>void switchMintAccount(e.target.value)} className={field}>{mintAccounts.map((account)=><option key={account.publicKey} value={account.publicKey}>{account.publicKey}</option>)}</select></label><p className="mt-2 break-all text-xs text-zinc-500">Active signing public key: <span className="text-zinc-300">{session.publicKey}</span></p><p className="mt-2 text-xs leading-5 text-zinc-500">Changing account clears the current mint quote. VIA will request a fresh quote for the selected DeSo account if you request an updated cost estimate.</p></div>}
      </div><form onSubmit={runPreflight} className="mt-3 grid gap-3"><div hidden={step !== "terms"}><div className="grid gap-3">
        <label className="grid gap-2"><span className="text-sm font-semibold text-zinc-200">NFT post hash</span><input className={field} value={postHash} onChange={(e)=>setPostHash(e.target.value)} maxLength={64} autoCapitalize="none" autoCorrect="off" placeholder="64-character DeSo post hash"/></label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-2"><span className="text-sm font-semibold text-zinc-200">Copies</span><input className={field} type="number" min="1" step="1" value={copies} onChange={(e)=>setCopies(e.target.value)}/></label>
          <label className="grid gap-2"><span className="text-sm font-semibold text-zinc-200">Creator royalty</span><span className="text-xs text-zinc-500">100 basis points = 1%. DeSo validates royalty limits.</span><input className={field} type="number" min="0" step="1" value={creatorRoyalty} onChange={(e)=>setCreatorRoyalty(e.target.value)}/></label>
          <label className="grid gap-2"><span className="text-sm font-semibold text-zinc-200">Coin royalty</span><span className="text-xs text-zinc-500">Optional creator-coin royalty, entered in basis points.</span><input className={field} type="number" min="0" step="1" value={coinRoyalty} onChange={(e)=>setCoinRoyalty(e.target.value)}/></label>
        </div>
        <div className="flex flex-wrap gap-5 rounded-[11px] border border-zinc-800/80 bg-black/20 p-4 text-sm text-zinc-300">
          <label className="flex items-center gap-2"><input className={check} type="checkbox" checked={forSale} onChange={(e)=>{setForSale(e.target.checked); if(!e.target.checked)setBuyNow(false)}}/>Offer for sale</label>
          <label className="flex items-center gap-2"><input className={check} type="checkbox" checked={buyNow} disabled={!forSale || unlockable} onChange={(e)=>setBuyNow(e.target.checked)}/>Buy Now</label>
          <label className="flex items-center gap-2"><input className={check} type="checkbox" checked={unlockable} onChange={(e)=>{{setUnlockable(e.target.checked); if(e.target.checked)setBuyNow(false)}}}/>Has unlockable</label>
        </div>
        {forSale ? <div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-2"><span className="text-sm font-semibold text-zinc-200">Minimum bid</span><span className="text-xs text-zinc-500">DeSo nanos; 1 DESO = 1,000,000,000 nanos. No fiat conversion is assumed here.</span><input className={field} type="number" min="0" step="1" value={minBid} onChange={(e)=>setMinBid(e.target.value)}/></label>{buyNow?<label className="grid gap-2"><span className="text-sm font-semibold text-zinc-200">Buy Now price</span><span className="text-xs text-zinc-500">DeSo nanos; VIA does not treat this as an EUR/USD checkout price.</span><input className={field} type="number" min="0" step="1" value={buyNowPrice} onChange={(e)=>setBuyNowPrice(e.target.value)}/></label>:null}</div> : null}

        </div></div><div hidden={step !== "costs"}><div className="grid gap-3">{validationMessage ? <p className="rounded-[10px] border border-zinc-800/80 bg-black/20 px-3 py-2 text-xs leading-5 text-zinc-500">{validationMessage}</p> : null}
        <button id="mint-costs" type="submit" disabled={!valid || loading} className="scroll-mt-24 min-h-11 w-fit rounded-[11px] border border-[#8fd4a9]/45 px-4 py-2 text-sm font-semibold text-[#9adbb2] disabled:border-zinc-800 disabled:text-zinc-600">{loading ? "Checking current DeSo cost…" : "Check current mint cost"}</button>
        <p className="text-sm leading-6 text-zinc-400" role="status">{message}</p>
        {preflightFailed ? <button type="button" disabled={!valid || loading} onClick={() => void requestPreflight()} className="w-fit rounded-[9px] border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-300 disabled:opacity-40">{loading ? "Retrying…" : "Retry current quote"}</button> : null}
      </div></div></form>

      <div hidden={step !== "costs"}>{quoteUsable ? <div role="status" aria-live="polite" className="mt-4 rounded-[11px] border border-[#8fd4a9]/25 bg-[#8fd4a9]/5 px-4 py-3 text-sm leading-6 text-[#b8e5c8]">Cost estimate available for the selected account. DeSo calculates the final transaction at submission. Nothing has been signed or submitted.</div> : null}
      {result?.resolved ? <div className="mt-4 rounded-[12px] border border-zinc-800/80 bg-black/25 p-4"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">Preflight status</p><span role="status" aria-live="polite" className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${quoteUsable ? "border-[#8fd4a9]/35 text-[#9adbb2]" : "border-red-900/60 text-red-200"}`}>{quoteUsable ? "Fresh · account matched" : `Estimate unavailable · ${quoteReadinessReason}`}<span aria-hidden="true" className={`font-mono text-[10px] ${quoteUsable ? "text-[#8fd4a9]/70" : "text-red-300/60"}`}>{quoteReadinessCode}</span></span></div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8fd4a9]">Selected mint terms</p><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Copies</p><p className="mt-1 text-sm text-zinc-200">{result.mint?.numCopies ?? "—"}</p></div><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Sale</p><p className="mt-1 text-sm text-zinc-200">{result.mint?.isForSale ? (result.mint?.isBuyNow ? "Buy Now" : "Auction / bids") : "Not for sale"}</p></div><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Creator royalty</p><p className="mt-1 text-sm text-zinc-200">{typeof result.mint?.creatorRoyaltyBasisPoints === "number" ? `${(result.mint.creatorRoyaltyBasisPoints / 100).toFixed(2)}%` : "—"}</p></div><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Unlockable</p><p className="mt-1 text-sm text-zinc-200">{result.mint?.hasUnlockable ? "Yes" : "No"}</p></div><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Coin royalty</p><p className="mt-1 text-sm text-zinc-200">{typeof result.mint?.coinRoyaltyBasisPoints === "number" ? `${(result.mint.coinRoyaltyBasisPoints / 100).toFixed(2)}%` : "—"}</p></div><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Minimum bid</p><p className="mt-1 text-sm text-zinc-200">{result.mint?.isForSale ? nanos(result.mint?.minBidAmountNanos) : "Not applicable"}</p></div><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Buy Now price</p><p className="mt-1 text-sm text-zinc-200">{result.mint?.isBuyNow ? nanos(result.mint?.buyNowPriceNanos) : "Not applicable"}</p></div><div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Post hash</p><p className="mt-1 break-all text-xs text-zinc-300">{result.mint?.nftPostHashHex ?? "—"}</p></div></div><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Network fee</p><p className="mt-1 text-sm text-zinc-200">{nanos(result.quote?.feeNanos)}</p></div>
        <div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Spend amount</p><p className="mt-1 text-sm text-zinc-200">{nanos(result.quote?.spendAmountNanos)}</p></div>
        <div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Estimated total cost</p><p className="mt-1 text-sm font-semibold text-zinc-100">{nanos(visibleCostBoundaryNanos)}</p><p className="mt-1 text-xs leading-5 text-zinc-500">DeSo network fee + constructor spend. Storage/provider costs are not included unless separately resolved.</p></div>
        <div><p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Quote created</p><p className="mt-1 text-sm text-zinc-200">{result.createdAt ? new Date(result.createdAt).toLocaleTimeString() : "Unavailable"}</p></div>
      </div></div> : null}

        {quoteSessionMismatch ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[11px] border border-red-900/50 bg-red-950/15 px-4 py-3 text-sm leading-6 text-red-100/80"><span>The active DeSo Identity changed after this quote was created. This estimate no longer matches the active account.</span><button type="button" disabled={!valid || loading} onClick={() => void requestPreflight()} className="rounded-[9px] border border-red-800/60 px-3 py-1.5 text-xs font-semibold text-red-100 disabled:opacity-40">{loading ? "Refreshing…" : "Quote active account"}</button></div> : null}

      <div className="mt-4 rounded-[11px] border border-amber-900/50 bg-amber-950/15 px-4 py-3 text-sm leading-6 text-amber-100/80">Any changed mint term invalidates the displayed quote. The cost estimate is optional. DeSo constructs the final mint transaction and controls permissions and signing. Payment/provider checkout remain separate from this native mint flow; NFT transfer is handled by the released owner controls on NFT detail.</div>
      <div className="mt-4 flex flex-wrap gap-3">{result?.resolved ? <button type="button" onClick={resetPreflight} className="min-h-11 rounded-[11px] border border-zinc-700 px-4 py-2 text-sm text-zinc-300">Clear quote</button> : null}<button type="button" disabled={!valid || accountSwitchBusy || mintStatus === "preparing" || mintStatus === "approval" || mintStatus === "submitting"} onClick={() => void prepareMint()} className="min-h-11 rounded-[11px] border border-[#8fd4a9]/45 bg-transparent px-4 py-2 text-sm font-semibold text-[#9adbb2] disabled:border-zinc-800 disabled:text-zinc-600">{mintStatus === "preparing" ? "Preparing mint…" : mintStatus === "approval" ? "Review in DeSo…" : mintStatus === "submitting" ? "Submitting…" : "Review & mint in DeSo"}</button></div>{receipt && receipt.key===session?.publicKey && receipt.postHash===postHash.trim() ? <MintBackup key={receipt.hash} receipt={receipt}/> : null}{mintMessage ? <p className={`mt-3 text-sm ${mintStatus === "done" ? "text-[#9adbb2]" : mintStatus === "error" ? "text-amber-300" : "text-zinc-400"}`} role="status">{mintMessage}</p> : null}
    </div></section>
  )
}
