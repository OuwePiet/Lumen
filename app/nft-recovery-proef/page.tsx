"use client"
import { viaModernIdentity } from "../deso-identity-modern"
import RecoveryPaymentAdmin from "../recovery-payment-admin"
import RecoveryPinataPanel from "../recovery-pinata-panel"
import { prepareGooglePicker, chooseGoogleFolder, uploadRecoveryZip, renewGoogleToken, chooseRecoveryArchives, readRecoveryArchive, ensureRecoveryFolder, saveRecoveryEntry } from "../recovery-google-drive"
import { useEffect, useRef, useState } from "react"
import { readViaLocalSettings, VIA_SETTINGS_EVENT } from "../via-local-settings"
import { getSingleProfile, getProfiles } from "deso-protocol"
import { readRecoveryCreated } from "../nft-recovery-read"
import { useNftRecoveryAccount } from "../use-nft-recovery-account"

import { paymentFailure, sendRecoveryPayment, type RecoveryQuote } from "../recovery-send-deso"

const receipts = new Map<string,string>()

async function paymentRequest(actor:string, action:string, token?:string, session?:string) {
  const jwt = session ?? await viaModernIdentity.jwt()
  const response = await fetch("/api/via/recovery-payment",{
    method:"POST",cache:"no-store",signal:AbortSignal.timeout(25000),
    headers:{"content-type":"application/json",authorization:"Bearer "+jwt,"x-via-public-key":actor},
    body:JSON.stringify({action,token})
  })
  if (!response.ok || (!session && (await viaModernIdentity.currentUser())?.publicKey !== actor)) throw new Error("Payment unavailable")
  return response.json()
}

