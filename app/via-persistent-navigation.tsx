"use client"
import {useUI} from "./via-ui"
import Link from "next/link"
import { usePathname } from "next/navigation"
import ViaHomeControls from "./via-home-controls"
import ViaHeaderMicrophone from "./via-header-microphone"
import { readViaLocalSettings, saveViaLocalSettings, VIA_SETTINGS_EVENT } from "./via-local-settings"
import { useViaIdentitySession } from "./use-via-identity-session"
import { useEffect, useState, type ReactNode } from "react"

const community = /^\/(social|notifications|messages|discover|saved|profile|wallet|collection|market|nft|studio|my-via|communities|edit-post|show-your-stuff|settings|owner|payments|payment-info|payment-status|payment-readiness|quest|live|world|radio|music|help|advertising|ideas|storage|events|learn|more|news|read|wereldkalender|wereldspiegel|mijn-agenda|public|via-panels|transparency)(\/|$)/

export default function ViaPersistentNavigation({ children }: { children: ReactNode }) {
  const {ui,locale:uiLocale}=useUI()
  const path = usePathname()
  const home = path === "/"
  const session = useViaIdentitySession()
  const privateCalendar = /^\/mijn-agenda(\/|$)/.test(path)
  const newspaper = /^\/wereldspiegel(?:-proef)?(\/|$)/.test(path)
  const shared = community.test(path) || newspaper
  const [open, setOpen] = useState(false)
  const [hand,setHand]=useState<"left"|"right"|"both">("both")
  const [dockQuery,setDockQuery]=useState("")
  useEffect(()=>{const sync=()=>setHand(readViaLocalSettings().handPreference ?? "both");sync();window.addEventListener(VIA_SETTINGS_EVENT,sync);return ()=>window.removeEventListener(VIA_SETTINGS_EVENT,sync)},[])
  useEffect(()=>setDockQuery(""),[path])
  useEffect(() => { setOpen(false) }, [path])
  useEffect(() => { const close = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close) }, [])
  return <div className={home ? "via-shell-home" : shared ? (newspaper ? "via-shell-newspaper" : "via-shell-community") : "via-shell-public"}>
    {!home && shared && <button type="button" className="via-shell-menu-trigger" aria-expanded={open} aria-controls="via-shared-menu" onClick={() => setOpen(!open)}>☰ {ui("menu")}</button>}
    {!home && shared && open && <button type="button" className="via-shell-backdrop" aria-label={ui("close")} onClick={() => setOpen(false)} />}
    <div id="via-shared-menu" className="via-shell-navigation" hidden={!home && (!shared || !open)} onClick={(e) => { if (!home && (e.target as HTMLElement).closest("a[href]")) setOpen(false) }}>{!home && <button type="button" className="via-shell-close" aria-label={ui("close")} onClick={() => setOpen(false)}>×</button>}{!home && <Link href="/" className="via-shell-home-link">⌂ Homepage</Link>}<ViaHomeControls /></div>
    <div className="via-shell-content">{privateCalendar && !session ? <section style={{padding:24}}><p>Sign in with DeSo on the VIA homepage to open your calendar.</p><a href="/">Homepage</a></section> : privateCalendar ? <div key={session?.publicKey}>{children}</div> : children}</div>
    {!home && shared && <div className="via-shared-thumb-dock" data-hand={hand} aria-label="VIA mobiele bediening"><Link href="/" aria-label="Homepage">VIA</Link><Link href="/social">{ui("short")}</Link><Link href="/collection">Deeds</Link><ViaHeaderMicrophone onTranscript={setDockQuery} onFallback={()=>setDockQuery(v=>v||" ")} /><button type="button" aria-expanded={open} aria-controls="via-shared-menu" onClick={()=>setOpen(v=>!v)}>{ui("menu")}</button><button type="button" aria-label={ui("hand")} onClick={()=>saveViaLocalSettings({handPreference:hand==="both"?"right":hand==="right"?"left":"both"})}>{ui(hand)}</button></div>}
    {!home && shared && dockQuery && <form className="via-shared-thumb-search" action="/discover"><input name="q" aria-label={ui("search")} value={dockQuery} onChange={e=>setDockQuery(e.target.value)}/><button type="submit">{ui("search")}</button><button type="button" onClick={()=>setDockQuery("")}>{ui("close")}</button></form>}

  </div>
}
