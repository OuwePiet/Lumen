"use client"
import Link from "next/link"
import ProfileCoinHolders from "../profile-coin-holders"
import { useEffect,useState,useRef } from "react"
import { waitForTransactionFound, identity,getSingleProfile,buyCreatorCoin,sellCreatorCoin,transferCreatorCoin } from "deso-protocol"
import { ArrowLeftRight,Send,ShoppingCart } from "lucide-react"
import { useViaIdentitySession } from "../../use-via-identity-session"
import { readDeSoWallet } from "../../deso-wallet-read"
type Mode="buy"|"sell"|"transfer"
type CoinData={publicKey:string;username:string;coinPriceDeSoNanos:number|null;numberOfHolders:number|null;coinsInCirculationNanos:number|null}
type WalletData={publicKey:string;balanceDeSo:number;creatorCoinHoldings:Array<{creatorPublicKey:string;balanceCoins:number}>}
const n=(v:number|null,d=4)=>v===null?"—":new Intl.NumberFormat("en-US",{maximumFractionDigits:d}).format(v)
export default function CreatorCoinPage(){
 const session=useViaIdentitySession()
 const [mode,setMode]=useState<Mode>("buy"),[coin,setCoin]=useState<CoinData|null>(null),[walletSnapshot,setWallet]=useState<WalletData|null>(null)
 useEffect(()=>{
  setCoin(null);setWallet(null)
  if(!session)return
  const controller=new AbortController()
  readDeSoWallet(session.publicKey).then(w=>{if(!controller.signal.aborted)setWallet(w)}).catch(()=>{})
  return()=>controller.abort()
 },[session?.publicKey])

 const [creator,setCreator]=useState("")
 const activeAccount=useRef(session?.publicKey)
 activeAccount.current=session?.publicKey
 const ownCoinSelected=coin?.publicKey===creator.trim()
 useEffect(()=>{
  let active=true;setCoin(null)
  const key=creator.trim()
  if(key)getSingleProfile({PublicKeyBase58Check:key},{nodeURI:"https://node.deso.org"}).then(({Profile:p})=>{if(active&&p?.PublicKeyBase58Check===key)setCoin({publicKey:key,username:p.Username,coinPriceDeSoNanos:p.CoinPriceDeSoNanos??null,numberOfHolders:p.CoinEntry?.NumberOfHolders??null,coinsInCirculationNanos:p.CoinEntry?.CoinsInCirculationNanos??null})}).catch(()=>{})
  return()=>{active=false}
 },[creator])
 const [recipient,setRecipient]=useState("")
 const [amount,setAmount]=useState("")
 const [minimum,setMinimum]=useState("")
 const [status,setStatus]=useState("")
 const [busy,setBusy]=useState(false)
 const lock=useRef(false)
 useEffect(()=>{setCreator(session?.publicKey??"");setRecipient("");setAmount("");setMinimum("");setStatus("")},[session?.publicKey])
 async function submit(){
  if(lock.current||!session)return
  const raw=amount.trim().replace(",",".")
  if(!/^\d+(\.\d{1,9})?$/.test(raw)||!creator.trim()||(mode==="transfer"&&!recipient.trim())){setStatus("Enter transaction details.");return}
  const [whole,fraction=""]=raw.split(".")
  const nanos=Number(whole+fraction.padEnd(9,"0"))
  if(!Number.isSafeInteger(nanos)||nanos<=0){setStatus("Invalid amount.");return}
  const minRaw=minimum.trim().replace(",",".")
  const [mw,mf=""]=minRaw.split(".")
  const minNanos=minRaw?Number(mw+mf.padEnd(9,"0")):undefined
  if(mode!=="transfer"&&minRaw&&(!/^\d+(\.\d{1,9})?$/.test(minRaw)||!Number.isSafeInteger(minNanos))){setStatus("Invalid minimum amount.");return}
  lock.current=true;setBusy(true);setStatus("")
  try{
   if((await identity.snapshot()).currentUser?.publicKey!==session.publicKey){setStatus("Account changed.");return}
   const common={CreatorPublicKeyBase58Check:creator.trim(),TransactionFees:[]}
   const result=mode==="buy"?await buyCreatorCoin({...common,UpdaterPublicKeyBase58Check:session.publicKey,DeSoToSellNanos:nanos,MinCreatorCoinExpectedNanos:minNanos},{localConstruction:false}):mode==="sell"?await sellCreatorCoin({...common,UpdaterPublicKeyBase58Check:session.publicKey,CreatorCoinToSellNanos:nanos,MinDeSoExpectedNanos:minNanos},{localConstruction:false}):await transferCreatorCoin({...common,SenderPublicKeyBase58Check:session.publicKey,ReceiverUsernameOrPublicKeyBase58Check:recipient.trim(),CreatorCoinToTransferNanos:nanos},{localConstruction:false})
   if(activeAccount.current!==session.publicKey)return
   const txnHash = result.submittedTransactionResponse?.TxnHashHex
   if (!txnHash) throw new Error("Missing DeSo transaction hash")
   await waitForTransactionFound(txnHash)
   if(activeAccount.current!==session.publicKey)return
      setAmount("");setStatus("Transaction found on DeSo.")
  }catch{if(activeAccount.current===session.publicKey)setStatus("Not confirmed. Check DeSo before retrying.")}finally{lock.current=false;setBusy(false)}
 }
 const tabs:[Mode,string,typeof ShoppingCart][]=[["buy","Buy",ShoppingCart],["sell","Sell",ArrowLeftRight],["transfer","Transfer",Send]]
 const wallet=walletSnapshot?.publicKey===session?.publicKey?walletSnapshot:null
 const ownHolding=wallet&&session?wallet.creatorCoinHoldings.find(h=>h.creatorPublicKey===session.publicKey)?.balanceCoins??0:null
 return <main className="min-h-screen bg-[#050807] p-4 text-zinc-100"><section className="mx-auto max-w-md rounded-2xl border border-[#8fd4a9]/25 bg-[#0b1710] p-4">
  <div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.16em] text-[#8fd4a9]">VIA · DeSo</p><h1 className="text-xl font-semibold">{ownCoinSelected&&coin?.username?coin.username+"’s Coin":"Creator Coin"}</h1></div><Link href="/profile" className="text-sm text-zinc-400">Close</Link></div>
  <div className="mt-4 grid grid-cols-2 gap-2 text-xs"><div className="rounded-xl border border-zinc-800 bg-black/20 p-3"><span className="text-zinc-500">DESO available</span><strong className="mt-1 block text-sm">{wallet?n(wallet.balanceDeSo):"—"} DESO</strong></div><div className="rounded-xl border border-zinc-800 bg-black/20 p-3"><span className="text-zinc-500">Your coin balance</span><strong className="mt-1 block text-sm">{n(wallet?wallet.creatorCoinHoldings.find(h=>h.creatorPublicKey===creator.trim())?.balanceCoins??0:null)} coins</strong></div><div className="rounded-xl border border-zinc-800 bg-black/20 p-3"><span className="text-zinc-500">Coin price</span><strong className="mt-1 block text-sm">{ownCoinSelected&&coin?.coinPriceDeSoNanos!=null?n(coin.coinPriceDeSoNanos/1e9)+" DESO":"—"}</strong></div><div className="rounded-xl border border-zinc-800 bg-black/20 p-3"><span className="text-zinc-500">Holders</span><strong className="mt-1 block text-sm">{ownCoinSelected&&coin?.numberOfHolders!=null?n(coin.numberOfHolders,0):"—"}</strong></div></div>
  <div className="mt-5 grid grid-cols-3 gap-2">{tabs.map(([id,label,Icon])=><button key={id} onClick={()=>setMode(id)} className={"flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold "+(mode===id?"border-[#8fd4a9]/55 bg-[#10271a] text-[#9adbb2]":"border-zinc-800 bg-black/20 text-zinc-400")}><Icon className="h-4 w-4"/>{label}</button>)}</div>
  {session ? <form className="mt-5 grid gap-3" onSubmit={e=>{e.preventDefault();void submit()}}><label>Creator public key<input className="block w-full rounded border border-zinc-600 bg-transparent p-2" value={creator} onChange={e=>setCreator(e.target.value)} required /></label>{mode==="transfer"?<label>Recipient<input className="block w-full rounded border border-zinc-600 bg-transparent p-2" value={recipient} onChange={e=>setRecipient(e.target.value)} required /></label>:null}<label>{mode==="buy"?"DESO":"Creator Coins"}<input className="block w-full rounded border border-zinc-600 bg-transparent p-2" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} required /></label>{mode!=="transfer"?<label>Minimum to receive (optional)<input className="block w-full rounded border border-zinc-600 bg-transparent p-2" inputMode="decimal" value={minimum} onChange={e=>setMinimum(e.target.value)} /></label>:null}<button disabled={busy} className="min-h-11 rounded-xl border border-[#8fd4a9]/55">{mode==="buy"?"Buy":mode==="sell"?"Sell":"Transfer"}</button><p role="status">{status}</p></form>:<p>Log in with DeSo Identity first.</p>}
 {coin?.publicKey && ownCoinSelected ? <ProfileCoinHolders key={coin.publicKey} publicKey={coin.publicKey}/> : null}
 </section></main>
}