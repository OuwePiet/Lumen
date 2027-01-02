"use client"
import {useUI} from "./via-ui"
import {useEffect,useState,useSyncExternalStore} from "react"
import {getUsersStateless} from "deso-protocol"
import {subscribeViaUsdRate,getViaUsdRate,getViaUsdServerRate} from "./via-live-rates"
export default function ViaHeaderBalance({publicKey}:{publicKey?:string}) {
  const {ui,locale:uiLocale}=useUI()
 const price=useSyncExternalStore(subscribeViaUsdRate,getViaUsdRate,getViaUsdServerRate)
 const [snapshot,setSnapshot]=useState<{key:string;balance:number|null}|null>(null)
 useEffect(()=>{
  if(!publicKey)return
  let active=true;let sequence=0
  async function refresh(){const request=++sequence;try{
   const result=await getUsersStateless({PublicKeysBase58Check:[publicKey!],SkipForLeaderboard:false,IncludeBalance:true,GetUnminedBalance:false},{nodeURI:"https://node.deso.org"})
   const nanos=result.UserList?.find(u=>u.PublicKeyBase58Check===publicKey)?.BalanceNanos
   if(active&&request===sequence)setSnapshot({key:publicKey!,balance:typeof nanos==="number"&&Number.isFinite(nanos)&&nanos>=0?nanos/1e9:null})
  }catch{if(active&&request===sequence)setSnapshot({key:publicKey!,balance:null})}}
  void refresh();const timer=window.setInterval(refresh,60000);window.addEventListener("focus",refresh)
  return()=>{active=false;window.clearInterval(timer);window.removeEventListener("focus",refresh)}
 },[publicKey])
 const balance=publicKey&&snapshot?.key===publicKey?snapshot.balance:null
 const usd=(n:number)=>n.toLocaleString(uiLocale,{style:"currency",currency:"USD",maximumFractionDigits:2})
 return <div className="via-header-balance"><span>{ui("price")}<br/><strong>{price!=null?usd(price):ui("na")}</strong></span><span>{ui("balance")}<br/><strong>{!publicKey?ui("signin"):balance!=null?balance.toLocaleString(uiLocale,{maximumFractionDigits:4}):ui("na")}</strong>{balance!=null&&price!=null?` · ${usd(balance*price)}`:""}</span></div>
}