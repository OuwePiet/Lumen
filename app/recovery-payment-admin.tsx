"use client"

import {useEffect, useState, type ReactNode} from "react"
import {viaModernIdentity} from "./deso-identity-modern"

type Rate = {cents:number; amountNanos:number; recipient:string; checkedAt:number}
type Result = {username:string; key:string; version?:number; status:"waived"|"removed"|"unknown"|"paid"|"pending"|"missing"|"free"|"exempt"}

async function readAdmin(actor:string, signal:AbortSignal, username?:string, change?:{key:string;version:number;active:boolean}) {
  const jwt = await viaModernIdentity.jwt()
  const response = await fetch("/api/via/recovery-payment",{
    method:"POST", cache:"no-store", signal,
    headers:{"content-type":"application/json",authorization:"Bearer "+jwt,"x-via-public-key":actor},
    body:JSON.stringify({action:change ? "admin-exemption" : username ? "admin-lookup":"admin-rate",username,...change})
  })
  if (!response.ok || (await viaModernIdentity.currentUser())?.publicKey !== actor) throw new Error("Unavailable")
  return response.json()
}

export default function RecoveryPaymentAdmin({actor,dutch,children}:{actor:string;dutch:boolean;children:ReactNode}) {
  const t = (nl:string,en:string)=>dutch ? nl : en
  const [mode,setMode] = useState(0)
  const [rate,setRate] = useState<Rate|null>()
  const [revision,refresh] = useState(0)
  const [input,setInput] = useState("")
  const [saving,setSaving] = useState(false)
  const [failed,setFailed] = useState(false)
  const [query,setQuery] = useState<{name:string}>()
  const [result,setResult] = useState<Result|null>()
  const [confirming,setConfirming] = useState<Result>()
  useEffect(()=>{
    const controller = new AbortController()
    setRate(undefined)
    readAdmin(actor,controller.signal).then(data=>{
      if (!controller.signal.aborted) setRate(data)
    }).catch(()=>{if (!controller.signal.aborted) setRate(null)})
    return ()=>controller.abort()
  },[actor,revision])
  useEffect(()=>{
    if (!query) return
    const controller = new AbortController()
    readAdmin(actor,controller.signal,query.name).then(data=>{
      if (!controller.signal.aborted) setResult(data)
    }).catch(()=>{if (!controller.signal.aborted) setResult(null)})
    return ()=>controller.abort()
  },[actor,query])
  async function toggle() {
    if (!result || result.version===undefined || saving) return
    const active=result.status!=="waived"
    const question=active ? t("Vrijstelling geven aan","Grant exemption to") : t("Vrijstelling intrekken voor","Revoke exemption for")
    const warning = result.status === "pending" ? "\n\n"+t(
      "De eerdere betaalpoging blijft open. Een vrijstelling geeft toegang en annuleert geen transactie.",
      "The earlier payment attempt remains pending. An exemption grants access without cancelling any transaction."
    ) : ""
    if (active && !window.confirm(question+" @"+result.username+"?\n"+result.key+warning)) return
    if (!active && confirming !== result) {
      setConfirming(result)
      return
    }
    setConfirming(undefined)
    setSaving(true)
    setFailed(false)
    try {
      const updated=await readAdmin(actor,AbortSignal.timeout(25000),result.username,{key:result.key,version:result.version,active})
      setResult(updated)
    } catch {
      setFailed(true)
      setResult(undefined)
      setQuery(undefined)
    } finally {setSaving(false)}
  }
  const labels = {
    waived:t("Vrijgesteld door beheerder","Exempted by administrator"),
    removed:t("Vrijstelling ingetrokken. Controleer opnieuw voor de betaalstatus.","Exemption revoked. Check again for payment status."),
    unknown:t("Betaalstatus onbekend. Niet opnieuw betalen.","Status unavailable. Do not send again."),
    paid:t("Betaling bevestigd","Payment confirmed"),
    pending:t("Bevestiging onzeker. Niet opnieuw betalen.","Confirmation pending. Do not send again."),
    missing:t("Geen vrijstelling. Geen bevestigd Recovery-betaalbewijs gevonden.","No exemption or confirmed Recovery receipt found."),
    exempt:t("Vrijgesteld","Exempt"),
    free:t("Vrije toegang","Free access")
  }
  const button = "rounded-lg border border-neutral-600 px-4 py-2 hover:border-green-400 disabled:opacity-60"
  const locale = dutch ? "nl-NL":"en-US"
  const free = Date.now() >= Date.parse("2027-01-13T00:00:00+01:00")
  return <section className="mb-5 space-y-4 rounded-xl border border-neutral-600 p-5">
    <h2 className="text-xl font-semibold">{t("Beheer · Recovery-betalingen","Admin · Recovery payments")}</h2>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p role="status">{rate ? <>1 DESO = {(rate.cents/100).toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:8})} USD · {new Date(rate.checkedAt).toLocaleTimeString(locale)}</> :
        rate === null ? t("Koers of ontvanger niet verifieerbaar.","Cannot verify rate or recipient.") : t("Koers ophalen…","Loading rate…")}</p>
      <button type="button" className={button} disabled={rate===undefined} onClick={()=>refresh(n=>n+1)}>{t("Koers vernieuwen","Refresh rate")}</button>
    </div>
    <h3 className="font-semibold">{t("Bekijken als creator","Preview as creator")}</h3>
    <div className="flex flex-wrap gap-2">
      {[t("Onbetaald","Unpaid"),t("Betaald","Paid"),t("Vrijgesteld","Exempt")].map((label,i)=>
        <button type="button" key={i} aria-pressed={mode===i} onClick={()=>setMode(i)}
          className={button+(mode===i?" bg-green-800 text-white":"")}>{label}</button>)}
    </div>
    <div className="space-y-3 rounded-lg bg-neutral-900 p-4 text-white">
      <p className="text-sm text-green-300">{t("Voorbeeld · Geen betaling of wijziging van toegang mogelijk.","Preview · Payments and access changes are disabled.")}</p>
      {free ? <p>{labels.free}</p> : mode===0 ? <>
        {children}
        {rate && <><p className="break-all text-sm">@Arnoud · {rate.recipient}</p>
          <button type="button" disabled className="rounded-lg bg-green-800 px-5 py-3 opacity-70">{t("Betaal $10 in DESO","Pay $10 in DESO")}</button></>}
      </> : <>
        <p>{mode===1 ? labels.paid : labels.exempt} · {t("Recovery opent zonder betaalstap.","Recovery opens without a payment step.")}</p>
        <div className="flex flex-wrap gap-2">{[t("Zoeken en veiligstellen","Find and save"),t("Mijn bibliotheek","My library"),t("Herstellen","Restore")].map(label=>
          <button type="button" key={label} disabled className={button}>{label}</button>)}</div>
      </>}
    </div>
    <form className="space-y-2 border-t border-neutral-700 pt-4" onSubmit={event=>{
      event.preventDefault()
      const name=input.trim().replace(/^@/,"")
      if (!name) return
      setResult(undefined)
      setFailed(false)
      setConfirming(undefined)
      setQuery({name})
    }}>
      <label htmlFor="recovery-lookup" className="font-semibold">{t("Betalingsstatus op DeSo-gebruikersnaam","Payment status by DeSo username")}</label>
      <div className="flex flex-wrap gap-2">
        <input id="recovery-lookup" className="min-w-0 flex-1 rounded-lg border border-neutral-600 bg-transparent p-2" placeholder={t("@naam","@name")} disabled={saving} value={input} maxLength={26} required pattern="@?[A-Za-z0-9_]{1,25}" onChange={event=>{setConfirming(undefined);setInput(event.target.value);setQuery(undefined);setResult(undefined)}}/>
        <button type="submit" className={button} disabled={saving || !!query && result===undefined}>{t("Controleren","Check")}</button>
      </div>
      <div role="status" className="break-all">{query && (result ? <><strong>@{result.username} · {labels[result.status]}</strong><p className="text-sm">{result.key}</p></> :
        result===null ? t("Profiel of betaalstatus niet beschikbaar. Probeer opnieuw.","Profile or status unavailable. Try again.") : t("Controleren…","Checking…"))}</div>
    </form>
    {failed && <p role="alert">{t("Wijziging niet bevestigd. Controleer de status opnieuw.","Change not confirmed. Check the status again.")}</p>}
    {result && result.version!==undefined && ["missing","pending","waived"].includes(result.status) &&
      (confirming===result && result.status==="waived" ?
        <div role="group" aria-label={t("Intrekking bevestigen","Confirm revocation")} className="space-y-3 rounded-lg border border-amber-500 p-4">
          <p className="font-semibold">{t("Vrijstelling intrekken voor","Revoke exemption for")} @{result.username}?</p>
          <p>{t("Deze vrijstelling vervalt. Betalingen en openstaande betaalpogingen blijven behouden.",
            "This exemption will end. Payments and pending attempts are preserved.")}</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={button} onClick={()=>setConfirming(undefined)}>{t("Annuleren","Cancel")}</button>
            <button type="button" className="rounded-lg bg-red-800 px-4 py-2 text-white" onClick={toggle}>{t("Ja, vrijstelling intrekken","Yes, revoke exemption")}</button>
          </div>
        </div> :
      <button type="button" className={button} disabled={saving} onClick={toggle}>
        {saving ? t("Opslaan…","Saving…") : result.status==="waived" ? t("Vrijstelling intrekken","Revoke exemption") : t("Vrijstelling geven","Grant exemption")} @{result.username}
      </button>)}
  </section>
}
