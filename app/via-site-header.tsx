"use client"

import Link from "next/link"
import { createPortal } from "react-dom"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Bell, House, Images, UserRound, Menu, MessageCircle, Radio, UsersRound, Wallet, X } from "lucide-react"
import {
  type ViaIdentitySession,
} from "./deso-identity-session"
import ViaIdentityStatusMarks from "./via-identity-status"
import ViaHelpButton from "./via-help-button"
import ViaHeaderMicrophone from "./via-header-microphone"
import {useUI,interfaceCode,selectInterface,languageNames,interfaceCodes} from "./via-ui"
import ViaHeaderBalance from "./via-header-balance"
import { viaModernIdentity } from "./deso-identity-modern"
import {
  readViaLocalSettings,
  saveViaLocalSettings,
  resetViaWorldLocale,
  VIA_LANGUAGES,
  VIA_SETTINGS_EVENT,
  type ViaLanguage,
} from "./via-local-settings"

type PublicProfile = { publicKey?: string; username?: string; profilePic?: string | null; isVerified?: boolean; isInactive?: boolean; viaRecognized?: boolean }
type ProfileResponse = { ok?: boolean; profile?: PublicProfile }
type SearchProfile = { publicKey: string; username: string; profilePic?: string | null; isVerified?: boolean }
type SearchResponse = { ok?: boolean; profiles?: SearchProfile[] }

const nav = [
  ["home", "/"],
  ["feed", "/social"],
  ["notifications", "/notifications"],
  ["saved", "/saved"],
  ["discover", "/discover"],
  ["nfts", "/collection"],
  ["live", "/live"],
  ["games", "/quest"],
  ["communities", "/communities"],
  ["world", "/world"],
  ["myVia", "/my-via"],
] as const

type HeaderCopy = {
  home: string; feed: string; discover: string; nfts: string; live: string; games: string; communities: string; world: string; myVia: string;
  search: string; publicEntrance: string; login: string; wallet: string; notifications: string; connected: string;
  profile: string; saved: string; drafts: string; settings: string; switchAccount: string; desoAccount: string; addAccount: string; logout: string;
}

const headerCopy: Record<ViaLanguage | "Hindi", HeaderCopy> = {
  Dutch: {
    home: "Homepage", feed: "Postkantoor", discover: "Ontdekken", nfts: "VIA-deeds · NFT", live: "Live", games: "Spellen", communities: "Community's", world: "Wereld", myVia: "Mijn VIA",
    search: "Zoek leden", publicEntrance: "Publieke ingang", login: "DeSo Login", wallet: "Mijn Wallet", notifications: "Meldingen", connected: "DeSo verbonden",
    profile: "Mijn profiel", saved: "Bookmarks", drafts: "Concepten", settings: "Instellingen", switchAccount: "Wissel account", desoAccount: "DeSo-account", addAccount: "DeSo-account toevoegen", logout: "Uitloggen uit VIA",
  },
  English: {
    home: "Homepage", feed: "Post Office", discover: "Discover", nfts: "VIA-deeds · NFT", live: "Live", games: "Games", communities: "Communities", world: "World", myVia: "My VIA",
    search: "Search members", publicEntrance: "Public Entrance", login: "DeSo Login", wallet: "My Wallet", notifications: "Notifications", connected: "DeSo connected",
    profile: "My Profile", saved: "Bookmarks", drafts: "Drafts", settings: "Settings", switchAccount: "Switch account", desoAccount: "DeSo account", addAccount: "Add DeSo account", logout: "Logout from VIA",
  },
  French: {
    home: "Accueil", feed: "Bureau de poste", discover: "Découvrir", nfts: "VIA-deeds · NFT", live: "Live", games: "Jeux", communities: "Communautés", world: "Monde", myVia: "Mon VIA",
    search: "Rechercher des membres", publicEntrance: "Entrée publique", login: "Connexion DeSo", wallet: "Mon Wallet", notifications: "Notifications", connected: "DeSo connecté",
    profile: "Mon profil", saved: "Favoris", drafts: "Brouillons", settings: "Paramètres", switchAccount: "Changer de compte", desoAccount: "Compte DeSo", addAccount: "Ajouter un compte DeSo", logout: "Se déconnecter de VIA",
  },
  Spanish: {
    home: "Inicio", feed: "Oficina de correos", discover: "Descubrir", nfts: "VIA-deeds · NFT", live: "Live", games: "Juegos", communities: "Comunidades", world: "Mundo", myVia: "Mi VIA",
    search: "Buscar miembros", publicEntrance: "Entrada pública", login: "Acceso DeSo", wallet: "Mi Wallet", notifications: "Notificaciones", connected: "DeSo conectado",
    profile: "Mi perfil", saved: "Guardados", drafts: "Borradores", settings: "Ajustes", switchAccount: "Cambiar cuenta", desoAccount: "Cuenta DeSo", addAccount: "Añadir cuenta DeSo", logout: "Cerrar sesión en VIA",
  },
  Chinese: {
    home: "首页", feed: "邮局", discover: "发现", nfts: "VIA-deeds · NFT", live: "直播", games: "游戏", communities: "社区", world: "世界", myVia: "我的 VIA",
    search: "搜索成员", publicEntrance: "公开入口", login: "DeSo 登录", wallet: "我的钱包", notifications: "通知", connected: "DeSo 已连接",
    profile: "我的资料", saved: "书签", drafts: "草稿", settings: "设置", switchAccount: "切换账户", desoAccount: "DeSo 账户", addAccount: "添加 DeSo 账户", logout: "退出 VIA",
  },
  Hindi: {
    home: "होम", feed: "डाकघर", discover: "खोजें", nfts: "VIA-deeds · NFT", live: "लाइव", games: "गेम्स", communities: "समुदाय", world: "दुनिया", myVia: "मेरा VIA",
    search: "सदस्य खोजें", publicEntrance: "सार्वजनिक प्रवेश", login: "DeSo लॉगिन", wallet: "मेरा वॉलेट", notifications: "सूचनाएँ", connected: "DeSo जुड़ा है",
    profile: "मेरी प्रोफ़ाइल", saved: "बुकमार्क", drafts: "ड्राफ्ट", settings: "सेटिंग्स", switchAccount: "खाता बदलें", desoAccount: "DeSo खाता", addAccount: "DeSo खाता जोड़ें", logout: "VIA से लॉग आउट",
  },
}

const languageCodes: Record<ViaLanguage | "Hindi", string> = {
  Dutch: "NL", English: "EN", French: "FR", Spanish: "ES", Chinese: "中文", Hindi: "हिं",
}
const languageFlags: Record<ViaLanguage | "Hindi", string> = {
  Dutch: "NL", English: "GB", French: "FR", Spanish: "ES", Chinese: "CN", Hindi: "IN",
}

function LanguageFlag({ language }: { language: ViaLanguage | "Hindi" }) {
  const code = languageFlags[language].toLowerCase()
  return <img src={`https://flagcdn.com/24x18/${code}.png`} width={24} height={18} alt="" aria-hidden="true" referrerPolicy="no-referrer" style={{ display: "block", width: "24px", height: "18px", objectFit: "cover", borderRadius: "2px" }} />
}

const pill = {
  minHeight: "38px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "7px",
  border: "1px solid rgba(143,212,169,.22)",
  borderRadius: "999px",
  padding: "7px 14px",
  color: "#cfd9d3",
  background: "rgba(5,11,8,.76)",
  textDecoration: "none",
  fontSize: "12px",
  fontWeight: 600,
  whiteSpace: "nowrap" as const,
}

