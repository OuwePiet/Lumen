"use client"
import { viaModernIdentity } from "../deso-identity-modern"
import RecoveryPinataPanel from "../recovery-pinata-panel"
import { prepareGooglePicker, chooseGoogleFolder, uploadRecoveryZip, renewGoogleToken, chooseRecoveryArchives, readRecoveryArchive, ensureRecoveryFolder, saveRecoveryEntry } from "../recovery-google-drive"
import { useEffect, useRef, useState } from "react"
import { readViaLocalSettings, VIA_SETTINGS_EVENT } from "../via-local-settings"
import { getSingleProfile, getProfiles } from "deso-protocol"
import { readRecoveryCreated } from "../nft-recovery-read"
import { useNftRecoveryAccount } from "../use-nft-recovery-account"

function CreatorPaymentNotice({preview=false}:{preview?:boolean}) { return (<details className="mt-4 rounded-lg border border-neutral-600 p-4"><summary className="cursor-pointer font-semibold">{preview ? "Betaalmenu bekijken" : "Toegang voor creators"}</summary><p className="mt-3">Om het NFTz-erfgoed veilig te stellen, zijn door Arnoud kosten gemaakt voor Pinata en door VIA voor ontwikkeling, herstel en archivering.</p><p className="mt-3 font-semibold">Eenmalige bijdrage: $10 in DESO, rechtstreeks aan @Arnoud.</p><p>Na bevestigde betaling: toegang tot uw eigen bestanden tot en met 12 januari 2027.</p><p className="mt-3">Betalen is nog niet beschikbaar. Wacht tot de toegangscontrole is geactiveerd.</p></details>) }

