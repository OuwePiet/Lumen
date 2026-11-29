"use client"
import { useState } from "react"
import { identity, createDeSoTokenMarketOrder, createDeSoTokenLimitOrder } from "deso-protocol"

const pendingOrders = new Set<string>()

export default function WalletDex({publicKey}: {publicKey: string}) {
  const [buy,setBuy] = useState("")
  const [sell,setSell] = useState("")
  const [quantity,setQuantity] = useState("")
  const [price,setPrice] = useState("")
  const [kind,setKind] = useState("market")
  const [side,setSide] = useState<"BID"|"ASK">("BID")
  const [fill,setFill] = useState("FILL_OR_KILL")
  const [status,setStatus] = useState("")
  const [busy,setBusy] = useState(false)

  const field = "block w-full rounded border border-zinc-600 bg-zinc-950 p-2"
  async function submit() {
    if(pendingOrders.has(publicKey)) { setStatus("An order is still pending in DeSo."); return }
    pendingOrders.add(publicKey); setBusy(true); setStatus("")
    try {
      if ((await identity.snapshot()).currentUser?.publicKey !== publicKey) return
      const params = {TransactorPublicKeyBase58Check:publicKey, BuyingDAOCoinCreatorPublicKeyBase58Check:buy.trim(), SellingDAOCoinCreatorPublicKeyBase58Check:sell.trim(), Quantity:quantity.trim(), OperationType:side, FillType:fill}
      const result = kind === "market" ? await createDeSoTokenMarketOrder(params) : await createDeSoTokenLimitOrder({...params,Price:price.trim()})
      setStatus(result.submittedTransactionResponse ? "Submitted to DeSo." : "Submission not confirmed.")
    } catch(error) { setStatus(error instanceof Error ? error.message : String(error)) }
    finally {pendingOrders.delete(publicKey);setBusy(false)}
  }
  return <form className="mb-5 grid gap-3 rounded-xl border border-zinc-700 p-4" onSubmit={e=>{e.preventDefault();void submit()}}>
    <h2>DeSo DEX</h2>
    <label>Buying coin (public key / DESO)<input className={field} required value={buy} onChange={e=>setBuy(e.target.value)}/></label>
    <label>Selling coin (public key / DESO)<input className={field} required value={sell} onChange={e=>setSell(e.target.value)}/></label>
    <label>Order<select className={field} value={kind} onChange={e=>{setKind(e.target.value);setFill("FILL_OR_KILL")}}><option value="market">Market</option><option value="limit">Limit</option></select></label>
    <label>Direction<select className={field} value={side} onChange={e=>setSide(e.target.value==="ASK"?"ASK":"BID")}><option value="BID">BID</option><option value="ASK">ASK</option></select></label>
    <label>Quantity ({side==="BID"?"buy":"sell"})<input className={field} required inputMode="decimal" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
    {kind==="limit" && <label>Price<input className={field} required inputMode="decimal" value={price} onChange={e=>setPrice(e.target.value)}/></label>}
    <label>Execution<select className={field} value={fill} onChange={e=>setFill(e.target.value)}><option>FILL_OR_KILL</option><option>IMMEDIATE_OR_CANCEL</option>{kind==="limit" && <option>GOOD_TILL_CANCELLED</option>}</select></label>
    <button className={field} disabled={busy}>Submit via DeSo</button><p role="status">{status}</p>
  </form>
}
