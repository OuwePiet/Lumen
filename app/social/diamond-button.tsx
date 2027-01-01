"use client"
import {sendDiamonds,identity,getDiamondsForPost,getSinglePost} from "deso-protocol"
import { DIAMOND_LEVEL_MAP } from "deso-protocol"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Popover } from "@base-ui/react/popover"
import { Gem, TrendingUp } from "lucide-react"
import { viaModernIdentity } from "../deso-identity-modern"
import { getViaUsdRate, getViaUsdServerRate, subscribeViaUsdRate } from "../via-live-rates"
import { readViaLocalSettings, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"
import PublicAccountLabel from "../public-account-label"
import { useViaIdentitySession } from "../use-via-identity-session"

const RECIPIENT_COPY: Record<ViaLanguage, { recipient: string; show: string; previous: string }> = {
  Dutch: { recipient: "Ontvanger", show: "Toon ontvanger", previous: "Al gegeven op DeSo" },
  English: { recipient: "Recipient", show: "Show recipient", previous: "Already given on DeSo" },
  French: { recipient: "Destinataire", show: "Afficher le destinataire", previous: "Déjà donné sur DeSo" },
  Spanish: { recipient: "Destinatario", show: "Mostrar destinatario", previous: "Ya enviado en DeSo" },
  Chinese: { recipient: "收件人", show: "显示收件人", previous: "已在 DeSo 赠送" },
  Hindi: { recipient: "प्राप्तकर्ता", show: "प्राप्तकर्ता दिखाएँ", previous: "DeSo पर पहले दिया गया" },
}

type Props = { postHash: string; receiverPublicKey: string; initialCount: number; variant?: "default" | "icon" }
const diamondValues = Object.entries(DIAMOND_LEVEL_MAP).map(([level, nanos]) => ({ level: Number(level), nanos }))



export default function DiamondButton({ postHash, receiverPublicKey, initialCount, variant = "default" }: Props) {
  const [count, setCount] = useState(initialCount)
  useEffect(() => setCount(initialCount), [initialCount])
  const [menuOpen, setMenuOpen] = useState(false)
  const [status, setStatus] = useState<"idle" | "preparing" | "submitting" | "done" | "error">("idle")
  const [message, setMessage] = useState("")
  const desoUsd = useSyncExternalStore(subscribeViaUsdRate, getViaUsdRate, getViaUsdServerRate)
  const [recipientOpen, setRecipientOpen] = useState(false)
  const reader = useViaIdentitySession()?.publicKey
  const ownPost = reader === receiverPublicKey
  const [previousDiamond, setPreviousDiamond] = useState<{ reader: string; hash: string; level: number } | null>(null)
  const previousLevel = previousDiamond?.reader === reader && previousDiamond?.hash === postHash ? previousDiamond.level : null

  useEffect(() => {
    if (!menuOpen) return
    const controller = new AbortController()
    setPreviousDiamond(null)
    void getSinglePost({ PostHashHex: postHash, ReaderPublicKeyBase58Check: reader ?? "", FetchParents: false, CommentLimit: 0, CommentOffset: 0 })
      .then(({ PostFound: post }) => {
        if (controller.signal.aborted || post?.PostHashHex !== postHash) return
        const latestCount = post.DiamondCount
        const latestLevel = post.PostEntryReaderState?.DiamondLevelBestowed
        if (reader && typeof latestLevel === "number" && Number.isSafeInteger(latestLevel) && latestLevel >= 0) {
          setPreviousDiamond({ reader, hash: postHash, level: latestLevel })
        }
        if (Number.isSafeInteger(latestCount) && latestCount >= 0) setCount(latestCount)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [menuOpen, postHash, reader])


  function diamondUsd(nanos: number) {
    if (!Number.isFinite(nanos) || !desoUsd) return null
    const usd = (nanos / 1_000_000_000) * desoUsd
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: usd < 1 ? 2 : 0, maximumFractionDigits: usd < 1 ? 2 : 0 }).format(Math.max(0.01, usd))
  }

  function changeMenu(open: boolean) {
    setMenuOpen(open)
    setRecipientOpen(false)
  }

  const busy = status === "preparing" || status === "submitting"
  const [earnings, setEarnings] = useState<number[] | "error" | null>(null)
  async function loadEarnings() {
    setEarnings(null)
    try {
      const levels: number[] = []
      const limit = 100
      const seen = new Set<string>()
      for (let offset = 0; ; offset += limit) {
        const data = await getDiamondsForPost({ PostHashHex: postHash, Offset: offset, Limit: limit })
        const senders = data.DiamondSenders ?? []
        const page = senders.map(sender => sender.DiamondLevel)
        if (!page.every(level => Number.isSafeInteger(level) && level > 0)) throw new Error("Invalid DeSo diamond levels")
        const signature = JSON.stringify(senders)
        if (seen.has(signature) && senders.length) throw new Error("DeSo diamond pagination stalled")
        seen.add(signature)
        levels.push(...page)
        if (senders.length < limit) break
      }
      setEarnings(levels)
    } catch {
      setEarnings("error")
    }
  }

  const earningsNanos = Array.isArray(earnings)
    ? earnings.reduce((total, level) => total + (diamondValues?.find(option => option.level === level)?.nanos ?? NaN), 0)
    : NaN
  const earningsLabel = earningsNanos === 0 ? "$0" : Number.isSafeInteger(earningsNanos)
    ? diamondUsd(earningsNanos) ?? (earningsNanos / 1_000_000_000) + " DESO" : null

  const [language, setLanguage] = useState<ViaLanguage>("English")
  useEffect(() => {
    if (!menuOpen) return
    const sync = () => setLanguage(readViaLocalSettings().interfaceLanguage)
    sync()
    window.addEventListener(VIA_SETTINGS_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(VIA_SETTINGS_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [menuOpen])
  const recipientCopy = RECIPIENT_COPY[language]

  const sendLock = useRef(false)
  async function prepare(chosenLevel: number) {
    if (sendLock.current || (previousLevel !== null && chosenLevel <= previousLevel) || !diamondValues?.some(item => item.level === chosenLevel)) return
    sendLock.current = true
    let sent = false, accepted = false
    try {
      const session = (await identity.snapshot()).currentUser
      if (!session) throw new Error("DESO_LOGIN_REQUIRED")
        setStatus("preparing"); setMessage("")
        sent = true
        setStatus("submitting")
        await sendDiamonds({
            SenderPublicKeyBase58Check: session.publicKey,
            ReceiverPublicKeyBase58Check: receiverPublicKey,
            DiamondPostHashHex: postHash,
            DiamondLevel: chosenLevel,
            TransactionFees: [],
          }, { localConstruction: false })
        accepted = true
        setEarnings(null)
        changeMenu(false)
        setMessage("")

        for (const delay of [0, 750, 1500, 3000]) {
          if (delay) await new Promise(resolve => window.setTimeout(resolve, delay))
          if ((await identity.snapshot()).currentUser?.publicKey !== session.publicKey) break
          try {
            const { PostFound: post } = await getSinglePost({ PostHashHex: postHash, ReaderPublicKeyBase58Check: session.publicKey, FetchParents: false, CommentLimit: 0, CommentOffset: 0 })
            const confirmedLevel = post?.PostEntryReaderState?.DiamondLevelBestowed
            const confirmedCount = post?.DiamondCount
            if ((await identity.snapshot()).currentUser?.publicKey !== session.publicKey || post?.PostHashHex !== postHash || typeof confirmedLevel !== "number" || !Number.isSafeInteger(confirmedLevel) || confirmedLevel < chosenLevel) continue
            setPreviousDiamond({ reader: session.publicKey, hash: postHash, level: confirmedLevel })
            if (typeof confirmedCount === "number" && Number.isSafeInteger(confirmedCount) && confirmedCount >= 0) setCount(confirmedCount)
            setStatus("done")
            setMessage("")
            try { diamondLeafRain() } catch {}

            return
          } catch { /* Retry the read only. */ }
        }
        setStatus("done")
        setMessage("DeSo heeft de transactie ontvangen. De diamant is nog niet zichtbaar. Controleer later opnieuw.")
    } catch (error) {
      setStatus(accepted ? "done" : "error")
      setMessage(accepted ? "DeSo received the Diamond. Check DeSo for its current status." : sent ? "The Diamond outcome is uncertain. Do not resend; check DeSo." : error instanceof Error && error.message === "DESO_IDENTITY_NO_RESPONSE" ? "DeSo Identity reageert niet. Er is vanuit VIA geen diamant verzonden. Controleer de DeSo-machtiging voordat je opnieuw probeert." : error instanceof Error ? error.message : "Diamond preparation stopped. Nothing was submitted.")
    } finally {
      sendLock.current = false
    }
  }

  return <>
    <Popover.Root open={menuOpen} onOpenChange={changeMenu}>
      <Popover.Trigger type="button" title="Diamanten" aria-label={"Diamanten · " + count}
        className="inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full border border-zinc-800 px-2 text-xs text-zinc-300 hover:border-[#8fd4a9] data-[popup-open]:border-[#8fd4a9] data-[popup-open]:bg-[#285f40]">
        <Gem className="size-4" aria-hidden="true" />
        <span>{count}{variant === "default" ? " Diamanten" : ""}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={6} collisionPadding={8} className="z-50">
          <Popover.Popup aria-label="Diamant geven" className="w-max max-w-[calc(100vw-1rem)] rounded-2xl border border-[#376047] bg-[#0d1c14] p-1.5 text-zinc-100 shadow-xl">
            {recipientOpen ? (
              <div className="mb-1 flex flex-wrap items-center gap-x-1 px-1 text-xs">
                <span>{recipientCopy.recipient}</span>
                <PublicAccountLabel key={receiverPublicKey} publicKey={receiverPublicKey} />
                {previousLevel ? <span className="text-zinc-400">· {recipientCopy.previous} · {previousLevel}</span> : null}
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-0.5">
              {ownPost ? (
                <span className="px-2 py-1 text-xs text-zinc-300">
                  {language === "Dutch" ? "Je kunt geen diamant aan je eigen bericht geven." : "You can’t give a Diamond to your own post."}
                </span>
              ) : diamondValues.map(({ level, nanos }) => {
                const price = diamondUsd(nanos) ?? `L${level}`
                return (
                  <button key={level} type="button" disabled={busy || (previousLevel !== null && level <= previousLevel)}
                    onClick={() => void prepare(level)} aria-label={"Verstuur diamantniveau " + level + " · " + price}
                    className="flex min-h-11 min-w-8 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 text-[#a8e5bd] hover:bg-[#285f40] hover:text-white disabled:opacity-40">
                    <span className="rounded-full bg-[#234131] px-0.5 text-[10px] leading-3 text-white">{price}</span>
                    <Gem className="size-5" aria-hidden="true" />
                  </button>
                )
              })}
              <button type="button" aria-label={recipientCopy.show} title={recipientCopy.show} aria-expanded={recipientOpen}
                onClick={() => setRecipientOpen((open) => !open)}
                className="flex min-h-11 min-w-8 items-center justify-center rounded-lg text-[#a8e5bd] hover:bg-[#285f40]">
                <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full border border-current text-xs font-semibold">i</span>
              </button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
    {variant === "icon" ? (
      <Popover.Root onOpenChange={open => { if (open) void loadEarnings() }}>
        <Popover.Trigger type="button" aria-label="Diamantopbrengst van dit bericht" title="Diamantopbrengst van dit bericht"
          className="inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full border border-zinc-800 px-2 text-xs text-zinc-300 hover:border-[#8fd4a9]">
          <TrendingUp className="size-4" aria-hidden="true" />{earningsLabel ?? (count === 0 ? "$0" : null)}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="top" sideOffset={6} collisionPadding={8} className="z-50">
            <Popover.Popup aria-label="Diamantopbrengst" className="max-w-[calc(100vw-1rem)] rounded-xl border border-[#376047] bg-[#0d1c14] px-3 py-2 text-xs text-zinc-100 shadow-xl">
              <div className="flex flex-wrap items-center gap-1">
                <PublicAccountLabel key={receiverPublicKey} publicKey={receiverPublicKey} />
                <span role="status">{earnings === null
                  ? "· Opbrengst laden…" : earningsLabel ? "· Geschatte diamantopbrengst " + earningsLabel : "· Opbrengst niet beschikbaar"}</span>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    ) : null}

    {message ? <span className="order-last w-full basis-full text-xs text-amber-200" role="status">{message}</span> : null}
  </>
}

function diamondLeafRain(){if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const layer=document.createElement('div');layer.setAttribute('aria-hidden','true');layer.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:90';document.body.appendChild(layer);window.setTimeout(()=>layer.remove(),8000);for(let i=0;i<500;i++){const leaf=document.createElement('img');leaf.src='/via-leaf.svg';leaf.alt='';const drift=5+Math.random()*12,dir=i%2?1:-1,spin=Math.random()*360;leaf.style.cssText=`position:absolute;top:-12%;left:${Math.random()*100}%;width:36px;height:34px;object-fit:contain;opacity:0`;layer.appendChild(leaf);leaf.animate([{transform:`translate(0,-10vh) rotate(${spin}deg)`,opacity:1},{transform:`translate(${dir*drift}vw,22vh) rotate(${spin+65}deg)`,opacity:1},{transform:`translate(${-dir*drift}vw,53vh) rotate(${spin-45}deg)`,opacity:1},{transform:`translate(${dir*drift*.7}vw,85vh) rotate(${spin+100}deg)`,opacity:1},{transform:`translate(0,125vh) rotate(${spin+180}deg)`,opacity:0}],{duration:3250+Math.random()*1250,delay:i*6,easing:'linear',fill:'forwards'});}}