const styles = {
  header: { position: "relative" as const, top: 0, zIndex: 80, background: "rgba(2,7,4,.95)", backdropFilter: "blur(18px)", borderBottom: "1px solid rgba(143,212,169,.13)" },
  shell: { width: "min(1480px, calc(100% - 32px))", margin: "0 auto", display: "grid", gridTemplateColumns: "260px minmax(0,1fr)", gridTemplateRows: "72px 58px", columnGap: "18px", alignItems: "stretch" },
  brand: { gridColumn: "1", gridRow: "1 / span 2", display: "flex", alignItems: "center", justifyContent: "center", color: "inherit", textDecoration: "none", overflow: "hidden" },
  logo: { width: "250px", height: "130px", objectFit: "contain" as const, display: "block" },
  topRow: { gridColumn: "2", gridRow: "1", minWidth: 0, display: "flex", alignItems: "center" },
  toolsRow: { gridColumn: "2", gridRow: "2", minWidth: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: "9px", overflow: "visible", padding: "9px 0", borderTop: "1px solid rgba(143,212,169,.08)" },
  nav: { flex: "1 1 auto", minWidth: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: "2px", overflowX: "auto" as const, scrollbarWidth: "none" as const },
  link: { position: "relative" as const, flex: "0 0 auto", padding: "25px 10px 22px", color: "#aeb9b2", textDecoration: "none", fontSize: "12px", fontWeight: 650, whiteSpace: "nowrap" as const },
  activeLink: { color: "#eef5f0" },
  activeLine: { position: "absolute" as const, left: "10px", right: "10px", bottom: "14px", height: "1px", background: "#8fd4a9" },
  search: { ...pill, minWidth: "205px", justifyContent: "flex-start" },
  language: { ...pill, appearance: "none" as const, cursor: "pointer", paddingRight: "14px", outline: "none" },
  login: { ...pill, cursor: "pointer" },
  accountWrap: { position: "relative" as const, zIndex: 120, flex: "0 0 auto", display: "grid", justifyItems: "end" as const, gap: "2px" },
  accountButton: { ...pill, cursor: "pointer", padding: "5px 12px 5px 6px", color: "#e3ebe6" },
  avatar: { width: "28px", height: "28px", borderRadius: "50%", objectFit: "cover" as const },
  avatarFallback: { width: "28px", height: "28px", borderRadius: "50%", display: "grid", placeItems: "center", background: "#183326", color: "#9adbb2", fontSize: "11px", fontWeight: 900 },
  menu: { position: "absolute" as const, right: 0, top: "48px", zIndex: 200, width: "270px", maxHeight: "min(70vh, 520px)", overflowY: "auto" as const, padding: "8px", border: "1px solid rgba(143,212,169,.18)", borderRadius: "14px", background: "rgba(5,10,7,.99)", boxShadow: "0 18px 44px rgba(0,0,0,.38)" },
  menuLabel: { padding: "7px 9px 9px", color: "#78867e", fontSize: "10px", letterSpacing: ".08em", textTransform: "uppercase" as const },
  menuLink: { display: "block", minHeight: "38px", padding: "9px 10px", borderRadius: "9px", color: "#d3ddd7", textDecoration: "none", fontSize: "12px", lineHeight: "20px" },
  menuButton: { width: "100%", minHeight: "38px", padding: "9px 10px", border: 0, borderRadius: "9px", color: "#b7c3bc", background: "transparent", cursor: "pointer", textAlign: "left" as const, fontSize: "12px" },
  accountChoice: { width: "100%", minHeight: "44px", padding: "7px 9px", border: 0, borderRadius: "9px", color: "#d3ddd7", background: "transparent", cursor: "pointer", textAlign: "left" as const, display: "flex", alignItems: "center", gap: "9px" },
  accountChoiceText: { minWidth: 0, display: "grid", gap: "1px" },
  accountChoiceName: { fontSize: "12px", fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const },
  accountChoiceKey: { color: "#78867e", fontSize: "9px", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const },
  divider: { height: "1px", margin: "6px 4px", background: "rgba(143,212,169,.10)" },
}

function safeProfileImage(value?: string | null) {
  if (!value) return undefined
  try {
    const parsed = new URL(value)
    return parsed.protocol === "https:" ? parsed.toString() : undefined
  } catch { return undefined }
}

function shortPublicKey(publicKey: string) {
  return `${publicKey.slice(0, 9)}…${publicKey.slice(-6)}`
}