function CreatorPaymentNotice({actor,dutch,preview=false}:{actor:string;dutch:boolean;preview?:boolean}) {
  const [quote,setQuote] = useState<RecoveryQuote>()
  const [message,setMessage] = useState("")
  const [failureNotice,setFailureNotice] = useState("")
  const [revision,recheck] = useState(0)
  const [trial,setTrial] = useState<boolean>()
  const [permissionQuote,setPermissionQuote] = useState<Pick<RecoveryQuote,"amountNanos"|"expiresAt">>()
  const busy = useRef(false)
  const t = (nl:string,en:string) => dutch ? nl : en
  useEffect(()=>{
    if (preview || Date.now() >= Date.parse("2027-01-13T00:00:00+01:00")) return
    let stopped = false
    let timer:ReturnType<typeof setTimeout>
    async function check() {
      try {
        const data = await paymentRequest(actor,"status")
        if (stopped) return
        if (data.entitlement || data.paymentRequired === false) {
          if (data.entitlement) {
            receipts.set(actor,data.entitlement)
            try { localStorage.setItem("via-recovery-entitlement:"+actor,data.entitlement) } catch {}
          }
          window.dispatchEvent(new Event("via:recovery:entitlement"))
          return
        }
        setTrial(!!data.trial)
        if (data.trialEnded) {
          setMessage(t("Testperiode afgelopen.","Test period ended."))
          return
        }
        if (data.quote) {
          const ready = await viaModernIdentity.recoveryPermission(actor,data.quote.amountNanos,false)
          if (stopped) return
          if (ready) setQuote(data.quote)
          else setPermissionQuote(data.quote)
          setMessage("")
          return
        }
        if (data.pendingNanos && data.permissionUntil > Date.now()) {
          const ready = await viaModernIdentity.recoveryPermission(actor,data.pendingNanos,false)
          if (stopped) return
          if (!busy.current) {
            setPermissionQuote(ready ? undefined : {amountNanos:data.pendingNanos,expiresAt:data.permissionUntil})
            setMessage(ready
              ? t("Toestemming aanwezig. De eerdere betaling is nog niet bevestigd. Betaal niet opnieuw.","Permission available. Previous payment unconfirmed. Do not pay again.")
              : t("Geen bevestigde betaling gevonden. U kunt alleen de toestemming bijwerken. De eerdere poging blijft geblokkeerd.","No confirmed payment found. You can update permission only. The previous attempt remains locked."))
          }
        } else if (data.insufficient) {
          setMessage(data.pending
            ? t("Onvoldoende saldo voor een nieuwe betaling. De eerdere poging is nog niet bevestigd. Betaal niet opnieuw.","Insufficient balance for a new payment. Previous attempt unconfirmed. Do not pay again.")
            : t("Onvoldoende DESO-saldo voor de bijdrage plus netwerkkosten. Er is geen betaling gestart.","Insufficient DESO balance for the contribution plus network fees. No payment started."))
        } else {
          setMessage(t("Eerdere poging nog niet bevestigd. Betaal niet opnieuw.","Previous attempt unconfirmed. Do not pay again."))
        }
      } catch {
        if (stopped) return
        setMessage(t("Controle mislukt. We proberen het opnieuw.","Check failed. Retrying."))
      }
      timer = setTimeout(check,10000)
    }
    void check()
    return ()=>{stopped=true; clearTimeout(timer)}
  },[actor,preview,revision])
  async function authorize() {
    if (!permissionQuote || busy.current) return
    busy.current = true
    setFailureNotice("")
    setMessage(t("Wachten op DeSo Identity…","Waiting for DeSo Identity…"))
    const timer = setTimeout(()=>setMessage(t("Geen antwoord van DeSo. Controleer of Safari het venster blokkeert. Er is geen betaling gestart.","No DeSo response. Check whether Safari blocked the window. No payment started.")),15000)
    try {
      if (Date.now() < permissionQuote.expiresAt)
        await viaModernIdentity.recoveryPermission(actor,permissionQuote.amountNanos,true)
    } catch {
      setFailureNotice(t("Toestemming niet bevestigd. Geen betaling gestart.","Permission unconfirmed. No payment started."))
    } finally {
      clearTimeout(timer)
      busy.current = false
      setPermissionQuote(undefined)
      setMessage("")
      recheck(n=>n+1)
    }
  }
  async function pay() {
    if (!quote || busy.current) return
    const amount = (quote.amountNanos / 1e9).toLocaleString(dutch ? "nl-NL" : "en-US", {maximumFractionDigits:9})
    if (!window.confirm(t(
      "Nu " + amount + " DESO (" + (quote.trial ? "test US$ 0,01" : "$10") + ") aan @Arnoud betalen? DeSo brengt ook netwerkkosten in rekening.",
      "Send " + amount + " DESO (" + (quote.trial ? "test US$ 0.01" : "$10") + ") to @Arnoud now? DeSo network fees also apply."
    ))) return
    busy.current = true
    setFailureNotice("")
    setQuote(undefined)
    setMessage(t("Saldo controleren…","Checking balance…"))
    let timedOut = false
    const watchdog = setTimeout(()=>{
      timedOut = true
      setMessage(t("Status onzeker. Betaal niet opnieuw.","Status uncertain. Do not pay again."))
      recheck(n=>n+1)
    },30000)
    try {
      const session = await viaModernIdentity.jwt()
      if ((await viaModernIdentity.currentUser())?.publicKey !== actor) return
      if (timedOut) return
      const result = await paymentRequest(actor,"reserve",quote.token,session)
      if (!result.reserved) return
      if (timedOut) {
        await paymentRequest(actor,"cancel",quote.token,session)
        return
      }
      setMessage(t("Wachten op DeSo Identity…","Waiting for DeSo Identity…"))
      try {
        await sendRecoveryPayment(actor,quote)
      } catch (error) {
        const failure = paymentFailure(error)
        if (failure !== "unknown") {
          await paymentRequest(actor,"cancel",quote.token,session)
          setFailureNotice(failure === "balance" ? t("Onvoldoende saldo.","Insufficient balance.") : t("Betaling afgebroken.","Payment cancelled."))
        }
      }
    } catch {
      setMessage(t("Status onzeker. Controle loopt.","Status uncertain. Checking."))
    } finally {
      clearTimeout(watchdog)
      busy.current = false
      recheck(n=>n+1)
    }
  }
  if (Date.now() >= Date.parse("2027-01-13T00:00:00+01:00")) return null
  return <section className="mt-4 space-y-3 rounded-lg border border-neutral-600 p-4">
    <h2 className="font-semibold">{t("Eenmalige bijdrage voor Recovery","One-time Recovery contribution")}</h2>
    <p>{t("Voor herstel en archivering van uw eigen NFTz-bestanden tot en met 12 januari 2027.","For recovery and archiving of your own NFTz files through January 12, 2027.")}</p>
    {(preview || trial !== undefined) && <p>{trial ? t("Echte testbetaling @DECUS · US$ 0,01","Real test payment @DECUS · US$ 0.01") : "$10 USD"} → @Arnoud {t("plus DeSo-netwerkkosten","plus DeSo network fees")}</p>}
    {!preview && <p role="status">{failureNotice || message || (!quote && !permissionQuote && t("Toegang controleren…","Checking access…"))}</p>}
    {permissionQuote && <div>
      <p>{t("DeSo vraagt toestemming voor één overboeking. De limiet inclusief kostenruimte is ","DeSo requests permission for one transfer. The limit including fee allowance is ")}
        {((permissionQuote.amountNanos+10000)/1e9).toLocaleString(dutch?"nl-NL":"en-US",{maximumFractionDigits:9})} DESO.
        {t(" Toestemming kan netwerkkosten hebben. U bevestigt de betaling apart."," Authorization may incur network fees. You confirm payment separately.")}</p>
      <button type="button" className="mt-3 rounded-lg bg-green-700 px-5 py-3" onClick={authorize}>{t("DeSo Identity openen","Open DeSo Identity")}</button>
    </div>}
    {quote && <><p className="break-all">@Arnoud · {quote.recipient}</p>
      <button className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white" type="button" onClick={pay}>
        {quote.trial ? t("Betaal US$ 0,01 in DESO","Pay US$ 0.01 in DESO") : t("Betaal $10 in DESO","Pay $10 in DESO")}
      </button></>}
  </section>
}

