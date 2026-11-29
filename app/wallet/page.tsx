"use client"

import Link from "next/link"
import WalletDex from "./wallet-dex"
import { ArrowUpRight, ArrowDownLeft, Coins, Gem, Database } from "lucide-react"
import { identity, sendDeso, getUsersStateless } from "deso-protocol"
import { useEffect, useState, useRef } from "react"
import { viaModernIdentity, type ViaModernIdentityUser } from "../deso-identity-modern"
import ViaAuraCompact from "../via-aura-compact"
import { fetchViaRates, isViaRateStale, VIA_RATE_REFRESH_MS } from "../via-live-rates"
import { readViaLocalSettings, readViaWorldLocale, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

import { readDeSoWallet, type WalletData, type CreatorCoinHolding } from "../deso-wallet-read"

import { viaWalletCopies as copies } from "../via-world-wallet-copy"

const quietAction = "inline-flex min-h-10 items-center rounded-[10px] border border-zinc-700/80 bg-transparent px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-[#8fd4a9]/50 hover:text-[#9adbb2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd4a9]/15"

function formatDeSo(value: number) {
  return new Intl.NumberFormat(readViaWorldLocale(), { maximumFractionDigits: 9 }).format(value)
}

function formatCurrency(value: number, currency: "USD" | "EUR") {
  return new Intl.NumberFormat(readViaWorldLocale(), { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
}

function CoinList({ title, holdings, emptyText, coinLabel }: { title: string; holdings: CreatorCoinHolding[]; emptyText: string; coinLabel: string }) {
  return (
    <section className="rounded-[16px] border border-zinc-800/80 bg-zinc-950/45 p-6">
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
  const copy = copies[language]
  const bought = wallet?.creatorCoinHoldings.filter((holding) => holding.hasPurchased) ?? []
  const received = wallet?.creatorCoinHoldings.filter((holding) => !holding.hasPurchased) ?? []
  const balanceUsd = wallet && desoUsd !== null ? wallet.balanceDeSo * desoUsd : null
  const balanceEur = wallet && desoEur !== null ? wallet.balanceDeSo * desoEur : null

  const actions = ["Send","Receive","Coins","NFTs","Storage","Recipient"]
  const [recipient, setRecipient] = useState("")
  const [amount, setAmount] = useState("")
  const [sendStatus, setSendStatus] = useState("")
  const [sending, setSending] = useState(false)
  const sendLock = useRef(false)
  const activeAccount = useRef(session?.publicKey)
  activeAccount.current = session?.publicKey
  useEffect(() => { setRecipient(""); setAmount(""); setSendStatus(""); setCopied(false); setPanel(null) }, [session?.publicKey])
  const [panel, setPanel] = useState<"send" | "receive" | "dex" | null>(null)
  async function submitTransfer() {
    if (sendLock.current || !session) return
    const max = amount === "MAX"; const raw = amount.trim().replace(",", ".")
    if ((!max && !/^\d+(\.\d{1,9})?$/.test(raw)) || !recipient.trim()) { setSendStatus("Enter recipient and DESO amount (up to 9 decimals)."); return }
    const [whole, fraction = ""] = raw.split(".")
    const nanos = max ? -1 : Number(whole + fraction.padEnd(9, "0"))
    if (!max && (!Number.isSafeInteger(nanos) || nanos <= 0)) { setSendStatus("Invalid DESO amount."); return }
    sendLock.current = true; setSending(true); setSendStatus("")
    try {
      const maxBalance = max ? (await getUsersStateless({PublicKeysBase58Check: [session.publicKey], SkipForLeaderboard: false, IncludeBalance: true, GetUnminedBalance: true})).UserList?.find(user => user.PublicKeyBase58Check === session.publicKey)?.BalanceNanos : undefined
      if (max && typeof maxBalance !== "number") { setSendStatus("DeSo balance unavailable. Try again."); return }
      const active = (await identity.snapshot()).currentUser
      if (active?.publicKey !== session.publicKey) { if (activeAccount.current === session.publicKey) setSendStatus("Account changed. Review the transfer again."); return }
      const result = await sendDeso({SenderPublicKeyBase58Check: session.publicKey, RecipientPublicKeyOrUsername: recipient.trim(), AmountNanos: nanos, TransactionFees: []}, {localConstruction: false, ...(max ? {spendingLimitAmountNanos: maxBalance} : {})})
      if (activeAccount.current !== session.publicKey) return
      if (!result.submittedTransactionResponse) { setSendStatus("Transfer not confirmed. Check DeSo before retrying."); return }
      setAmount(""); setSendStatus("Submitted to DeSo.")
    } catch (error) { if (activeAccount.current === session.publicKey) setSendStatus(error instanceof Error ? error.message : "Transfer not confirmed. Check DeSo before retrying.") }
    finally { sendLock.current = false; setSending(false) }
  }
  async function copyPublicKey() {
    if (!session?.publicKey || !navigator.clipboard) return
    try { await navigator.clipboard.writeText(session.publicKey) } catch { return }
    if (activeAccount.current !== session.publicKey) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <main className="min-h-screen bg-[#050807] px-5 py-8 text-zinc-100 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]">VIA · WALLET</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.25rem]">{copy.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400 sm:text-base">{copy.intro}</p>
          </div>
          <Link href="/my-via" className={quietAction}>{copy.back}</Link>
        </header>

        {session ? (
          <nav aria-label="Wallet" className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
<button type="button" className={quietAction} onClick={()=>setPanel("dex")}>DEX</button>
              <button type="button" className={quietAction} onClick={()=>setPanel("send")}><ArrowUpRight aria-hidden="true" className="mr-2 h-5 w-5" />{actions[0]}</button>
              <button type="button" className={quietAction} onClick={()=>setPanel("receive")}><ArrowDownLeft aria-hidden="true" className="mr-2 h-5 w-5" />{actions[1]}</button>
              {[["Coins","Coins","/profile/coin"],["NFT's","NFTs","/collection"],["Opslag","Storage","/storage"]].map(([nl,en,href],index) => <Link key={href} href={href} className="flex min-h-16 items-center justify-center rounded-xl border border-[#a38e5e]/40 bg-[#14271e] p-3 text-center text-sm font-semibold text-[#e8d6a7]">{[<Coins key="coins" aria-hidden="true" className="mr-2 h-5 w-5" />,<Gem key="nft" aria-hidden="true" className="mr-2 h-5 w-5" />,<Database key="storage" aria-hidden="true" className="mr-2 h-5 w-5" />][index]}{actions[index+2]}</Link>)}
            </nav>
        ) : null}

        {session && panel === "dex" ? <WalletDex key={session.publicKey} publicKey={session.publicKey} /> : null}
        {session && panel === "send" ? <form className="mb-5 grid gap-3 rounded-xl border border-zinc-700 p-4" onSubmit={e=>{e.preventDefault();void submitTransfer()}}><label>{actions[5]}<input className="block w-full rounded border border-zinc-600 bg-transparent p-2" value={recipient} onChange={e=>setRecipient(e.target.value)} required /></label><label>DESO<input className="block w-full rounded border border-zinc-600 bg-transparent p-2" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} required /></label><button type="button" className={quietAction} onClick={()=>setAmount("MAX")}>Max</button><button className={quietAction} disabled={sending}>{actions[0]} DESO</button><p role="status">{sendStatus}</p></form> : null}
        {session && panel === "receive" ? <section className="mb-5 rounded-xl border border-zinc-700 p-4"><p>{copy.publicKey}</p><p className="break-all select-all">{session.publicKey}</p><button type="button" onClick={() => void copyPublicKey()} className={quietAction}>{copied ? copy.copied : copy.copyKey}</button></section> : null}
        {!session ? (
          <section className="rounded-[16px] border border-zinc-800/80 bg-zinc-950/50 p-6">
            <h2 className="text-xl font-medium">{copy.noAccount}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">{copy.noAccountText}</p>
          </section>
        ) : loading ? (
          <section className="rounded-[16px] border border-zinc-800/80 bg-zinc-950/50 p-6 text-sm text-zinc-400">{copy.loading}</section>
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

            <section className="rounded-[16px] border border-zinc-800/80 bg-zinc-950/45 p-6">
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
