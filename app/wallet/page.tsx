"use client"
import {useUI} from "../via-ui"

import Link from "next/link"
import { waitForTransactionFound, identity, sendDeso, getSingleProfile, getTransactionInfo } from "deso-protocol"

import { ArrowUpRight, ArrowDownLeft, Coins, Gem, Database } from "lucide-react"

import { useEffect, useState, useRef } from "react"
import { viaModernIdentity, type ViaModernIdentityUser } from "../deso-identity-modern"
import ViaAuraCompact from "../via-aura-compact"
import { fetchViaRates, isViaRateStale, VIA_RATE_REFRESH_MS } from "../via-live-rates"
import { readViaLocalSettings, readViaWorldLocale, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

import { readDeSoWallet, type WalletData, type CreatorCoinHolding } from "../deso-wallet-read"

import { viaWalletCopies as copies } from "../via-world-wallet-copy"

const quietAction = "inline-flex min-h-10 items-center rounded-[10px] border border-zinc-700/80 bg-transparent px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-[#8fd4a9]/50 hover:text-[#9adbb2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd4a9]/15"

function parseStrictDesoToNanos(rawInput: string): number | null{
  const s=String(rawInput).trim();
  if(!/^\d+(?:[.,]\d{1,9})?$/.test(s))return null;
  const [w,f='']=s.split(/[.,]/),n=BigInt(w)*BigInt(1000000000)+BigInt(f.padEnd(9,'0'));
  return n<=BigInt(Number.MAX_SAFE_INTEGER)?Number(n):null;
}

function formatDeSo(value: number) {
  return new Intl.NumberFormat(readViaWorldLocale(), { maximumFractionDigits: 9 }).format(value)
}

function formatCurrency(value: number, currency: "USD" | "EUR") {
  return new Intl.NumberFormat(readViaWorldLocale(), { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
}

function CoinList({ title, holdings, emptyText, coinLabel }: { title: string; holdings: CreatorCoinHolding[]; emptyText: string; coinLabel: string }) {
  return (
    <section className="rounded-[16px] border border-[var(--via-border)] bg-[var(--via-surface)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium text-zinc-100">{title}</h2>
        <span className="rounded-full border border-zinc-800 px-2.5 py-1 text-xs text-zinc-500">{holdings.length}</span>
      </div>
      {holdings.length ? (
        <div className="mt-4 grid gap-2.5">
          {holdings.map((holding) => (
            <ViaAuraCompact
              key={`${title}-${holding.creatorPublicKey}`}
              publicKey={holding.creatorPublicKey}
              username={holding.username}
              profilePic={holding.profilePic}
              isVerified={holding.isVerified}
              valueLabel={`${formatDeSo(holding.balanceCoins)} ${coinLabel}`}
            />
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-zinc-500">{emptyText}</p>
      )}
    </section>
  )
}

export default function WalletPage() {
  const [session, setSession] = useState<ViaModernIdentityUser | null>(null)
  const [walletSnapshot, setWallet] = useState<WalletData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)
  const [desoUsd, setDesoUsd] = useState<number | null>(null)
  const [desoEur, setDesoEur] = useState<number | null>(null)
  const [lastUpdated, setLastUpdated] = useState<number | null>(null)
  const [language, setLanguage] = useState<ViaLanguage>("English")
  const [, setLocale] = useState("en")

  useEffect(() => {
    const syncLanguage = () => { setLanguage(readViaLocalSettings().interfaceLanguage); setLocale(readViaWorldLocale()) }
    const unsubscribeIdentity = viaModernIdentity.subscribe(setSession)
    syncLanguage()
    window.addEventListener(VIA_SETTINGS_EVENT, syncLanguage)
    window.addEventListener("languagechange", syncLanguage)
    return () => {
      unsubscribeIdentity()
      window.removeEventListener(VIA_SETTINGS_EVENT, syncLanguage)
      window.removeEventListener("languagechange", syncLanguage)
    }
  }, [])

  useEffect(() => {
    if (!session?.publicKey) {
      setWallet(null)
      setLastUpdated(null)
      setLoading(false)
      return
    }

    let active = true
    let sequence = 0

    const refreshWallet = async () => {
      const request = ++sequence
      try {
        const data = await readDeSoWallet(session.publicKey)
        if (!active || request !== sequence) return
        setWallet(data)
        setLastUpdated(Date.now())
        setError("")
      } catch (reason) {
        if (active && request === sequence) {
          setError(copies[language].unavailable)
        }
      } finally {
        if (active && request === sequence) setLoading(false)
      }
    }

    setLoading(true)
    setError("")
    void refreshWallet()
    const timer = window.setInterval(refreshWallet, 60_000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [session?.publicKey, language])

  useEffect(() => {
    let active = true
    let controller: AbortController | null = null

    const refreshRates = async () => {
      controller?.abort()
      controller = new AbortController()
      try {
        const rates = await fetchViaRates(controller.signal)
        const usd = rates.rates?.USD
        const eur = rates.rates?.EUR
        const current = !isViaRateStale(rates.checkedAt)
        if (!active) return
        setDesoUsd(current && typeof usd === "number" && Number.isFinite(usd) && usd > 0 ? usd : null)
        setDesoEur(current && typeof eur === "number" && Number.isFinite(eur) && eur > 0 ? eur : null)
      } catch (reason) {
        if (active && !(reason instanceof DOMException && reason.name === "AbortError")) {
          setDesoUsd(null)
          setDesoEur(null)
        }
      }
    }

    void refreshRates()
    const timer = window.setInterval(refreshRates, VIA_RATE_REFRESH_MS)
    return () => {
      active = false
      controller?.abort()
      window.clearInterval(timer)
    }
  }, [])

  const wallet = walletSnapshot?.publicKey === session?.publicKey ? walletSnapshot : null
  const {ui,locale}=useUI()
  const extra: Record<string,string[]> = {"ta":["என் பணப்பை","DeSo பணப்பை","என் VIA-க்குத் திரும்பு","DeSo கணக்கு இணைக்கப்படவில்லை","DeSo Identity மூலம் உள்நுழைய மேலுள்ள VIA கணக்கு பொத்தானைப் பயன்படுத்தவும்.","பெறுக","நாணயங்கள்"],"te":["నా వాలెట్","DeSo వాలెట్","నా VIAకి తిరిగి","DeSo ఖాతా కనెక్ట్ కాలేదు","DeSo Identity ద్వారా లాగిన్ చేయడానికి పై VIA ఖాతా బటన్ ఉపయోగించండి.","స్వీకరించండి","నాణేలు"],"bn":["আমার ওয়ালেট","DeSo ওয়ালেট","আমার VIA-তে ফিরুন","DeSo অ্যাকাউন্ট সংযুক্ত নেই","DeSo Identity দিয়ে লগ ইন করতে উপরের VIA অ্যাকাউন্ট বোতাম ব্যবহার করুন।","গ্রহণ","কয়েন"],"mr":["माझे वॉलेट","DeSo वॉलेट","माझ्या VIA वर परत","DeSo खाते जोडलेले नाही","DeSo Identity ने लॉग इन करण्यासाठी वरील VIA खाते बटण वापरा.","प्राप्त करा","नाणी"],"gu":["મારું વૉલેટ","DeSo વૉલેટ","મારા VIA પર પાછા","DeSo ખાતું જોડાયેલું નથી","DeSo Identity વડે લૉગ ઇન કરવા ઉપરનું VIA ખાતા બટન વાપરો.","મેળવો","સિક્કા"],"kn":["ನನ್ನ ವಾಲೆಟ್","DeSo ವಾಲೆಟ್","ನನ್ನ VIA ಗೆ ಹಿಂತಿರುಗಿ","DeSo ಖಾತೆ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ","DeSo Identity ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಲು ಮೇಲಿನ VIA ಖಾತೆ ಬಟನ್ ಬಳಸಿ.","ಸ್ವೀಕರಿಸಿ","ನಾಣ್ಯಗಳು"],"ml":["എന്റെ വാലറ്റ്","DeSo വാലറ്റ്","എന്റെ VIA യിലേക്ക് മടങ്ങുക","DeSo അക്കൗണ്ട് ബന്ധിപ്പിച്ചിട്ടില്ല","DeSo Identity വഴി പ്രവേശിക്കാൻ മുകളിലെ VIA അക്കൗണ്ട് ബട്ടൺ ഉപയോഗിക്കുക.","സ്വീകരിക്കുക","നാണയങ്ങൾ"],"pa":["ਮੇਰਾ ਵਾਲਿਟ","DeSo ਵਾਲਿਟ","ਮੇਰੇ VIA ਵੱਲ ਵਾਪਸ","DeSo ਖਾਤਾ ਜੁੜਿਆ ਨਹੀਂ ਹੈ","DeSo Identity ਨਾਲ ਲੌਗ ਇਨ ਕਰਨ ਲਈ ਉੱਪਰਲਾ VIA ਖਾਤਾ ਬਟਨ ਵਰਤੋ।","ਪ੍ਰਾਪਤ ਕਰੋ","ਸਿੱਕੇ"]}
  const row=extra[locale]
  const copy = {...copies[language],...(row?{title:row[0],intro:row[1],back:row[2],noAccount:row[3],noAccountText:row[4]}:{})}
  const bought = wallet?.creatorCoinHoldings.filter((holding) => holding.hasPurchased) ?? []
  const received = wallet?.creatorCoinHoldings.filter((holding) => !holding.hasPurchased) ?? []
  const balanceUsd = wallet && desoUsd !== null ? wallet.balanceDeSo * desoUsd : null
  const balanceEur = wallet && desoEur !== null ? wallet.balanceDeSo * desoEur : null

  const actions = [ui("send"),row?.[5]??({nl:"Ontvangen",fr:"Recevoir",es:"Recibir",zh:"接收",hi:"प्राप्त करें"} as Record<string,string>)[locale]??"Receive",row?.[6]??copy.coins,"NFTs",ui("storage"),ui("recipient")]
  const activeAccount = useRef(session?.publicKey)
  activeAccount.current = session?.publicKey
  const [panel, setPanel] = useState<"receive" | "send" | "history" | null>(null)
  const [recipient, setRecipient] = useState("")
  const [amount, setAmount] = useState("")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const [history, setHistory] = useState<NonNullable<Awaited<ReturnType<typeof getTransactionInfo>>["Transactions"]>>([])
  const [cursor, setCursor] = useState<number | null>(null)
  const [historyBusy, setHistoryBusy] = useState(false)
  const [historyError, setHistoryError] = useState("")
  const lock = useRef(false), historyLock = useRef(false), alive = useRef(true)
  const generation = useRef(0)
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++ } }, [])
  useEffect(() => { generation.current++; setCopied(false); setPanel(null); setRecipient(""); setAmount(""); setStatus(""); setHistory([]); setCursor(null); setHistoryError("") }, [session?.publicKey])
  async function execute() {
    const publicKey = session?.publicKey, version = generation.current
    const nanos = parseStrictDesoToNanos(amount)
    if (lock.current || !publicKey || !nanos || nanos <= 0 || !recipient.trim()) return
    const current = () => alive.current && generation.current === version && activeAccount.current === publicKey
    lock.current = true; setBusy(true); setStatus("")
    try {
      const raw = recipient.trim()
      const key = raw.startsWith("BC1") ? raw : (await getSingleProfile({Username:raw.replace(/^@/,"")})).Profile?.PublicKeyBase58Check
      if (!key) throw Error(ui("missing"))
      if (!current() || (await identity.snapshot()).currentUser?.publicKey !== publicKey || !current()) return
      const result = await sendDeso({SenderPublicKeyBase58Check:publicKey,RecipientPublicKeyOrUsername:key,AmountNanos:nanos})
      if (!current()) return
      const tx = result.submittedTransactionResponse?.TxnHashHex
      if (!tx) throw Error(ui("noHash"))
      await waitForTransactionFound(tx)
      if (!current()) return
      setStatus(ui("found"))
      if (tx) { setPanel(null); setAmount(""); setRecipient(""); void readDeSoWallet(publicKey).then(data => { if(current()) { setWallet(data); setLastUpdated(Date.now()) } }).catch(()=>{}) }
    } catch (e) { if(current()) setStatus(ui("uncertain")+" "+String(e instanceof Error ? e.message : e)) }
    finally { lock.current=false; if(alive.current) setBusy(false) }
  }
  async function loadHistory(more=false) {
    const publicKey=session?.publicKey, version=generation.current
    if(historyLock.current || !publicKey || (more && cursor===null)) return
    const current=()=>alive.current && generation.current===version && activeAccount.current===publicKey
    historyLock.current=true; setHistoryBusy(true); setHistoryError("")
    try {
      const r=await getTransactionInfo({PublicKeyBase58Check:publicKey,Limit:20,...(more && cursor!==null?{LastPublicKeyTransactionIndex:cursor}:{})})
      if(r.Error) throw Error(r.Error)
      if(!current()) return
      const entries=r.Transactions??[]
      setHistory(old=>Array.from(new Map([...(more?old:[]),...entries].map(x=>[x.TransactionIDBase58Check,x])).values()))
      const next=r.LastPublicKeyTransactionIndex
      setCursor(entries.length && typeof next==="number" && Number.isInteger(next) && next>0 && (!more||next!==cursor)?next:null)
    } catch(e) { if(current()) setHistoryError(ui("noHist")+" "+String(e instanceof Error?e.message:e)) }
    finally { historyLock.current=false; if(alive.current) setHistoryBusy(false) }
  }
  async function copyPublicKey() {
    if (!session?.publicKey || !navigator.clipboard) return
    try { await navigator.clipboard.writeText(session.publicKey) } catch { return }
    if (activeAccount.current !== session.publicKey) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <main className="via-modern-panel min-h-screen bg-[var(--via-bg)] px-5 py-8 text-zinc-100 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]">VIA · {copy.title}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.25rem]">{copy.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400 sm:text-base">{copy.intro}</p>
          </div>
          <Link href="/my-via" className={quietAction}>{copy.back}</Link>
        </header>

        {session ? (
          <nav aria-label="Wallet" className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
              <button type="button" className={quietAction} disabled={busy} onClick={()=>setPanel("send")}><ArrowUpRight aria-hidden="true" className="mr-2 h-5 w-5" />{ui("transfer")}</button>
<button type="button" className={quietAction} disabled={historyBusy} onClick={()=>{setPanel("history");void loadHistory()}}>{ui("history")}</button>
<button type="button" className={quietAction} onClick={()=>setPanel("receive")}><ArrowDownLeft aria-hidden="true" className="mr-2 h-5 w-5" />{actions[1]}</button>
              {[["Coins","Coins","/profile/coin"],["NFT's","NFTs","/collection"],["Opslag","Storage","/storage"]].map(([nl,en,href],index) => <Link key={href} href={href} className="flex min-h-16 items-center justify-center rounded-xl border border-[#a38e5e]/40 bg-[#14271e] p-3 text-center text-sm font-semibold text-[#e8d6a7]">{[<Coins key="coins" aria-hidden="true" className="mr-2 h-5 w-5" />,<Gem key="nft" aria-hidden="true" className="mr-2 h-5 w-5" />,<Database key="storage" aria-hidden="true" className="mr-2 h-5 w-5" />][index]}{actions[index+2]}</Link>)}
            </nav>
        ) : null}

        {session && panel === "receive" ? <section className="mb-5 rounded-xl border border-zinc-700 p-4"><p>{copy.publicKey}</p><p className="break-all select-all">{session.publicKey}</p><button type="button" onClick={() => void copyPublicKey()} className={quietAction}>{copied ? copy.copied : copy.copyKey}</button></section> : null}
        {session && panel === "send" ? <section className="mb-5 grid gap-3 rounded-xl border border-zinc-700 p-4">
          <label>{ui("recipient")}<input className="block w-full rounded border border-zinc-700 bg-transparent p-2" value={recipient} disabled={busy} onChange={e=>setRecipient(e.target.value)} /></label>
          <label>{ui("amount")} (DESO)<input className="block w-full rounded border border-zinc-700 bg-transparent p-2" inputMode="decimal" value={amount} disabled={busy} onChange={e=>setAmount(e.target.value)} /></label>
          <button type="button" className={quietAction} disabled={busy || !recipient.trim() || !(parseStrictDesoToNanos(amount)??0)} onClick={()=>void execute()}>{ui("send")}</button>
          <button type="button" className={quietAction} disabled={busy} onClick={()=>setPanel(null)}>{ui("close")}</button>
        </section> : null}
        {session && status ? <p role="status" className="mb-4 break-words">{status}</p> : null}
        {session && panel === "history" ? <section className="mb-5 grid gap-2 rounded-xl border border-zinc-700 p-4">
          <h2>{ui("history")}</h2>
          {historyError && <p role="alert">{historyError}</p>}
          {history.map(x=><div key={x.TransactionIDBase58Check} className="flex flex-wrap justify-between gap-2 border-b border-zinc-700 py-2"><span>{x.TransactionType}</span><small>{x.BlockInfo?.TimestampSecs?new Date(x.BlockInfo.TimestampSecs*1000).toLocaleString(readViaWorldLocale()):"-"}</small></div>)}
          {historyBusy && <p>{copy.loading}</p>}
          {!historyBusy && !historyError && !history.length && <p>{ui("noTx")}</p>}
          {cursor!==null && <button type="button" className={quietAction} disabled={historyBusy} onClick={()=>void loadHistory(true)}>{ui("load")}</button>}
        </section> : null}
        {!session ? (
          <section className="rounded-[16px] border border-[var(--via-border)] bg-[var(--via-surface)] p-6">
            <h2 className="text-xl font-medium">{copy.noAccount}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">{copy.noAccountText}</p>
          </section>
        ) : loading ? (
          <section className="rounded-[16px] border border-[var(--via-border)] bg-[var(--via-surface)] p-6 text-sm text-zinc-400">{copy.loading}</section>
        ) : error && !wallet ? (
          <section className="rounded-[16px] border border-amber-900/40 bg-amber-950/10 p-6 text-sm text-amber-200">{error}</section>
        ) : wallet ? (
          <div className="grid gap-5">
            {error ? <section className="rounded-[14px] border border-amber-900/30 bg-amber-950/10 px-4 py-3 text-xs text-amber-200">{error} {copy.stale}</section> : null}
            <section className="relative overflow-hidden rounded-[24px] border border-[#a38e5e]/70 bg-gradient-to-br from-[#33483b] to-[#14271e] p-6 shadow-lg sm:p-8">
              <img src="/via-watermark.svg" alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute left-1/2 top-1/2 w-[45%] max-w-[240px] -translate-x-1/2 -translate-y-1/2 -rotate-12 opacity-[0.12]" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[18px] border border-dashed border-[#d9c38a]/30" /><div aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 h-10 w-10 rounded-l-xl border border-[#a38e5e]/60 bg-[#384c3d]" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8fd4a9]">{copy.available}</p>
                {lastUpdated ? <p className="text-xs text-zinc-500">{copy.updated} {new Date(lastUpdated).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p> : null}
              </div>
              <div className="mt-3 text-4xl font-semibold tracking-tight text-zinc-100 sm:text-5xl">{formatDeSo(wallet.balanceDeSo)} <span className="text-xl text-zinc-400">DESO</span></div>
              {balanceUsd !== null || balanceEur !== null ? (
                <p className="mt-2 text-sm font-medium text-zinc-400">
                  ≈ {[balanceUsd !== null ? formatCurrency(balanceUsd, "USD") : null, balanceEur !== null ? formatCurrency(balanceEur, "EUR") : null].filter(Boolean).join(" · ")} {copy.rate}
                </p>
              ) : null}
              <div className="mt-5 flex flex-wrap gap-2 text-xs text-zinc-400">
                <span className="rounded-full border border-zinc-800 px-3 py-1.5">{wallet.creatorCoinHoldings.length} {copy.creatorCoins}</span>
                <span className="rounded-full border border-zinc-800 px-3 py-1.5">{bought.length} {copy.bought}</span>
                <span className="rounded-full border border-zinc-800 px-3 py-1.5">{received.length} {copy.received}</span>
              </div>
              <p className="mt-4 text-xs leading-5 text-zinc-500">{copy.balanceNote}</p>
            </section>

            <div className="grid gap-5 md:grid-cols-2">
              <CoinList title={copy.boughtTitle} holdings={bought} emptyText={copy.emptyCoins} coinLabel={copy.coins} />
              <CoinList title={copy.receivedTitle} holdings={received} emptyText={copy.emptyCoins} coinLabel={copy.coins} />
            </div>

            <section className="rounded-[16px] border border-[var(--via-border)] bg-[var(--via-surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-medium text-zinc-100">{copy.publicKey}</h2>
                <button type="button" onClick={() => void copyPublicKey()} className={quietAction}>{copied ? copy.copied : copy.copyKey}</button>
              </div>
              <p className="mt-3 break-all font-mono text-xs leading-6 text-zinc-400">{wallet.publicKey}</p>
            </section>


          </div>
        ) : null}
      </div>
    </main>
  )
}