export default function RecoveryTrial() {
  const frame = useRef<HTMLIFrameElement>(null)
  const { activePublicKey, read } = useNftRecoveryAccount()
  const [ready, setReady] = useState(false)
  const [termsKey, setTermsKey] = useState<string | null>(null)
  const [termsOpen, setTermsOpen] = useState(false)
  const [termsDutch, setTermsDutch] = useState(false)
  useEffect(() => {
    setTermsKey(null); setTermsOpen(false)
    if (activePublicKey) { try { if (localStorage.getItem("via-recovery-terms-20261227:"+activePublicKey)==="accepted") setTermsKey(activePublicKey) } catch {} }
  }, [activePublicKey])
  useEffect(() => {
    const sync = () => setTermsDutch(readViaLocalSettings().interfaceLanguage === "Dutch")
    sync(); window.addEventListener(VIA_SETTINGS_EVENT,sync)
    const guide = () => setTermsOpen(true)
    window.addEventListener("via:recovery:guide",guide)
    return () => { window.removeEventListener(VIA_SETTINGS_EVENT,sync); window.removeEventListener("via:recovery:guide",guide) }
  }, [])
  const [driveAllowed, setDriveAllowed] = useState(false)
  const [ownerAllowed, setOwnerAllowed] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  useEffect(() => { window.dispatchEvent(new CustomEvent("via:recovery:admin-state",{detail:adminOpen && ownerAllowed})); return () => { window.dispatchEvent(new CustomEvent("via:recovery:admin-state",{detail:false})) } }, [adminOpen,ownerAllowed])
  useEffect(() => {
    if (!ownerAllowed) return
    const openAdmin = () => {
      setAdminOpen(open => !open)
    }
    window.addEventListener("via:recovery:admin", openAdmin)
    return () => window.removeEventListener("via:recovery:admin", openAdmin)
  }, [ownerAllowed])
  const entitlementHeaders = (key: string): Record<string,string> => {
    const cached = receipts.get(key)
    if (cached) return {"x-via-recovery-entitlement":cached}
    try { const token = localStorage.getItem("via-recovery-entitlement:"+key); return token ? {"x-via-recovery-entitlement":token} : {} } catch { return {} }
  }
  const [accessRevision, setAccessRevision] = useState(0)
  useEffect(() => {
    const refresh = () => setAccessRevision(value => value + 1)
    window.addEventListener("via:recovery:entitlement", refresh)
    return () => window.removeEventListener("via:recovery:entitlement", refresh)
  }, [])
  const [denied,setDenied] = useState<string|null>(null)
  const [approvedKey, setApprovedKey] = useState<string | null>(null)
  const allowedTargets = useRef<string[] | null>([])
  useEffect(() => {
    setDenied(null); allowedTargets.current = []; setApprovedKey(null); setDriveAllowed(false); setOwnerAllowed(false); setAdminOpen(false)
    if (!activePublicKey || termsKey !== activePublicKey) return
    const controller = new AbortController()
    const refreshAccess = async () => {
      try {
        const jwt = await viaModernIdentity.jwt()
        const response = await fetch("/api/via/recovery-access", {method:"POST",headers:{"authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey,...entitlementHeaders(activePublicKey)},cache:"no-store",signal:controller.signal})
        if (response.ok) {
          const data = await response.json()
          if (!controller.signal.aborted && data.ok && (data.allowedTargets === null || Array.isArray(data.allowedTargets))) {
            allowedTargets.current = data.allowedTargets; setDriveAllowed(data.role === "owner" || data.role === "member" || data.role === "public" || data.role === "creator"); setOwnerAllowed(data.role === "owner")
            setApprovedKey(activePublicKey); return true
          }
        }
      } catch { /* fail closed */ }
      if (!controller.signal.aborted) setDenied(activePublicKey)
      return false
    }
    if (Date.now() < Date.parse("2027-01-13T00:00:00+01:00")) void refreshAccess()
    const deadline = Date.parse("2027-01-13T00:00:00+01:00")
    let timer: ReturnType<typeof setTimeout> | undefined
    let refreshed = false, refreshing = false
    const checkDeadline = () => {
      if (refreshed || refreshing || controller.signal.aborted) return
      if (timer !== undefined) clearTimeout(timer)
      const remaining = deadline - Date.now()
      if (remaining <= 0) { refreshing = true; void refreshAccess().then(ok => { refreshing = false; refreshed = ok; if (!ok && !controller.signal.aborted) timer = setTimeout(checkDeadline, 60000) }); return }
      timer = setTimeout(checkDeadline, Math.min(remaining, 2147483647))
    }
    checkDeadline()
    window.addEventListener("focus", checkDeadline)
    document.addEventListener("visibilitychange", checkDeadline)
    return () => { controller.abort(); if (timer !== undefined) clearTimeout(timer); window.removeEventListener("focus", checkDeadline); document.removeEventListener("visibilitychange", checkDeadline) }
  }, [activePublicKey, accessRevision, termsKey])
  useEffect(() => {
    const target = window as Window & { viaRecovery?: unknown }
    if (!activePublicKey || approvedKey !== activePublicKey) { setReady(false); delete target.viaRecovery; return }
    const permitted = (key: string) => allowedTargets.current === null || allowedTargets.current.includes(key)
    const requireTarget = (key: string) => { if (!permitted(key)) throw new Error("Dit account is niet beschikbaar in VIA Recovery.") }
    let drive: Awaited<ReturnType<typeof chooseGoogleFolder>> | null = null
    let active = true
    const driveAbort = new AbortController()
    const recoveryFolders = new Set<string>()
    async function withDrive<T>(operation: (selected: NonNullable<typeof drive>) => Promise<T>): Promise<T> {
      if (!active || !driveAllowed || !drive) throw new Error("Geen toegang")
      const selected = drive
      try { return await operation(selected) } catch (error) {
        if (!(error instanceof Error) || !/^Google Drive(?:-upload)?: 401$/.test(error.message)) throw error
        const token = await renewGoogleToken()
        if (!active || drive !== selected || driveAbort.signal.aborted) throw new Error("Recovery-sessie gesloten")
        drive = { ...selected, token }
        return operation(drive)
      }
    }
    target.viaRecovery = {
      async verifyDag(root: string, car: Blob, local: Blob, relativePath = "") { if (!active) throw new Error("Recovery-sessie gesloten"); const { verifyRecoveryDag } = await import("../recovery-dag"); return verifyRecoveryDag(root, car, local, driveAbort.signal, relativePath) },
      async translateGuide(text: string, language: string) { if (!active || text.length > 20000 || !/^[a-z]{2,3}$/.test(language)) throw new Error("Ongeldige vertaalopdracht"); const { translateViaTextLocally } = await import("../via-local-translation"); return translateViaTextLocally(text, language) },
      driveAllowed,
      async prepareDrive() { if (!active || !driveAllowed) throw new Error("Geen toegang"); await prepareGooglePicker() },
      async chooseDrive() { if (!active || !driveAllowed) throw new Error("Geen toegang"); const selected = await chooseGoogleFolder(); if (!active) throw new Error("Recovery-sessie gesloten"); recoveryFolders.clear(); recoveryFolders.add(selected.folderId); drive = selected; return selected.name },
      async saveDriveZip(name: string, blob: Blob) { if (!driveAllowed || !active || !drive) throw new Error("Kies eerst een Google Drive-map"); const selected = drive; try { return await uploadRecoveryZip(selected.token, selected.folderId, name, blob, driveAbort.signal) } catch (error) { if (!(error instanceof Error) || !/^Google Drive(?:-upload)?: 401$/.test(error.message)) throw error; const token = await renewGoogleToken(); if (!active || drive !== selected || driveAbort.signal.aborted) throw new Error("Recovery-sessie gesloten"); drive = { ...selected, token }; return uploadRecoveryZip(token, selected.folderId, name, blob, driveAbort.signal) } },
      async chooseDriveArchives() { if (!active || !driveAllowed || !drive) throw new Error("Kies eerst een Google Drive-map"); return chooseRecoveryArchives(drive.token) },
      async readDriveArchive(id: string) { if (!active || !driveAllowed || !drive) throw new Error("Geen toegang"); return withDrive(d => readRecoveryArchive(d.token,id,d.folderId,driveAbort.signal)) },
      async createDriveRecoveryFolder(name: string, parentId?: string) { if (!active || !driveAllowed || !drive) throw new Error("Geen toegang"); const parent = parentId || drive.folderId; if (!recoveryFolders.has(parent)) throw new Error("Map buiten Recovery"); const id = await withDrive(d => ensureRecoveryFolder(d.token,parent,name,driveAbort.signal)); if (!active || !recoveryFolders.has(parent)) throw new Error("Recovery-sessie gesloten"); recoveryFolders.add(id); return id },
      async saveDriveRecoveryEntry(folderId: string,name: string,blob: Blob,sha256: string) { if (!active || !driveAllowed || !drive) throw new Error("Geen toegang"); if (!recoveryFolders.has(folderId)) throw new Error("Map buiten Recovery"); return withDrive(d => saveRecoveryEntry(d.token,folderId,name,blob,sha256,driveAbort.signal)) },
      disconnectDrive() { recoveryFolders.clear(); drive = null },
      activePublicKey,
      permittedCreator(key: string) { return permitted(key) },
      async head(url: string, signal: AbortSignal, postHash?: string) {
        const jwt = await viaModernIdentity.jwt()
        signal.throwIfAborted()
        const response = await fetch("/api/via/recovery-head", {method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey,...entitlementHeaders(activePublicKey)},body:JSON.stringify({url,postHash}),signal,cache:"no-store"})
        const data = await response.json()
        const headers = new Headers(); const retry = response.headers.get("retry-after"); if(retry) headers.set("retry-after",retry)
        if(data.bytes!==null && Number.isSafeInteger(data.bytes)) headers.set("content-length",String(data.bytes))
        if(typeof data.mime==="string") headers.set("content-type",data.mime)
        return {ok:response.ok,status:response.status,headers}
      },
      async authorizeDownload(url: string, signal: AbortSignal, postHash?: string) {
        const jwt = await viaModernIdentity.jwt()
        signal.throwIfAborted()
        const response = await fetch("/api/via/recovery-access", {method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey,...entitlementHeaders(activePublicKey)},body:JSON.stringify({url,postHash}),signal,cache:"no-store"})
        if (!response.ok) throw new Error("RECOVERY_ACCESS_DENIED")
      },
      async media(url: string, signal: AbortSignal, postHash?: string) {
        const jwt = await viaModernIdentity.jwt()
        signal.throwIfAborted()
        return fetch("/api/via/recovery-media",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey,...entitlementHeaders(activePublicKey)},body:JSON.stringify({url,postHash}),signal,cache:"no-store"})
      },
      async search(prefix: string) {
        const requested = prefix.trim().replace(/^@/, '').slice(0,64)
        if (requested.length < 2) return []
        const data = await getProfiles({ UsernamePrefix: requested, NumToFetch: 25, ReaderPublicKeyBase58Check: "", PublicKeyBase58Check: "", Username: "", Description: "", OrderBy: "", ModerationType: "", FetchUsersThatHODL: false, AddGlobalFeedBool: false }, { nodeURI: "https://node.deso.org" })
        return (data.ProfilesFound ?? []).filter(p => p.Username && p.PublicKeyBase58Check && permitted(p.PublicKeyBase58Check)).slice(0,10).map(p => ({Username:p.Username, PublicKeyBase58Check:p.PublicKeyBase58Check, ProfilePic:"https://node.deso.org/api/v0/get-single-profile-picture/" + encodeURIComponent(p.PublicKeyBase58Check)}))
      },
      async profile(input: string) {
        const clean = input.trim().replace(/^@/, "")
        const result = await getSingleProfile(/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(clean)
          ? { PublicKeyBase58Check: clean } : { Username: clean })
        if (!result.Profile) throw new Error("Geen geldig DeSo-profiel gevonden.")
        requireTarget(result.Profile.PublicKeyBase58Check)
        return result.Profile
      },
      async posts(key: string) { requireTarget(key); return readRecoveryCreated(key, undefined, true) },
      async created(key: string) { requireTarget(key); return (await read("created", key)).data },
      async owned(key: string) { requireTarget(key); return (await read("owned", key)).data },
    }
    setReady(true)
    return () => { active = false; drive = null; driveAbort.abort(); delete target.viaRecovery }
  }, [activePublicKey, approvedKey, read, driveAllowed])
  useEffect(() => {
    const openVoice = () => {
      setAdminOpen(false)
      const bar = frame.current?.contentDocument?.getElementById("viaVoiceBar")
      const details = bar?.closest("details")
      if (details) { details.hidden = false; details.open = !details.open; if (details.open) details.scrollIntoView({block:"nearest"}) }
      if (!details && bar) { bar.hidden = false; bar.scrollIntoView({block:"nearest"}) }
      if (details?.open || (!details && bar)) bar?.querySelector<HTMLButtonElement>("#viaListen")?.focus()
      if (details && !details.open) bar?.querySelector<HTMLButtonElement>("#viaVoiceStop")?.click()
    }
    const applyAccess = () => {
      const doc = frame.current?.contentDocument
      const admin = document.getElementById("via-recovery-admin")
      const sizes = ["small", "normal", "large", "extra"]
      const size = localStorage.getItem("via:fontSize") || "normal"
      if (admin) { admin.style.zoom = ({small:"0.9",normal:"1",large:"1.15",extra:"1.3"} as Record<string,string>)[size] || "1"; admin.dataset.dyslexic = String(localStorage.getItem("viaDyslexic") === "true") }
      if (!doc) return
      doc.documentElement.dataset.recoveryFont = sizes.includes(size) ? size : "normal"
      doc.documentElement.dataset.dyslexic = String(localStorage.getItem("viaDyslexic") === "true")
    }
    const changeFont = () => {
      const sizes = ["small", "normal", "large", "extra"]
      localStorage.setItem("via:fontSize", sizes[(sizes.indexOf(localStorage.getItem("via:fontSize") || "normal") + 1) % sizes.length])
      applyAccess()
    }
    const changeDyslexic = () => { localStorage.setItem("viaDyslexic", String(localStorage.getItem("viaDyslexic") !== "true")); applyAccess() }
    window.addEventListener("via:recovery:font", changeFont)
    window.addEventListener("via:recovery:dyslexic", changeDyslexic)
    window.addEventListener("via:recovery:access-sync", applyAccess)
    const openGuide = () => { setAdminOpen(false); frame.current?.contentDocument?.getElementById("viaUiOpenGuide")?.click() }
    window.addEventListener("via:recovery:guide", openGuide)
    window.addEventListener("via:recovery:voice", openVoice)
    return () => { window.removeEventListener("via:recovery:font", changeFont); window.removeEventListener("via:recovery:dyslexic", changeDyslexic); window.removeEventListener("via:recovery:access-sync", applyAccess); window.removeEventListener("via:recovery:voice", openVoice); window.removeEventListener("via:recovery:guide", openGuide) }
  }, [])
  function syncRecoveryLanguage() {
    const doc = frame.current?.contentDocument
    const select = doc?.getElementById("viaUiLanguage") as HTMLSelectElement | null
    if (!doc || !select) return
    const language = readViaLocalSettings().interfaceLanguage
    const code = language === "Dutch" ? "nl" : "en"
    select.value = code
    select.dispatchEvent(new Event("change", { bubbles: true }))
    const row = select.parentElement
    if (row) row.style.display = "none"
    const header = doc.querySelector(".container > header") as HTMLElement | null
    if (header) header.style.display = "none"
    const notice = doc.getElementById("viaCentralLanguageNotice")
    if (notice) notice.textContent = language !== "Dutch" && language !== "English" ? "Recovery: English fallback; this interface language is not yet available." : ""
  }
  useEffect(() => {
    window.addEventListener(VIA_SETTINGS_EVENT, syncRecoveryLanguage)
    window.addEventListener("languagechange", syncRecoveryLanguage)
    return () => { window.removeEventListener(VIA_SETTINGS_EVENT, syncRecoveryLanguage); window.removeEventListener("languagechange", syncRecoveryLanguage) }
  }, [])
  if (!activePublicKey) return <p className="p-6">Log in via de centrale VIA-inlog om VIA Recovery te gebruiken.</p>
  const termsAccepted = termsKey === activePublicKey
  const terms = <section role="region" aria-label={termsDutch ? "Voorwaarden en aansprakelijkheid" : "Terms and liability"} className="mx-auto max-w-[950px] space-y-4 p-5">
    <h1 className="text-xl font-semibold">{termsDutch ? "Voorwaarden en aansprakelijkheid – VIA Recovery" : "Terms and liability – VIA Recovery"}</h1>
    <p>{termsDutch ? "VIA Recovery is onder behoorlijke druk en binnen een zeer beperkte tijd ontwikkeld, met als doel zoveel mogelijk te redden van wat wij met elkaar kwijt dreigen te raken door de beëindiging van NFTz en de bijbehorende opslagvoorzieningen." : "VIA Recovery was developed under considerable pressure and within a very limited time, to rescue as much as possible of what we collectively risk losing through the closure of NFTz and its associated storage services."}</p>
    <p>{termsDutch ? "Ondanks alle inspanningen kunnen wij niet garanderen dat alle bestanden teruggevonden, veiliggesteld, gecontroleerd of hersteld kunnen worden." : "Despite all efforts, we cannot guarantee that all files can be found, secured, verified or recovered."}</p>
    <p>{termsDutch ? "VIA is, voor zover wettelijk toegestaan, niet aansprakelijk voor:" : "To the extent permitted by law, VIA is not liable for:"}</p>
    <ul className="list-disc space-y-1 pl-6">{(termsDutch ? ["Niet-uitvoerbare of onvolledig uitgevoerde werkzaamheden.","Technische fouten, storingen en onvolkomenheden.","Ontbrekende, beschadigde of onbereikbare bestanden.","Beperkingen of beëindiging van externe opslagdiensten.","Gegevensverlies en eventuele waardevermindering van NFT's.","Handelingen en beslissingen van derden."] : ["Work that cannot be performed or is incomplete.","Technical errors, outages and imperfections.","Missing, damaged or inaccessible files.","Restrictions or termination of external storage services.","Data loss and potential loss of NFT value.","Actions and decisions of third parties."]).map(item => <li key={item}>{item}</li>)}</ul>
    <p>{termsDutch ? "De gebruiker blijft verantwoordelijk voor het controleren en veilig bewaren van de eigen bestanden." : "Users remain responsible for verifying and safely storing their own files."}</p>
    <p>{termsDutch ? "Een eventuele financiële bijdrage aan @Arnoud biedt geen garantie op succesvol herstel. VIA ontvangt hiervan niets." : "Any financial contribution to @Arnoud does not guarantee successful recovery. VIA receives none of it."}</p>
    <p>{termsDutch ? "VIA Recovery is ontwikkeld vanuit betrokkenheid bij de DeSo-gemeenschap en het behoud van haar digitale erfgoed. Wij doen wat binnen onze mogelijkheden ligt om zoveel mogelijk van dit erfgoed te behouden." : "VIA Recovery was developed out of commitment to the DeSo community and preservation of its digital heritage. We do what is within our means to preserve as much of this heritage as possible."}</p>
    <p>{termsDutch ? "De wettelijke rechten van de gebruiker blijven onverlet." : "Users' statutory rights remain unaffected."}</p>
    <button type="button" className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white" onClick={() => { if (!termsAccepted) { try { localStorage.setItem("via-recovery-terms-20261227:"+activePublicKey,"accepted") } catch {} setTermsKey(activePublicKey) } setTermsOpen(false) }}>{termsAccepted ? (termsDutch ? "Sluiten" : "Close") : (termsDutch ? "Ik ga akkoord" : "I agree")}</button>
  </section>
  if (!termsAccepted) return <main>{terms}</main>
  if (approvedKey !== activePublicKey) return <main className="mx-auto max-w-[950px] p-6"><p>VIA Recovery: toegang nog niet bevestigd.</p>{denied === activePublicKey && <CreatorPaymentNotice key={activePublicKey} actor={activePublicKey} dutch={termsDutch} />}</main>
  return ready ? <main className="mx-auto w-full max-w-none min-w-0">{termsOpen && terms}<iframe key={activePublicKey} ref={frame}
    onLoad={() => { syncRecoveryLanguage(); window.dispatchEvent(new Event("via:recovery:access-sync")) }} src="/revolver-sdk-proef.html?v=55" title="VIA Recovery proef" allow="microphone"
    style={{width:0,minWidth:"100%",maxWidth:"100%",height:"calc(100dvh - 100px)",border:0,display:adminOpen && ownerAllowed ? "none" : "block"}} />{ownerAllowed && <section id="via-recovery-admin" hidden={!adminOpen} className="mx-auto my-2 max-w-[950px] p-3"><div className="flex justify-end"><button type="button" aria-label="Beheer sluiten" title="Beheer sluiten" className="rounded border border-neutral-600 px-3 py-1 text-xl" onClick={() => setAdminOpen(false)}>×</button></div><style>{`#via-recovery-admin[data-dyslexic=true] :where(p,span,button,input,label,summary,select,textarea,h1,h2,h3,td,th){font-family:OpenDyslexic,Lexend,Verdana,Arial,sans-serif!important;letter-spacing:.06em;word-spacing:.16em;line-height:1.65}`}</style>{adminOpen && approvedKey === activePublicKey && <RecoveryPaymentAdmin key={activePublicKey} actor={activePublicKey} dutch={termsDutch}><CreatorPaymentNotice preview actor={activePublicKey} dutch={termsDutch} /></RecoveryPaymentAdmin>}<RecoveryPinataPanel key={activePublicKey} publicKey={activePublicKey}/></section>}</main> : <p>Recovery SDK laden...</p>
}