export default function RecoveryTrial() {
  const frame = useRef<HTMLIFrameElement>(null)
  const { activePublicKey, read } = useNftRecoveryAccount()
  const [ready, setReady] = useState(false)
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
  const [approvedKey, setApprovedKey] = useState<string | null>(null)
  const [allowedTargets, setAllowedTargets] = useState<string[] | null>([])
  useEffect(() => {
    setApprovedKey(null); setDriveAllowed(false); setOwnerAllowed(false); setAdminOpen(false)
    if (!activePublicKey) return
    const controller = new AbortController()
    void (async () => {
      try {
        const jwt = await viaModernIdentity.jwt()
        const response = await fetch("/api/via/recovery-access", {method:"POST",headers:{"authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey},cache:"no-store",signal:controller.signal})
        if (response.ok) {
          const data = await response.json()
          if (!controller.signal.aborted && data.ok && (data.allowedTargets === null || Array.isArray(data.allowedTargets))) {
            setAllowedTargets(data.allowedTargets); setDriveAllowed(data.role === "owner" || data.role === "member"); setOwnerAllowed(data.role === "owner")
            setApprovedKey(activePublicKey)
          }
        }
      } catch { /* fail closed */ }
    })()
    return () => controller.abort()
  }, [activePublicKey])
  useEffect(() => {
    const target = window as Window & { viaRecovery?: unknown }
    if (!activePublicKey || approvedKey !== activePublicKey) { setReady(false); delete target.viaRecovery; return }
    const permitted = (key: string) => allowedTargets === null || allowedTargets.includes(key)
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
        const response = await fetch("/api/via/recovery-head", {method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey},body:JSON.stringify({url,postHash}),signal,cache:"no-store"})
        const data = await response.json()
        const headers = new Headers(); const retry = response.headers.get("retry-after"); if(retry) headers.set("retry-after",retry)
        if(data.bytes!==null && Number.isSafeInteger(data.bytes)) headers.set("content-length",String(data.bytes))
        if(typeof data.mime==="string") headers.set("content-type",data.mime)
        return {ok:response.ok,status:response.status,headers}
      },
      async authorizeDownload(url: string, signal: AbortSignal, postHash?: string) {
        const jwt = await viaModernIdentity.jwt()
        signal.throwIfAborted()
        const response = await fetch("/api/via/recovery-access", {method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey},body:JSON.stringify({url,postHash}),signal,cache:"no-store"})
        if (!response.ok) throw new Error("RECOVERY_ACCESS_DENIED")
      },
      async media(url: string, signal: AbortSignal, postHash?: string) {
        const jwt = await viaModernIdentity.jwt()
        signal.throwIfAborted()
        return fetch("/api/via/recovery-media",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey},body:JSON.stringify({url,postHash}),signal,cache:"no-store"})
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
  }, [activePublicKey, approvedKey, allowedTargets, read, driveAllowed])
  useEffect(() => {
    const openVoice = () => {
      const bar = frame.current?.contentDocument?.getElementById("viaVoiceBar")
      const details = bar?.closest("details")
      if (details) { details.hidden = false; details.open = !details.open; if (details.open) details.scrollIntoView({block:"nearest"}) }
      if (details?.open) bar?.querySelector<HTMLButtonElement>("#viaListen")?.focus()
    }
    const applyAccess = () => {
      const doc = frame.current?.contentDocument
      if (!doc) return
      const sizes = ["small", "normal", "large", "extra"]
      const size = localStorage.getItem("via:fontSize") || "normal"
      doc.documentElement.dataset.recoveryFont = sizes.includes(size) ? size : "normal"
      doc.documentElement.dataset.dyslexic = String(localStorage.getItem("viaDyslexic") === "true")
    }
    const changeFont = () => {
      const sizes = ["small", "normal", "large", "extra"]
      localStorage.setItem("via:fontSize", sizes[(sizes.indexOf(localStorage.getItem("via:fontSize") || "normal") + 1) % sizes.length])
      applyAccess()
    }
    const changeDyslexic = () => { localStorage.setItem("viaDyslexic", String(localStorage.getItem("viaDyslexic") !== "true")); applyAccess() }
    const readAloud = () => frame.current?.contentDocument?.getElementById("viaReadAloud")?.click()
    window.addEventListener("via:recovery:font", changeFont)
    window.addEventListener("via:recovery:dyslexic", changeDyslexic)
    window.addEventListener("via:recovery:read", readAloud)
    window.addEventListener("via:recovery:access-sync", applyAccess)
    const openGuide = () => frame.current?.contentDocument?.getElementById("viaUiOpenGuide")?.click()
    window.addEventListener("via:recovery:guide", openGuide)
    window.addEventListener("via:recovery:voice", openVoice)
    return () => { window.removeEventListener("via:recovery:font", changeFont); window.removeEventListener("via:recovery:dyslexic", changeDyslexic); window.removeEventListener("via:recovery:read", readAloud); window.removeEventListener("via:recovery:access-sync", applyAccess); window.removeEventListener("via:recovery:voice", openVoice); window.removeEventListener("via:recovery:guide", openGuide) }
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
  if (approvedKey !== activePublicKey) return <main className="mx-auto max-w-[950px] p-6"><p>VIA Recovery: toegang nog niet bevestigd.</p><CreatorPaymentNotice /></main>
  return ready ? <main className="mx-auto w-full max-w-none min-w-0"><iframe key={activePublicKey} ref={frame}
    onLoad={() => { syncRecoveryLanguage(); window.dispatchEvent(new Event("via:recovery:access-sync")) }} src="/revolver-sdk-proef.html?v=55" title="VIA Recovery proef"
    style={{width:0,minWidth:"100%",maxWidth:"100%",height:"calc(100dvh - 100px)",border:0,display:adminOpen && ownerAllowed ? "none" : "block"}} />{ownerAllowed && <section id="via-recovery-admin" hidden={!adminOpen} className="mx-auto my-2 max-w-[950px] p-3"><CreatorPaymentNotice preview /><RecoveryPinataPanel key={activePublicKey} publicKey={activePublicKey}/></section>}</main> : <p>Recovery SDK laden...</p>
}