export default function ViaSiteHeader() {
  const {ui,locale:uiLocale}=useUI()
  const pathname = usePathname()
  const router = useRouter()
  const accountWrapRef = useRef<HTMLDivElement | null>(null)
  const searchWrapRef = useRef<HTMLDivElement | null>(null)
  const [session, setSession] = useState<ViaIdentitySession | null>(null)
  const [knownAccounts, setKnownAccounts] = useState<ViaIdentitySession[]>([])
  const [loadedProfile, setProfile] = useState<PublicProfile | null>(null)
  const profile = loadedProfile?.publicKey === session?.publicKey ? loadedProfile : null
  const [profiles, setProfiles] = useState<Record<string, PublicProfile>>({})
  const [identityError, setIdentityError] = useState("")
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [drawerMounted, setDrawerMounted] = useState(false)
  useEffect(() => { setDrawerMounted(true) }, [])
  const [language, setLanguage] = useState<ViaLanguage>("Dutch")
  const [languageOpen, setLanguageOpen] = useState(false)
  const [recoveryAdminOpen,setRecoveryAdminOpen] = useState(false)
  useEffect(() => { const sync = (e:Event) => setRecoveryAdminOpen((e as CustomEvent<boolean>).detail === true); window.addEventListener("via:recovery:admin-state",sync); return () => window.removeEventListener("via:recovery:admin-state",sync) }, [])
  const [notificationStatusOpen, setNotificationStatusOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchProfile[]>([])
  const [searchFailed, setSearchFailed] = useState(false)
  const isHomepage = pathname === "/"

  function refreshKnownAccounts() {
    void viaModernIdentity.alternateUsers().then((users) => setKnownAccounts(users.map((user) => ({ ...user }))))
  }

  useEffect(() => {
    const syncSettings = () => {
      const next = readViaLocalSettings().interfaceLanguage
      document.documentElement.lang = interfaceCode()
      setLanguage(next)
    }
    syncSettings()
    const refresh = () => window.dispatchEvent(new Event(VIA_SETTINGS_EVENT))
    const storage = (e:StorageEvent) => {if (!e.key || ["via:settings:v1","via:language:locale","via:reading:v1"].includes(e.key)) refresh()}
    window.addEventListener("storage",storage)
    window.addEventListener("pageshow",refresh)
    const unsubscribeIdentity = viaModernIdentity.subscribe((user) => {
      setSession(user ? { ...user } : null)
      refreshKnownAccounts()
    })
    window.addEventListener(VIA_SETTINGS_EVENT, syncSettings)
    window.addEventListener("languagechange", refresh)
    return () => {
      unsubscribeIdentity()
      window.removeEventListener(VIA_SETTINGS_EVENT, syncSettings)
      window.removeEventListener("languagechange", refresh)
      window.removeEventListener("storage",storage)
      window.removeEventListener("pageshow",refresh)
    }
  }, [])

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!accountWrapRef.current?.contains(event.target as Node)) setMenuOpen(false)
      if (!searchWrapRef.current?.contains(event.target as Node)) setSearchOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) { if (event.key === "Escape") { setMenuOpen(false); setSearchOpen(false); setMobileDrawerOpen(false) } }
    document.addEventListener("mousedown", closeOnOutsideClick)
    document.addEventListener("keydown", closeOnEscape)
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick)
      document.removeEventListener("keydown", closeOnEscape)
    }
  }, [])

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); setNotificationStatusOpen(false); setMobileDrawerOpen(false) }, [pathname])

  useEffect(() => {
    const prefix = searchQuery.trim().replace(/^@/, "")
    setSearchFailed(false); setSearchResults([])
    if (!searchOpen || !prefix) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void fetch(`/api/via/profile-search?prefix=${encodeURIComponent(prefix)}`, { signal: controller.signal, headers: { Accept: "application/json" } })
        .then(async (response) => { if (!response.ok) throw new Error("DeSo search unavailable"); return await response.json() as SearchResponse })
        .then((data) => { if (!data?.ok || !Array.isArray(data.profiles)) throw new Error("Invalid search response"); if (!controller.signal.aborted) setSearchResults(data.profiles) })
        .catch(() => { if (!controller.signal.aborted) { setSearchResults([]); setSearchFailed(true) } })
    }, 180)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [searchOpen, searchQuery])

  useEffect(() => {
    if (isHomepage) { setProfile(null); return }
    if (!session?.publicKey) { setProfile(null); return }
    const publicKey = session.publicKey
    const cacheKey = "via:public-profile:" + publicKey
    try {
      const saved = JSON.parse(window.localStorage.getItem(cacheKey) ?? "null") as PublicProfile | null
      if (saved?.publicKey === publicKey && typeof saved.username === "string") setProfile({ publicKey, username: saved.username, profilePic: saved.profilePic })
      else setProfile(null)
    } catch { setProfile(null) }
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch("/api/via/profile?identity=" + encodeURIComponent(publicKey) + "&compact=1", { cache: "no-store", signal: controller.signal, headers: { Accept: "application/json" } })
        const data = response.ok ? await response.json() as ProfileResponse : null
        if (controller.signal.aborted || !data?.ok || !data.profile || data.profile.publicKey !== publicKey) return
        const next = data.profile
        setProfile(next)
        try { window.localStorage.setItem(cacheKey, JSON.stringify({ publicKey, username: next.username, profilePic: next.profilePic })) } catch {}
      } catch { /* Retain only the last public name and avatar, never a cached verification mark. */ }
    }
    void load()
    window.addEventListener("focus", load)
    return () => { controller.abort(); window.removeEventListener("focus", load) }

  }, [isHomepage, session?.publicKey])

  useEffect(() => {
    if (isHomepage) { setProfiles({}); return }
    if (!knownAccounts.length) { setProfiles({}); return }
    const controller = new AbortController()
    void Promise.all(knownAccounts.map(async (account) => {
      try {
        const response = await fetch(`/api/via/profile?identity=${encodeURIComponent(account.publicKey)}&compact=1`, { cache: "no-store", signal: controller.signal, headers: { Accept: "application/json" } })
        const data = response.ok ? (await response.json()) as ProfileResponse : null
        return [account.publicKey, data?.ok && data.profile?.publicKey === account.publicKey ? data.profile : {}] as const
      } catch {
        return [account.publicKey, {}] as const
      }
    })).then((entries) => {
      if (!controller.signal.aborted) setProfiles(Object.fromEntries(entries))
    })
    return () => controller.abort()
  }, [isHomepage, knownAccounts])


  async function chooseAccount(publicKey: string) {
    await viaModernIdentity.setActiveUser(publicKey)
    const nextUser = await viaModernIdentity.currentUser()
    setSession(nextUser ? { ...nextUser } : null)
    setProfile(profiles[publicKey] ?? null)
    setMenuOpen(false)
  }

  async function loginWithDeSo() {
    if (pathname !== "/") { router.push("/"); return }
    setIdentityError("")
    try {
      const user = await viaModernIdentity.login()
      setSession({ ...user })
      setMenuOpen(false)
      router.refresh()
    } catch { setIdentityError("DeSo Identity kon niet worden geopend. Probeer opnieuw via de homepage.") }
  }

  function enterPublicMode() {
    setMenuOpen(false)
    router.push("/public")
  }

  async function logout() {
    await viaModernIdentity.logout()
    setSession(null)
    setProfile(null)
    setMenuOpen(false)
    router.push("/")
    router.refresh()
  }

  const t = {...headerCopy[language],home:ui("home"),notifications:ui("alerts"),feed:ui("post"),profile:ui("profile"),saved:ui("saved"),settings:ui("settings"),games:ui("play"),discover:ui("discover"),...(interfaceCodes.indexOf(uiLocale)>5?{login:ui("signin")+" DeSo",search:ui("search"),publicEntrance:ui("public"),world:ui("global"),wallet:"MyWallet",communities:ui("hub")}: {})}
  const avatar = safeProfileImage(profile?.profilePic)
  const accountLabel = profile?.username ? `@${profile.username}` : t.connected
  const otherAccounts = knownAccounts.filter((account) => account.publicKey !== session?.publicKey)

  if (pathname === "/wereldkalender") {
    const calendarLinks = [
      [t.home, "/"], ["Handboek VIA", "/help"], ["VIA Play", "/music"], ["WereldSpiegel", "/wereldspiegel"], ["Mijn Agenda", "/mijn-agenda"], ["Klassieke kalender", "/wereldkalender/klassiek"],
    ] as const
    return (
      <header className="via-site-header via-calendar-header" style={{ ...styles.header, padding: "7px 10px",background:"linear-gradient(90deg,rgba(8,22,15,.97),rgba(19,42,29,.97) 50%,rgba(31,35,19,.97))",borderBottom:"1px solid rgba(181,157,91,.30)",boxShadow:"0 6px 22px rgba(0,0,0,.22)" }}>
        <nav aria-label="Wereldkalender navigatie" style={{ display: "flex", justifyContent: "center", alignItems: "center", flexWrap: "wrap", gap: 5 }}>
          {calendarLinks.map(([label, href]) => <Link key={href} href={href} style={{ ...pill, minHeight: 30,padding:"5px 10px",fontSize:12,fontWeight:600,letterSpacing:".01em",border:"1px solid rgba(153,188,143,.30)",background:"linear-gradient(155deg,rgba(57,101,70,.24),rgba(154,124,57,.09))",boxShadow:"inset 0 1px rgba(255,255,255,.08),0 2px 7px rgba(0,0,0,.13)" }}>{label}</Link>)}
          <div style={{ position: "relative" }}>
            <button type="button" style={{...styles.language,minHeight:30,padding:"4px 8px",border:"1px solid rgba(181,157,91,.4)",background:"linear-gradient(145deg,rgba(55,104,70,.3),rgba(151,119,54,.16))"}} aria-label="VIA taal en kalender vertalen" aria-expanded={languageOpen} onClick={() => setLanguageOpen(open => !open)}>
              <LanguageFlag language={interfaceCodes.indexOf(uiLocale)>5?"Hindi":language} /><span>{uiLocale.toUpperCase()}</span>
            </button>
            {languageOpen ? <div role="menu" aria-label={ui("interface")} style={{ ...styles.menu, top: "42px", width: 170, maxHeight:"48dvh",overflowY:"auto",zIndex: 220 }}>
              <button type="button" role="menuitem" onClick={() => { resetViaWorldLocale(); setLanguageOpen(false) }}>Auto</button>
              {interfaceCodes.map((code,i) => <button key={code} type="button" lang={code} role="menuitemradio" aria-checked={code===uiLocale} data-via-language={code} onClick={()=>{selectInterface(code);setLanguageOpen(false)}} className={code===uiLocale?"is-active":""}><LanguageFlag language={VIA_LANGUAGES[i]??"Hindi"}/><span>{languageNames[i]}</span></button>)}
            </div> : null}
          </div>
        </nav>
      </header>
    )
  }

  return (
    <header style={styles.header} className="via-site-header">
      <button type="button" className="via-mobile-drawer-trigger" aria-label="Open VIA menu" aria-expanded={mobileDrawerOpen} onClick={() => setMobileDrawerOpen(true)}><Menu size={22} /></button>
      {mobileDrawerOpen && drawerMounted ? createPortal(<div className="via-mobile-drawer-overlay" onClick={() => setMobileDrawerOpen(false)}><nav className="via-mobile-drawer" aria-label="VIA mobiel menu" onClick={(event) => event.stopPropagation()}><div className="via-mobile-drawer-heading"><strong>VIA</strong><button type="button" aria-label="Sluit VIA menu" onClick={() => setMobileDrawerOpen(false)}><X size={22} /></button></div>{nav.map(([key, href]) => <Link key={href} href={href} onClick={() => setMobileDrawerOpen(false)}>{t[key]}</Link>)}<Link href="/messages" onClick={() => setMobileDrawerOpen(false)}>Berichten</Link><Link href="/profile" onClick={() => setMobileDrawerOpen(false)}>{t.profile}</Link><Link href="/wallet" onClick={() => setMobileDrawerOpen(false)}>{t.wallet}</Link><Link href="/help" onClick={() => setMobileDrawerOpen(false)}>VIA Handboek</Link><Link href="/wereldkalender" onClick={() => setMobileDrawerOpen(false)}>Wereldkalender</Link><Link href="/music" onClick={() => setMobileDrawerOpen(false)}>VIA Play</Link><Link href="/radio" onClick={() => setMobileDrawerOpen(false)}>World Radio</Link><Link href="/wereldspiegel" onClick={() => setMobileDrawerOpen(false)}>WereldSpiegel</Link><Link href="/mijn-agenda" onClick={() => setMobileDrawerOpen(false)}>{({Dutch:"Mijn Agenda",English:"My Calendar",French:"Mon agenda",Spanish:"Mi agenda",Chinese:"我的日程",Hindi:"मेरी डायरी"} as const)[language] ?? "My Calendar"}</Link><Link href="/settings" onClick={() => setMobileDrawerOpen(false)}>{t.settings}</Link><span className="via-mobile-drawer-pending" aria-label="VIA-auto is nog niet beschikbaar">VIA-Auto &amp; Navigatie <small>In voorbereiding</small></span></nav></div>, document.body) : null}
      {pathname !== "/" && !/^\/(?:nft-recovery|storage)(?:[-/]|$)/.test(pathname) ? <ViaPhoneNavigation pathname={pathname} language={language} /> : null}
      <div style={styles.shell} className="via-site-header-shell">
        <Link href="/" style={styles.brand} className="via-site-header-brand" aria-label="VIA home">
          <img src="/via-logo-original.jpg?v=1" alt="VIA" style={styles.logo} className="via-site-header-logo" />
        </Link>

        <div style={styles.topRow} className="via-site-header-top">
          {pathname === "/nft-recovery-proef" && <div className="via-recovery-heading" style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",minWidth:0}}>{[["font","Aa"],["dyslexic","Dyslexie"]].map(([event,label]) => <button key={event} type="button" style={pill} onClick={() => window.dispatchEvent(new Event("via:recovery:"+event))}>{label}</button>)}<button type="button" style={pill} onClick={() => window.dispatchEvent(new Event("via:recovery:guide"))}>{language === "Dutch" ? "Handleiding" : "Guide"}</button>{session?.publicKey === "BC1YLiYZREAeJgL4337px5oGWDr1c5KKRNdd4mU5b4DKTG6MdMzqt3Q" && <button type="button" style={pill} onClick={() => window.dispatchEvent(new Event("via:recovery:admin"))}>{recoveryAdminOpen ? "Recovery" : (language === "Dutch" ? "Beheer" : "Admin")}</button>}</div>}
          <nav style={styles.nav} className={`via-site-header-nav ${pathname === "/notifications" || pathname === "/radio" || pathname === "/messages" || pathname === "/profile" ? "via-site-header-nav-compact-mobile" : ""}`} aria-label="VIA main navigation">
            {nav.map(([key, href]) => {
              const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
              return <Link key={href} href={href} className="via-site-header-link" style={{ ...styles.link, ...(active ? styles.activeLink : {}) }}>{t[key]}{active ? <span style={styles.activeLine} aria-hidden="true" /> : null}</Link>
            })}
          </nav>
        </div>

        <div style={styles.toolsRow} className={`via-site-header-tools ${pathname === "/notifications" || pathname === "/radio" || pathname === "/messages" || pathname === "/profile" ? "via-site-header-tools-notifications" : ""} ${pathname === "/messages" ? "via-site-header-tools-messages" : ""} ${pathname === "/radio" ? "via-site-header-tools-radio" : ""}`} aria-label="VIA utility controls">
          <div className="via-notifications-top-control" ref={searchWrapRef} style={{ position: "relative" }}><button type="button" style={{ ...styles.search, cursor: "pointer" }} className={`via-site-header-search ${pathname === "/notifications" || pathname === "/radio" || pathname === "/messages" || pathname === "/profile" ? "via-site-header-search-notifications" : ""}`} aria-label={t.search} title={t.search} aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}><span className="via-notifications-members-icon" aria-hidden="true"><UsersRound className="h-4 w-4" /></span><span className="via-site-header-search-label">&nbsp;&nbsp; {t.search}</span></button>{searchOpen ? <div style={{ ...styles.menu, left: 0, right: "auto", top: "44px", width: "300px" }} role="search"><input autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder={t.search} aria-label={t.search} autoComplete="off" style={{ width: "100%", minHeight: "38px", padding: "8px 10px", borderRadius: "9px", border: "1px solid rgba(143,212,169,.18)", background: "rgba(2,7,4,.96)", color: "#e3ebe6", outline: "none" }} />{searchFailed ? <p role="status">{language === "Dutch" ? "DeSo zoeken tijdelijk niet beschikbaar." : "DeSo search temporarily unavailable."}</p> : null}{searchResults.map((item) => { const resultAvatar = safeProfileImage(item.profilePic); return <Link key={item.publicKey} href={`/profile/${encodeURIComponent(item.publicKey)}`} onClick={() => setSearchOpen(false)} style={{ ...styles.accountChoice, textDecoration: "none" }}>{resultAvatar ? <img src={resultAvatar} alt="" style={styles.avatar} referrerPolicy="no-referrer" /> : <span style={styles.avatarFallback} aria-hidden="true">{item.username.slice(0, 1).toUpperCase()}</span>}<span style={styles.accountChoiceText}><span style={styles.accountChoiceName}>@{item.username}{item.isVerified ? " ✓" : ""}</span><span style={styles.accountChoiceKey}>{shortPublicKey(item.publicKey)}</span></span></Link> })}</div> : null}{pathname === "/notifications" || pathname === "/radio" || pathname === "/messages" || pathname === "/profile" ? <span className="via-notifications-top-label">Members</span> : null}</div>
          {pathname === "/nft-recovery-proef" ? <button type="button" aria-label="Gebruikersnaam dicteren" title="Gebruikersnaam dicteren" style={pill} onClick={() => window.dispatchEvent(new Event("via:recovery:voice"))}>🎙</button> : !isHomepage ? <ViaHeaderMicrophone onTranscript={text => { setSearchQuery(text); setSearchOpen(true) }} onFallback={() => setSearchOpen(true)} /> : null}
          {/^\/(social|notifications|messages|discover|saved|profile|wallet|collection|nft|studio|my-via|communities|live|market|settings|drafts|wereldkalender|mijn-agenda)(\/|$)/.test(pathname) ? <ViaHeaderBalance publicKey={session?.publicKey} /> : null}
          <div className="via-site-header-language-wrap">
            <button type="button" onClick={() => setLanguageOpen((open) => !open)} style={styles.language} className={`via-site-header-language ${pathname === "/notifications" || pathname === "/radio" || pathname === "/messages" || pathname === "/profile" ? "via-site-header-language-notifications" : ""}`} aria-label={ui("interface")} aria-expanded={languageOpen}>
              <span className="via-site-header-language-flag" aria-hidden="true"><LanguageFlag language={interfaceCodes.indexOf(uiLocale)>5?"Hindi":language} /></span><span className="via-site-header-language-code">{uiLocale.toUpperCase()}</span>
            </button>
            {languageOpen ? <div className="via-site-header-language-menu" role="menu" aria-label={ui("interface")}>
              <button type="button" role="menuitem" onClick={() => { resetViaWorldLocale(); setLanguageOpen(false) }}>Auto</button>
              {interfaceCodes.map((code,i) => <button key={code} type="button" lang={code} role="menuitemradio" aria-checked={code===uiLocale} data-via-language={code} onClick={()=>{selectInterface(code);setLanguageOpen(false)}} className={code===uiLocale?"is-active":""}><LanguageFlag language={VIA_LANGUAGES[i]??"Hindi"}/><span>{languageNames[i]}</span></button>)}
            </div> : null}
          </div>

          {pathname === "/messages" ? <Link href="/radio" className="via-notifications-radio-top" aria-label="World Radio" title="World Radio"><Radio className="h-4 w-4" aria-hidden="true" /><span className="via-radio-top-label">Radio</span></Link> : null}
          {!session && !isHomepage && pathname !== "/messages" ? <button className="via-site-header-public-entry" type="button" onClick={enterPublicMode} style={{ ...pill, cursor: "pointer" }}>{t.publicEntrance}</button> : null}
          {!session && !isHomepage && pathname !== "/messages" ? <button type="button" onClick={() => void loginWithDeSo()} style={styles.login}>{t.login}</button> : null}
          {pathname !== "/messages" && pathname !== "/radio" && pathname !== "/profile" ? <Link href="/wallet" style={pill} className={`via-site-header-utility ${pathname === "/notifications" ? "via-site-header-wallet-notifications" : ""}`} aria-label={t.wallet}><Wallet size={16} aria-hidden="true" className="via-header-utility-icon" /><span className="via-header-utility-label">{t.wallet}</span></Link> : null}

          {identityError ? <span role="status">{identityError}</span> : null}
          {session && !isHomepage ? (
            <>
              {pathname === "/notifications" || pathname === "/radio" || pathname === "/messages" || pathname === "/profile" ? <span className="via-notifications-future-mark">VIA Future</span> : null}
              <div ref={accountWrapRef} style={styles.accountWrap} className="via-site-header-account-wrap">
              <button type="button" style={styles.accountButton} className="via-site-header-account-button" onClick={() => { refreshKnownAccounts(); setMenuOpen((open) => !open) }} aria-label="Open VIA account menu" aria-expanded={menuOpen} aria-haspopup="menu">
                {avatar ? <img src={avatar} alt="" style={styles.avatar} referrerPolicy="no-referrer" /> : <span style={styles.avatarFallback} aria-hidden="true">{profile?.username?.slice(0, 1).toUpperCase() ?? "V"}</span>}
                <span className="via-site-header-account-label">{accountLabel}</span>
                <span className="via-site-header-account-label"><ViaIdentityStatusMarks verified={Boolean(profile?.isVerified)} inactive={Boolean(profile?.isInactive)} compact language={language} /></span>
                <span className="via-site-header-account-caret" aria-hidden="true">▾</span>
              </button>
              {menuOpen ? (
                <div style={styles.menu} className="via-site-header-account-menu" role="menu" aria-label="VIA account menu">
                  <div style={styles.menuLabel}>{profile?.username ? `@${profile.username}` : shortPublicKey(session.publicKey)}</div>
                  <Link href="/my-via" style={styles.menuLink} role="menuitem">{t.myVia}</Link>
                  <Link href="/profile" style={styles.menuLink} role="menuitem">{t.profile}</Link>
                  <Link href="/wallet" style={styles.menuLink} role="menuitem">{t.wallet}</Link>
                  <Link href="/saved" style={styles.menuLink} role="menuitem">{t.saved}</Link>
                  <Link href="/studio#drafts" style={styles.menuLink} role="menuitem">{t.drafts}</Link>
                  <Link href="/settings" style={styles.menuLink} role="menuitem">{t.settings}</Link>
                  {otherAccounts.length ? <>
                    <div style={styles.divider} />
                    <div style={styles.menuLabel}>{t.switchAccount}</div>
                    {otherAccounts.map((account) => {
                      const accountProfile = profiles[account.publicKey]
                      const accountAvatar = safeProfileImage(accountProfile?.profilePic)
                      const accountName = accountProfile?.username ? `@${accountProfile.username}` : "DeSo account"
                      return (
                        <button key={account.publicKey} type="button" style={styles.accountChoice} onClick={() => void chooseAccount(account.publicKey)} role="menuitem">
                          {accountAvatar ? <img src={accountAvatar} alt="" style={styles.avatar} referrerPolicy="no-referrer" /> : <span style={styles.avatarFallback} aria-hidden="true">{accountProfile?.username?.slice(0, 1).toUpperCase() ?? "V"}</span>}
                          <span style={styles.accountChoiceText}>
                            <span style={styles.accountChoiceName}>{accountName}</span>
                            <span style={styles.accountChoiceKey}>{shortPublicKey(account.publicKey)}</span>
                          </span>
                        </button>
                      )
                    })}
                  </> : null}
                  <div style={styles.divider} />
                  <button type="button" onClick={() => void loginWithDeSo()} style={{ ...styles.menuButton, ...styles.menuLink }} role="menuitem">{t.addAccount}</button>
                  {session?.publicKey === "BC1YLiYZREAeJgL4337px5oGWDr1c5KKRNdd4mU5b4DKTG6MdMzqt3Q" ? <Link href="/nft-recovery-beheer" style={styles.menuLink} role="menuitem">{language==="Dutch"?"Recovery Beheer":"Recovery Admin"}</Link> : null}
                  <button type="button" style={styles.menuButton} onClick={logout} role="menuitem">{t.logout}</button>
                </div>
              ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
      {pathname !== "/nft-recovery-proef" ? <ViaHelpButton /> : null}
      <style>{`
        @media (min-width: 721px) { .via-notifications-home-top { display: none !important; } .via-notifications-future-mark { display:inline-flex; align-items:center; min-height:32px; padding:4px 10px; border:1px solid rgba(143,212,169,.3); border-radius:999px; background:rgba(40,95,64,.15); color:#b8ddc5; font-size:10px; font-weight:700; line-height:1; letter-spacing:.08em; text-transform:uppercase; white-space:nowrap; } }
        @media (max-width:720px) { .via-site-header:has(.via-site-header-tools-notifications) .via-global-guides a[href="/"] { display:none; } }
        .via-site-header-link:focus:not(:focus-visible) { outline: none; }
        .via-site-header-link:focus-visible { outline: 2px solid #b9ffd4; outline-offset: -4px; border-radius: 7px; }
        .via-site-header-language-wrap { position: relative; flex: 0 0 auto; }
        .via-notifications-top-control { display: contents; }
        .via-notifications-top-label { display: none; }
        .via-site-header-language { gap: 6px !important; min-width: 68px; }
        .via-site-header-language-menu { position: absolute; top: 44px; left: 0; z-index: 220; width: 118px; max-height: min(330px, calc(100vh - 90px)); overflow-y: auto; padding: 5px; border: 1px solid rgba(143,212,169,.22); border-radius: 12px; background: rgba(5,10,7,.99); box-shadow: 0 14px 34px rgba(0,0,0,.42); }
        .via-site-header-language-menu button { width: 100%; display: flex; align-items: center; gap: 8px; padding: 7px 9px; border: 0; border-radius: 8px; background: transparent; color: #cfd9d3; font-size: 12px; cursor: pointer; text-align: left; }
        .via-site-header-language-menu button:hover, .via-site-header-language-menu button:focus-visible, .via-site-header-language-menu button.is-active { background: rgba(40,95,64,.58); color: white; outline: none; }
        @media (max-width: 720px) {
          .via-site-header-shell { width: 100% !important; padding: 0 12px 0 6px !important; box-sizing: border-box !important; grid-template-columns: 72px minmax(0, 1fr) !important; grid-template-rows: 58px 50px !important; column-gap: 6px !important; }
          .via-site-header-shell:has(.via-site-header-tools-notifications) { grid-template-rows: 52px !important; }
          .via-site-header-brand { grid-column: 1 !important; grid-row: 1 !important; justify-content: flex-start !important; overflow: visible !important; }
          .via-site-header-logo { width: 68px !important; height: 52px !important; margin-left: -3px !important; }
          .via-site-header-top { grid-column: 2 !important; grid-row: 1 !important; padding-right: 46px !important; }
          .via-site-header-nav { justify-content: flex-start !important; overflow-x: auto !important; scrollbar-width: none !important; }
          .via-site-header-nav-compact-mobile { display: flex !important; }
          .via-site-header-nav::-webkit-scrollbar, .via-site-header-tools::-webkit-scrollbar { display: none; }
          .via-site-header-link { padding: 18px 8px 15px !important; font-size: 11px !important; }
          .via-site-header-tools { grid-column: 1 / span 2 !important; grid-row: 2 !important; justify-content: flex-start !important; overflow-x: auto !important; overflow-y: hidden !important; gap: 6px !important; padding: 6px 8px !important; }
          .via-site-header-tools-notifications { position: absolute !important; top: 4px !important; height: 44px !important; grid-column: auto !important; grid-row: auto !important; display: grid !important; align-items: start !important; justify-items: center !important; padding: 0 !important; overflow: visible !important; }
          .via-site-header-tools-notifications .via-notifications-top-control, .via-site-header-tools-notifications .via-site-header-language-wrap { display: flex !important; min-width: 0 !important; flex-direction: column !important; align-items: center !important; gap: 1px !important; }
          .via-site-header-tools-notifications .via-notifications-top-label { display: block !important; color: #8b9890 !important; font-size: 8px !important; line-height: 10px !important; white-space: nowrap !important; }
          .via-site-header-language-notifications { padding: 0 !important; justify-content: center !important; flex-direction: column !important; gap: 0 !important; }
          .via-site-header-language-notifications .via-site-header-language-flag { display: block !important; margin: 0 !important; font-size: 13px !important; line-height: 14px !important; text-align: center !important; }
          .via-site-header-language-notifications .via-site-header-language-code { display: block !important; margin: 0 !important; font-size: 8px !important; line-height: 9px !important; text-align: center !important; }
          .via-site-header-search-notifications { padding: 0 !important; justify-content: center !important; }
          .via-site-header-search-notifications .via-site-header-search-label { display: none !important; }
          .via-notifications-radio-top { display: inline-grid !important; place-items: center !important; border: 1px solid rgba(143,212,169,.22) !important; background: rgba(5,11,8,.76) !important; color: #b8ddc5 !important; text-decoration: none !important; font-size: 16px !important; line-height: 1 !important; }
          .via-site-header-wallet-notifications { display: none !important; }
          .via-site-header-nav-compact-mobile { display: flex !important; }
          .via-site-header-account-menu { top: 44px !important; right: 0 !important; width: min(280px, calc(100vw - 20px)) !important; }
          .via-site-header-tools-notifications .via-site-header-account-wrap {
            position: relative !important;
            right: auto !important;
            top: 0 !important;
            flex: 0 0 34px !important;
            width: 34px !important;
            height: 34px !important;
          }
          .via-site-header-tools-notifications .via-site-header-account-button {
            min-width: 34px !important;
            width: 34px !important;
            height: 34px !important;
            padding: 3px !important;
          }
          .via-site-header-tools-notifications .via-notifications-future-mark {
            position: absolute !important;
            left: 29px !important;
            top: 0 !important;
            display: grid !important;
            place-items: center !important;
            width: 57px !important;
            height: 34px !important;
            box-sizing: border-box !important;
            border: 1px solid rgba(143,212,169,.52) !important;
            border-left: 0 !important;
            border-radius: 0 17px 17px 0 !important;
            color: #b8ddc5 !important;
            font-size: 7px !important;
            font-weight: 700 !important;
            line-height: 8px !important;
            text-align: center !important;
            white-space: normal !important;
            pointer-events: none !important;
          }
          /* Final Notifications iPhone geometry: override older mobile rules with one fixed circle system. */
          .via-site-header-tools-notifications {
            left: 78px !important;
            right: 10px !important;
            grid-template-columns: repeat(5, 34px) !important;
            justify-content: space-between !important;
            column-gap: 0 !important;
          }
          .via-site-header-tools-notifications > .via-notifications-top-control,
          .via-site-header-tools-notifications > .via-site-header-language-wrap {
            width: 34px !important;
            min-width: 34px !important;
            justify-self: center !important;
          }
          .via-site-header-tools-notifications .via-site-header-search-notifications,
          .via-site-header-tools-notifications .via-site-header-language-notifications,
          .via-site-header-tools-notifications .via-notifications-radio-top {
            flex: 0 0 34px !important;
            width: 34px !important;
            min-width: 34px !important;
            max-width: 34px !important;
            height: 34px !important;
            min-height: 34px !important;
            max-height: 34px !important;
            aspect-ratio: 1 / 1 !important;
            border-radius: 50% !important;
            box-sizing: border-box !important;
          }
          .via-site-header-tools-notifications > .via-notifications-home-top {
            grid-column: 3 !important;
            display: grid !important;
            place-items: center !important;
            width: 34px !important;
            min-width: 34px !important;
            height: 34px !important;
            border: 1px solid rgba(143,212,169,.52) !important;
            border-radius: 50% !important;
            background: rgba(5,11,8,.76) !important;
            color: #b8ddc5 !important;
            text-decoration: none !important;
            font-size: 8px !important;
            font-weight: 700 !important;
            line-height: 9px !important;
            text-align: center !important;
          }
          .via-notifications-home-label { display: block; }
          .via-site-header-tools-notifications > .via-notifications-future-mark { grid-column: 4 !important; justify-self: center !important; }
          .via-site-header-tools-notifications .via-notifications-future-mark {
            position: relative !important;
            left: auto !important;
            top: 0 !important;
            display: grid !important;
            place-items: center !important;
            width: 34px !important;
            min-width: 34px !important;
            max-width: 34px !important;
            height: 34px !important;
            min-height: 34px !important;
            max-height: 34px !important;
            padding: 0 !important;
            border: 1px solid rgba(143,212,169,.52) !important;
            border-radius: 50% !important;
            background: rgba(5,11,8,.76) !important;
            white-space: normal !important;
            color: #b8ddc5 !important;
            font-size: 6px !important;
            font-weight: 700 !important;
            line-height: 7px !important;
            text-align: center !important;
          }
          .via-site-header-tools-notifications .via-site-header-account-button {
            overflow: hidden !important;
            border-color: rgba(143,212,169,.52) !important;
            background: rgba(5,11,8,.76) !important;
            color: #d7e8dd !important;
            box-shadow: none !important;
          }
          .via-site-header-tools-notifications .via-site-header-account-label,
          .via-site-header-tools-notifications .via-site-header-account-caret {
            display: none !important;
          }
          .via-site-header-tools-notifications .via-site-header-account-menu-icon {
            display: none !important;
            font-size: 18px !important;
            line-height: 1 !important;
          }
          .via-site-header-tools-notifications > .via-site-header-account-wrap {
            grid-column: 5 !important;
            position: relative !important;
            right: auto !important;
            top: 0 !important;
            flex: 0 0 34px !important;
            width: 34px !important;
            min-width: 34px !important;
            max-width: 34px !important;
            height: 34px !important;
            min-height: 34px !important;
            max-height: 34px !important;
            justify-self: end !important;
          }
          .via-site-header-tools-notifications .via-site-header-account-button {
            flex: 0 0 34px !important;
            width: 34px !important;
            min-width: 34px !important;
            max-width: 34px !important;
            height: 34px !important;
            min-height: 34px !important;
            max-height: 34px !important;
            aspect-ratio: 1 / 1 !important;
            border-radius: 50% !important;
            box-sizing: border-box !important;
          }
          .via-site-header-tools-notifications .via-notifications-status-caret {
            display: none !important;
          }
          /* World Radio iPhone: use the same five-slot geometry, without legacy Wallet/Notifications controls. */
          .via-site-header-tools-radio {
            left: 78px !important;
            right: 10px !important;
            grid-template-columns: repeat(5, 34px) !important;
            justify-content: space-between !important;
            column-gap: 0 !important;
          }
          .via-site-header-tools-radio > .via-notifications-top-control { grid-column: 1 !important; }
          .via-site-header-tools-radio > .via-site-header-language-wrap { grid-column: 2 !important; }
          .via-site-header-tools-radio > .via-notifications-home-top { grid-column: 3 !important; display: grid !important; place-items: center !important; }
          .via-site-header-tools-radio > .via-notifications-future-mark { grid-column: 4 !important; }
          .via-site-header-tools-radio > .via-site-header-account-wrap { grid-column: 5 !important; }
          .via-site-header-tools-radio > a[href="/wallet"], .via-site-header-tools-radio > a[href="/notifications"] { display: none !important; }
          /* Messages iPhone: one definitive five-slot toolbar. */
          .via-site-header-tools-messages {
            left: 78px !important;
            right: 10px !important;
            grid-template-columns: repeat(5, 34px) !important;
            justify-content: space-between !important;
            align-items: start !important;
            column-gap: 0 !important;
          }
          .via-site-header-tools-messages > .via-notifications-top-control { grid-column: 1 !important; }
          .via-site-header-tools-messages > .via-site-header-language-wrap { grid-column: 2 !important; }
          .via-site-header-tools-messages > .via-notifications-home-top { grid-column: 3 !important; display: grid !important; place-items: center !important; }
          .via-site-header-tools-messages > .via-notifications-radio-top { display: none !important; }
          .via-site-header-tools-messages > .via-notifications-future-mark { grid-column: 4 !important; }
          .via-site-header-tools-messages > .via-site-header-account-wrap { grid-column: 5 !important; }
          .via-site-header-tools-messages > a[href="/wallet"], .via-site-header-tools-messages > a[href="/notifications"] { display: none !important; }
          .via-site-header-tools-messages .via-radio-top-label { display: none !important; }
                    /* Messages/Profile/Radio logged-out mobile: keep utility controls in one scrollable row instead of the fixed six-slot Notifications geometry. */
          .via-site-header-tools-notifications:not(.via-site-header-tools-messages):has(> button) {
            position: relative !important;
            left: auto !important;
            right: auto !important;
            top: auto !important;
            height: 50px !important;
            display: flex !important;
            grid-column: 1 / span 2 !important;
            grid-row: 2 !important;
            justify-content: flex-start !important;
            align-items: center !important;
            gap: 6px !important;
            padding: 6px 8px !important;
            overflow-x: auto !important;
            overflow-y: hidden !important;
          }
          .via-site-header-tools-notifications:not(.via-site-header-tools-messages):has(> button) > * {
            flex: 0 0 auto !important;
            position: relative !important;
            left: auto !important;
            right: auto !important;
            top: auto !important;
            grid-column: auto !important;
            justify-self: auto !important;
          }
        }
        @media (min-width: 721px) {
          .via-site-header-account-menu-icon { display: none !important; }
          .via-site-header-shell { grid-template-columns: 118px minmax(0, 1fr) !important; grid-template-rows: 42px auto !important; column-gap: 14px !important; }
          .via-site-header-logo { width: 112px !important; height: 78px !important; }
          .via-site-header-nav { justify-content: flex-start !important; }
          .via-site-header-link { padding: 13px 9px 12px !important; }
          .via-site-header-link > span { bottom: 5px !important; }
          .via-site-header-tools { justify-content: flex-start !important; flex-wrap: wrap !important; gap: 6px !important; padding: 4px 0 6px !important; }
          .via-site-header-search { min-width: 140px !important; }
          .via-site-header-tools > a, .via-site-header-tools > button, .via-site-header-search, .via-site-header-language, .via-site-header-account-button { min-height: 36px !important; font-size: 11px !important; padding-top: 4px !important; padding-bottom: 4px !important; }
          .via-site-header-language { min-width: 60px !important; }
        }
        @media (pointer: coarse) and (min-width: 721px) {
          .via-site-header-tools > a, .via-site-header-tools > button, .via-site-header-search, .via-site-header-language, .via-site-header-account-button { min-height: 44px !important; }
          .via-site-header-link { min-height: 44px; display: inline-flex; align-items: center; padding-top: 8px !important; padding-bottom: 8px !important; }
        }
        .via-header-utility-icon { display: none; }
        @media (max-width: 720px) {
          .via-site-header-shell:not(:has(.via-site-header-tools-notifications)) { grid-template-columns: 60px minmax(0, 1fr) !important; grid-template-rows: 48px 48px !important; }
          .via-site-header-shell:not(:has(.via-site-header-tools-notifications)) .via-site-header-logo { width: 58px !important; height: 44px !important; margin: 0 !important; }
          .via-site-header-top { padding-right: 0 !important; }
          .via-site-header-link { min-height: 44px; display: inline-flex; align-items: center; padding: 8px !important; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) { overflow: visible !important; padding: 2px 0 !important; gap: 5px !important; justify-content: space-between !important; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-public-entry { display: none !important; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-search-label { display: none; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-search,
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-utility { min-width: 44px !important; width: 44px !important; min-height: 44px !important; padding: 0 !important; justify-content: center !important; flex: 0 0 44px !important; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-header-utility-label { display: none; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-header-utility-icon { display: block; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-language { min-width: 48px !important; min-height: 44px !important; padding: 4px !important; font-size: 10px !important; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) > button { min-height: 44px !important; padding: 4px 8px !important; font-size: 10px !important; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-account-button { min-height: 44px !important; max-width: 120px; padding: 4px 6px !important; gap: 4px !important; font-size: 10px !important; }
          .via-site-header-account-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
        }
        @media (max-width: 360px) {
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-account-button { max-width: 100px; }
        }
.via-mobile-drawer-trigger { display:none; }
.via-mobile-drawer-overlay { position:fixed; inset:0; z-index:2147483000; background:rgba(0,0,0,.72); }
.via-mobile-drawer { position:absolute; top:0; bottom:0; left:0; width:min(86vw,360px); padding:18px 16px calc(20px + env(safe-area-inset-bottom)); overflow-y:auto; background:#07140e; border-right:1px solid #38664b; display:flex; flex-direction:column; gap:0; box-shadow:12px 0 35px #0008; }
.via-mobile-drawer-heading { display:flex; align-items:center; justify-content:space-between; color:#d5f5df; font-size:22px; margin-bottom:12px; }
.via-mobile-drawer-heading button { color:#d5f5df; background:transparent; border:1px solid #476b55; border-radius:10px; padding:9px; }
.via-mobile-drawer > a { display:block; box-sizing:border-box; display:flex; align-items:center; padding:5px 10px; color:#e1f1e5; border-radius:8px; text-decoration:none; min-height:44px; }
.via-mobile-drawer-pending { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:13px 14px; color:#aabbb0; opacity:.8; border:1px dashed #3b5545; border-radius:10px; }
.via-mobile-drawer-pending small { font-size:10px; text-align:right; }
@media (max-width:720px) { .via-site-header { position:relative; z-index:100 !important; isolation:isolate; } .via-mobile-drawer-trigger { display:flex; align-items:center; justify-content:center; position:absolute; right:10px; top:7px; z-index:5; width:44px; height:44px; border:1px solid #426b50; border-radius:12px; background:#0b2015; color:#b6e5c5; } .via-site-header-nav { padding-right:48px !important; } }
        .via-mobile-social-bar { display:none; }
        /* On phones use the existing accessible drawer, not a second five-button navigation bar. */
        @media (max-width: 720px) {
          .via-mobile-social-bar { display: none !important; }
          body:has(.via-mobile-social-bar) { padding-bottom: 0 !important; }
          .via-site-header-shell,
          .via-site-header-shell:not(:has(.via-site-header-tools-notifications)) {
            width: 100% !important;
            min-height: 56px !important;
            padding: 0 62px 0 12px !important;
            grid-template-columns: 64px minmax(0,1fr) !important;
            grid-template-rows: 56px !important;
            column-gap: 8px !important;
          }
          .via-site-header-brand { grid-row: 1 !important; grid-column: 1 !important; overflow: hidden !important; }
          .via-site-header-logo,
          .via-site-header-shell:not(:has(.via-site-header-tools-notifications)) .via-site-header-logo {
            width: 58px !important; height: 48px !important; margin: 0 !important; object-fit: contain !important;
          }
          .via-site-header-top { grid-column: 2 !important; grid-row: 1 !important; min-width: 0 !important; }
          .via-site-header-tools:not(.via-site-header-tools-notifications) {
            grid-column: 2 !important; grid-row: 1 !important; overflow: hidden !important;
            justify-content: flex-end !important; gap: 4px !important; padding: 0 !important;
          }
          .via-site-header-tools:not(.via-site-header-tools-notifications) > a,
          .via-site-header-tools:not(.via-site-header-tools-notifications) > button,
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-search,
          .via-site-header-tools:not(.via-site-header-tools-notifications) .via-site-header-utility {
            display: none !important;
          }
          .via-mobile-drawer-trigger { top: 6px !important; right: 10px !important; }
        }
        @media (max-width:720px) {
          /* Mobile uses the drawer instead of a second, horizontally scrolling page navigation. */
          .via-site-header-nav, .via-site-header-nav-compact-mobile { display:none !important; }
          .via-site-header-top { pointer-events:none; }
        }
        @media (max-width:720px) {
          .via-mobile-social-bar { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); position:fixed; left:0; right:0; bottom:0; z-index:850; padding:7px 4px calc(7px + env(safe-area-inset-bottom)); background:#08170e; border-top:1px solid #3a6549; box-shadow:0 -5px 22px #0009; }
          .via-mobile-social-bar a { min-width:0; min-height:47px; display:flex; flex-direction:column; gap:3px; align-items:center; justify-content:center; color:#c2dfcb; text-decoration:none; font-size:10px; }
          .via-mobile-social-bar a[aria-current="page"] { color:#90e0ac; }
          .via-mobile-social-bar a:focus-visible, .via-mobile-drawer a:focus-visible, .via-mobile-drawer button:focus-visible, .via-mobile-drawer-trigger:focus-visible { outline:2px solid #a5f5bd; outline-offset:2px; border-radius:8px; }
          @media (orientation:landscape) and (max-height:500px) { .via-mobile-social-bar { padding-top:2px; padding-bottom:calc(2px + env(safe-area-inset-bottom)); } .via-mobile-social-bar a { min-height:40px; } }
          body:has(.via-mobile-social-bar) { padding-bottom:calc(74px + env(safe-area-inset-bottom)); }
        }
          @media (max-width:720px) {
            .via-site-header-shell, .via-site-header-shell:not(:has(.via-site-header-tools-notifications)) { height:56px !important; min-height:56px !important; max-height:56px !important; grid-template-rows:56px !important; overflow:hidden !important; }
            .via-site-header-top, .via-mobile-social-bar { display:none !important; }
            .via-site-header-tools { display:flex !important; position:absolute !important; top:5px !important; right:65px !important; left:auto !important; height:44px !important; width:auto !important; max-width:calc(100vw - 145px) !important; padding:0 !important; gap:6px !important; align-items:center !important; overflow:visible !important; }
            .via-site-header-tools > :not(.via-site-header-language-wrap):not(.via-site-header-account-wrap):not(button) { display:none !important; }
            .via-site-header-tools .via-site-header-language-wrap { display:flex !important; position:relative !important; width:auto !important; }
            .via-site-header-tools .via-site-header-account-wrap { display:grid !important; position:relative !important; width:auto !important; }
            .via-site-header-tools .via-site-header-account-button { width:38px !important; min-width:38px !important; height:38px !important; }
            .via-site-header-tools .via-site-header-account-label, .via-site-header-tools .via-site-header-account-caret { display:none !important; }
            .via-mobile-drawer-trigger { z-index:120 !important; }
            .via-mobile-drawer-overlay { z-index:2147483000 !important; }
          }
        .via-site-header-shell:has(.via-recovery-heading) .via-site-header-top { height:auto!important; flex-wrap:wrap; pointer-events:auto!important; }
        .via-recovery-heading { order:2; justify-content:flex-end; }
        @media(min-width:721px) { .via-site-header-shell:has(.via-recovery-heading) .via-site-header-top { position:relative; z-index:12; overflow:visible!important; } .via-recovery-heading { position:relative; z-index:13; pointer-events:auto!important; } .via-recovery-heading button { pointer-events:auto!important; cursor:pointer; } }
        .via-site-header-shell:has(.via-recovery-heading) .via-site-header-nav > a, .via-site-header-shell:has(.via-recovery-heading) .via-site-header-nav > button { color:#fff!important; font-size:15px!important; font-weight:600!important; line-height:1!important; border:0!important; box-shadow:none!important; background:transparent!important; padding:0 6px!important; min-height:36px; display:inline-flex; align-items:center; }
        .via-site-header-shell:has(.via-recovery-heading) .via-site-header-tools > button, .via-site-header-shell:has(.via-recovery-heading) .via-site-header-tools > a, .via-recovery-heading button { color:#fff!important; border-color:#39414a!important; box-shadow:none!important; font-size:15px!important; font-weight:600!important; }
        .via-recovery-heading { font-size:15px; line-height:1.4; } .via-recovery-heading button { height:36px!important; min-height:36px; padding:0 12px!important; border-radius:999px!important; font-size:15px!important; font-weight:600!important; line-height:1!important; display:inline-flex!important; align-items:center; justify-content:center; }
        @media(max-width:1100px) { .via-recovery-description { display:none; } .via-site-header-shell:has(.via-recovery-heading) { grid-template-rows:auto auto!important; } }
        @media(max-width:720px) {
          .via-site-header-shell:has(.via-recovery-heading) { height:auto!important; max-height:none!important; grid-template-rows:56px auto!important; padding-bottom:6px!important; overflow:visible!important; }
          .via-site-header-shell:has(.via-recovery-heading) .via-site-header-top { display:flex!important; grid-column:1 / -1!important; grid-row:2!important; padding:0!important; margin-right:-50px; }
          .via-recovery-heading { margin:0!important; width:100%; justify-content:flex-start; gap:4px!important; }
          .via-recovery-heading button { height:44px!important; min-height:44px; }
        }
      `}</style>
    </header>
  )
}

function ViaPhoneNavigation({pathname,language}:{pathname:string;language:ViaLanguage}) {
  const {ui}=useUI()
  const [hand,setHand]=useState<"left"|"right"|"both">("both")
  useEffect(()=>{
    const sync=()=>setHand(readViaLocalSettings().handPreference ?? "both")
    sync()
    window.addEventListener(VIA_SETTINGS_EVENT,sync)
    return ()=>window.removeEventListener(VIA_SETTINGS_EVENT,sync)
  },[])
  const items=[
    {href:"/",label:ui("home"),Icon:House},
    {href:"/notifications",label:ui("alerts"),Icon:Bell},
    {href:"/collection",label:"NFTs",Icon:Images},
    {href:"/profile",label:ui("me"),Icon:UserRound}
  ]
  const order=hand==="left"?[0,1,2,3]:hand==="right"?[3,2,1,0]:[0,2,1,3]
  return <nav className="via-phone-nav" aria-label="VIA mobile navigation">
    {order.map(i=>{const {href,label,Icon}=items[i];return <Link key={href} href={href} aria-current={pathname===href||href!=="/"&&pathname.startsWith(href+"/")?"page":undefined}><Icon size={21}/><span>{label}</span></Link>})}
    <details className="via-phone-hand"><summary aria-label={ui("hand")}>↔</summary><div>{(["left","both","right"] as const).map(value=><button key={value} type="button" aria-pressed={hand===value} onClick={e=>{saveViaLocalSettings({handPreference:value});e.currentTarget.closest("details")?.removeAttribute("open")}}>{ui(value)}</button>)}</div></details>
    <style>{`
      .via-phone-nav{display:none}
      @media(max-width:720px){
        .via-phone-nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 44px;position:fixed;bottom:0;left:0;right:0;z-index:850;background:#08170e;border-top:1px solid #3a6549;padding:4px 4px calc(4px + env(safe-area-inset-bottom));color:#c2dfcb}
        .via-phone-nav a,.via-phone-hand summary{min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:inherit;text-decoration:none;font-size:10px}
        .via-phone-nav a span{max-width:100%;overflow-wrap:anywhere;line-height:1.15;text-align:center}
        .via-phone-nav a[aria-current="page"]{color:#90e0ac}
        .via-phone-hand div{position:absolute;bottom:100%;right:4px;background:#102019;border:1px solid #709980;padding:4px}
        .via-phone-hand button{min-height:44px;min-width:60px;color:inherit}
        .via-phone-hand button[aria-pressed="true"]{background:#38664b}
        body:has(.via-phone-nav) .via-shell-content{padding-bottom:calc(60px + env(safe-area-inset-bottom))}
      }
    `}</style>
  </nav>
}