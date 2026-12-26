"use client"

import Link from "next/link"
import { viaModernIdentity } from "../deso-identity-modern"
import { useNftRecoveryAccount } from "../use-nft-recovery-account"
import { useEffect, useState } from "react"
import { readViaLocalSettings, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

const CLOUDFLARE_R2_URL = "https://www.cloudflare.com/products/r2/"
const CLOUDFLARE_R2_PRICING_URL = "https://developers.cloudflare.com/r2/pricing/"

type Copy = {
  kicker: string
  title: string
  intro: string
  visitorTitle: string
  visitorText: string
  visitorAction: string
  communityTitle: string
  communityText: string
  communityAction: string
  priceTitle: string
  free: string
  paid: string
  egress: string
  operations: string
  note: string
  providerAction: string
  back: string
}

const copy: Record<ViaLanguage | "Hindi", Copy> = {
  Dutch: {
    kicker: "VIA ┬À EXTERNE OPSLAG",
    title: "Opslag zonder eigen VIA-server",
    intro: "Voor grote bestanden, media, documenten, archieven en collecties gebruikt VIA externe opslag. Je bestand staat bij de gekozen opslagprovider; VIA presenteert zichzelf niet als opslagprovider.",
    visitorTitle: "Voor bezoekers",
    visitorText: "Heb je alleen betrouwbare externe opslag nodig? Open de externe opslagprovider rechtstreeks. Je hebt daarvoor geen DeSo-account nodig.",
    visitorAction: "Open externe opslag",
    communityTitle: "Voor communityleden",
    communityText: "Gebruik dezelfde externe opslag voor creatorbestanden, media en archieven. Voor VIA-creatorwerk ga je daarna verder in Studio; on-chain handelingen blijven via DeSo Identity lopen.",
    communityAction: "Ga naar VIA Studio",
    priceTitle: "Actuele R2-basisprijs",
    free: "10 GB-maand inbegrepen per maand",
    paid: "$0,015 per GB-maand boven de gratis opslag",
    egress: "Internet-egress: gratis",
    operations: "Upload-, lees- en lijstbewerkingen kunnen apart worden berekend door de provider.",
    note: "De provider toont altijd de actuele prijs en voorwaarden. VIA slaat hier geen eigen kopie van je bestand op.",
    providerAction: "Bekijk actuele providerprijzen",
    back: "Terug naar VIA",
  },
  English: {
    kicker: "VIA ┬À EXTERNAL STORAGE",
    title: "Storage without a VIA-owned server",
    intro: "For large files, media, documents, archives and collections, VIA uses external storage. Your file remains with the selected storage provider; VIA does not present itself as the storage provider.",
    visitorTitle: "For visitors",
    visitorText: "Only need reliable external storage? Open the external storage provider directly. A DeSo account is not required.",
    visitorAction: "Open external storage",
    communityTitle: "For community members",
    communityText: "Use the same external storage for creator files, media and archives. For VIA creator work, continue in Studio afterwards; on-chain actions still use DeSo Identity.",
    communityAction: "Go to VIA Studio",
    priceTitle: "Current R2 base pricing",
    free: "10 GB-month included each month",
    paid: "$0.015 per GB-month above included storage",
    egress: "Internet egress: free",
    operations: "Upload, read and list operations may be billed separately by the provider.",
    note: "The provider always shows the current price and terms. VIA does not keep its own copy of your file here.",
    providerAction: "View current provider pricing",
    back: "Back to VIA",
  },
  French: {
    kicker: "VIA ┬À STOCKAGE EXTERNE",
    title: "Stockage sans serveur VIA propre",
    intro: "Pour les fichiers volumineux, m├®dias, documents, archives et collections, VIA utilise un stockage externe. Votre fichier reste chez le fournisseur choisi; VIA n'agit pas comme fournisseur de stockage.",
    visitorTitle: "Pour les visiteurs",
    visitorText: "Besoin uniquement d'un stockage externe fiable? Ouvrez directement le fournisseur. Aucun compte DeSo n'est requis.",
    visitorAction: "Ouvrir le stockage externe",
    communityTitle: "Pour les membres de la communaut├®",
    communityText: "Utilisez le m├¬me stockage externe pour vos fichiers cr├®ateur, m├®dias et archives. Pour le travail cr├®ateur VIA, poursuivez ensuite dans Studio; les actions on-chain restent via DeSo Identity.",
    communityAction: "Ouvrir VIA Studio",
    priceTitle: "Tarif de base R2 actuel",
    free: "10 GB-mois inclus chaque mois",
    paid: "$0,015 par GB-mois au-del├á du stockage inclus",
    egress: "Egress Internet: gratuit",
    operations: "Les op├®rations d'upload, lecture et liste peuvent ├¬tre factur├®es s├®par├®ment par le fournisseur.",
    note: "Le fournisseur affiche toujours le prix et les conditions en vigueur. VIA ne conserve pas sa propre copie du fichier ici.",
    providerAction: "Voir les tarifs actuels",
    back: "Retour ├á VIA",
  },
  Spanish: {
    kicker: "VIA ┬À ALMACENAMIENTO EXTERNO",
    title: "Almacenamiento sin servidor propio de VIA",
    intro: "Para archivos grandes, medios, documentos, archivos y colecciones, VIA utiliza almacenamiento externo. Tu archivo permanece con el proveedor elegido; VIA no act├║a como proveedor de almacenamiento.",
    visitorTitle: "Para visitantes",
    visitorText: "┬┐Solo necesitas almacenamiento externo fiable? Abre directamente el proveedor. No necesitas una cuenta DeSo.",
    visitorAction: "Abrir almacenamiento externo",
    communityTitle: "Para miembros de la comunidad",
    communityText: "Usa el mismo almacenamiento externo para archivos de creador, medios y archivos. Para trabajo de creador en VIA, contin├║a despu├®s en Studio; las acciones on-chain siguen usando DeSo Identity.",
    communityAction: "Ir a VIA Studio",
    priceTitle: "Precio base actual de R2",
    free: "10 GB-mes incluidos cada mes",
    paid: "$0,015 por GB-mes por encima del almacenamiento incluido",
    egress: "Egress a Internet: gratis",
    operations: "Las operaciones de subida, lectura y listado pueden cobrarse aparte por el proveedor.",
    note: "El proveedor siempre muestra el precio y las condiciones actuales. VIA no conserva aqu├¡ una copia propia del archivo.",
    providerAction: "Ver precios actuales del proveedor",
    back: "Volver a VIA",
  },
  Hindi: {
    kicker: "VIA ┬À Óñ¼Óñ¥Óñ╣Óñ░ÓÑÇ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£",
    title: "VIA ÓñòÓÑç ÓñàÓñ¬Óñ¿ÓÑç Óñ©Óñ░ÓÑìÓñÁÓñ░ ÓñòÓÑç Óñ¼Óñ┐Óñ¿Óñ¥ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£",
    intro: "Óñ¼ÓñíÓñ╝ÓÑÇ Óñ½Óñ¥ÓñçÓñ▓ÓÑïÓñé, Óñ«ÓÑÇÓñíÓñ┐Óñ»Óñ¥, ÓñªÓñ©ÓÑìÓññÓñ¥ÓñÁÓÑçÓñ£Óñ╝ÓÑïÓñé, ÓñàÓñ¡Óñ┐Óñ▓ÓÑçÓñûÓÑïÓñé ÓñöÓñ░ Óñ©ÓñéÓñùÓÑìÓñ░Óñ╣ÓÑïÓñé ÓñòÓÑç Óñ▓Óñ┐ÓñÅ VIA Óñ¼Óñ¥Óñ╣Óñ░ÓÑÇ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ ÓñòÓñ¥ ÓñëÓñ¬Óñ»ÓÑïÓñù ÓñòÓñ░ÓññÓñ¥ Óñ╣ÓÑêÓÑñ ÓñåÓñ¬ÓñòÓÑÇ Óñ½Óñ¥ÓñçÓñ▓ ÓñÜÓÑüÓñ¿ÓÑç ÓñùÓñÅ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ Óñ¬ÓÑìÓñ░ÓñªÓñ¥ÓññÓñ¥ ÓñòÓÑç Óñ¬Óñ¥Óñ© Óñ░Óñ╣ÓññÓÑÇ Óñ╣ÓÑê; VIA Óñ©ÓÑìÓñÁÓñ»Óñé ÓñòÓÑï Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ Óñ¬ÓÑìÓñ░ÓñªÓñ¥ÓññÓñ¥ ÓñòÓÑç Óñ░ÓÑéÓñ¬ Óñ«ÓÑçÓñé Óñ¬ÓÑìÓñ░Óñ©ÓÑìÓññÓÑüÓññ Óñ¿Óñ╣ÓÑÇÓñé ÓñòÓñ░ÓññÓñ¥ÓÑñ",
    visitorTitle: "ÓñÁÓñ┐Óñ£Óñ╝Óñ┐ÓñƒÓñ░ÓÑìÓñ© ÓñòÓÑç Óñ▓Óñ┐ÓñÅ",
    visitorText: "ÓñòÓÑçÓñÁÓñ▓ Óñ¡Óñ░ÓÑïÓñ©ÓÑçÓñ«ÓñéÓñª Óñ¼Óñ¥Óñ╣Óñ░ÓÑÇ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ ÓñÜÓñ¥Óñ╣Óñ┐ÓñÅ? Óñ¼Óñ¥Óñ╣Óñ░ÓÑÇ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ Óñ¬ÓÑìÓñ░ÓñªÓñ¥ÓññÓñ¥ ÓñòÓÑï Óñ©ÓÑÇÓñºÓÑç ÓñûÓÑïÓñ▓ÓÑçÓñéÓÑñ ÓñçÓñ©ÓñòÓÑç Óñ▓Óñ┐ÓñÅ DeSo ÓñàÓñòÓñ¥ÓñëÓñéÓñƒ ÓñåÓñÁÓñÂÓÑìÓñ»Óñò Óñ¿Óñ╣ÓÑÇÓñé Óñ╣ÓÑêÓÑñ",
    visitorAction: "Óñ¼Óñ¥Óñ╣Óñ░ÓÑÇ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ ÓñûÓÑïÓñ▓ÓÑçÓñé",
    communityTitle: "ÓñòÓñ«ÓÑìÓñ»ÓÑüÓñ¿Óñ┐ÓñƒÓÑÇ Óñ©ÓñªÓñ©ÓÑìÓñ»ÓÑïÓñé ÓñòÓÑç Óñ▓Óñ┐ÓñÅ",
    communityText: "ÓñòÓÑìÓñ░Óñ┐ÓñÅÓñƒÓñ░ Óñ½Óñ¥ÓñçÓñ▓ÓÑïÓñé, Óñ«ÓÑÇÓñíÓñ┐Óñ»Óñ¥ ÓñöÓñ░ ÓñàÓñ¡Óñ┐Óñ▓ÓÑçÓñûÓÑïÓñé ÓñòÓÑç Óñ▓Óñ┐ÓñÅ ÓñëÓñ©ÓÑÇ Óñ¼Óñ¥Óñ╣Óñ░ÓÑÇ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ ÓñòÓñ¥ ÓñëÓñ¬Óñ»ÓÑïÓñù ÓñòÓñ░ÓÑçÓñéÓÑñ VIA ÓñòÓÑìÓñ░Óñ┐ÓñÅÓñƒÓñ░ ÓñòÓñ¥Óñ░ÓÑìÓñ» ÓñòÓÑç Óñ▓Óñ┐ÓñÅ ÓñçÓñ©ÓñòÓÑç Óñ¼Óñ¥Óñª Studio Óñ«ÓÑçÓñé Óñ£Óñ¥ÓñÅÓñü; on-chain ÓñòÓñ¥Óñ░ÓÑìÓñ» DeSo Identity ÓñòÓÑç Óñ«Óñ¥ÓñºÓÑìÓñ»Óñ« Óñ©ÓÑç Óñ╣ÓÑÇ Óñ╣ÓÑïÓññÓÑç Óñ╣ÓÑêÓñéÓÑñ",
    communityAction: "VIA Studio Óñ¬Óñ░ Óñ£Óñ¥ÓñÅÓñü",
    priceTitle: "Óñ«ÓÑîÓñ£ÓÑéÓñªÓñ¥ R2 ÓñåÓñºÓñ¥Óñ░ Óñ«ÓÑéÓñ▓ÓÑìÓñ»",
    free: "Óñ╣Óñ░ Óñ«Óñ╣ÓÑÇÓñ¿ÓÑç 10 GB-month ÓñÂÓñ¥Óñ«Óñ┐Óñ▓",
    paid: "ÓñÂÓñ¥Óñ«Óñ┐Óñ▓ Óñ©ÓÑìÓñƒÓÑïÓñ░ÓÑçÓñ£ Óñ©ÓÑç ÓñèÓñ¬Óñ░ $0.015 Óñ¬ÓÑìÓñ░ÓññÓñ┐ GB-month",
    egress: "Internet egress: Óñ¿Óñ┐ÓñâÓñÂÓÑüÓñ▓ÓÑìÓñò",
    operations: "Upload, read ÓñöÓñ░ list operations ÓñòÓÑç Óñ▓Óñ┐ÓñÅ Óñ¬ÓÑìÓñ░ÓñªÓñ¥ÓññÓñ¥ ÓñàÓñ▓Óñù ÓñÂÓÑüÓñ▓ÓÑìÓñò Óñ▓ÓÑç Óñ©ÓñòÓññÓñ¥ Óñ╣ÓÑêÓÑñ",
    note: "Óñ¬ÓÑìÓñ░ÓñªÓñ¥ÓññÓñ¥ Óñ╣Óñ«ÓÑçÓñÂÓñ¥ Óñ«ÓÑîÓñ£ÓÑéÓñªÓñ¥ ÓñòÓÑÇÓñ«Óññ ÓñöÓñ░ ÓñÂÓñ░ÓÑìÓññÓÑçÓñé ÓñªÓñ┐ÓñûÓñ¥ÓññÓñ¥ Óñ╣ÓÑêÓÑñ VIA Óñ»Óñ╣Óñ¥Óñü ÓñåÓñ¬ÓñòÓÑÇ Óñ½Óñ¥ÓñçÓñ▓ ÓñòÓÑÇ ÓñàÓñ¬Óñ¿ÓÑÇ ÓñòÓÑëÓñ¬ÓÑÇ Óñ¿Óñ╣ÓÑÇÓñé Óñ░ÓñûÓññÓñ¥ÓÑñ",
    providerAction: "Óñ«ÓÑîÓñ£ÓÑéÓñªÓñ¥ Óñ¬ÓÑìÓñ░ÓñªÓñ¥ÓññÓñ¥ Óñ«ÓÑéÓñ▓ÓÑìÓñ» ÓñªÓÑçÓñûÓÑçÓñé",
    back: "VIA Óñ¬Óñ░ ÓñÁÓñ¥Óñ¬Óñ© Óñ£Óñ¥ÓñÅÓñü",
  },
  Chinese: {
    kicker: "VIA ┬À ÕñûÚâ¿Õ¡ÿÕé¿",
    title: "µùáÚ£Ç VIA Þç¬Õ╗║µ£ìÕèíÕÖ¿þÜäÕ¡ÿÕé¿",
    intro: "Õ»╣õ║ÄÕñºÕ×ïµûçõ╗ÂÒÇüÕ¬Æõ¢ôÒÇüµûçµíúÒÇüµíúµíêÕÆîµöÂÞùÅ´╝îVIA õ¢┐þö¿ÕñûÚâ¿Õ¡ÿÕé¿ÒÇéµûçõ╗Âõ┐ØÕ¡ÿÕ£¿µëÇÚÇëÕ¡ÿÕé¿µÅÉõ¥øÕòåÕñä´╝øVIA µ£¼Þ║½õ©ìõ¢£õ©║Õ¡ÿÕé¿µÅÉõ¥øÕòåÒÇé",
    visitorTitle: "Þ«┐Õ«ó",
    visitorText: "Õªéµ×£õ¢áÕÅ¬Ú£ÇÞªüÕÅ»ÚØáþÜäÕñûÚâ¿Õ¡ÿÕé¿´╝îÕÅ»õ╗Ñþø┤µÄÑµëôÕ╝ÇÕñûÚâ¿Õ¡ÿÕé¿µÅÉõ¥øÕòå´╝îµùáÚ£Ç DeSo Þ┤ªµêÀÒÇé",
    visitorAction: "µëôÕ╝ÇÕñûÚâ¿Õ¡ÿÕé¿",
    communityTitle: "þñ¥Õî║µêÉÕæÿ",
    communityText: "ÕÉîµáÀþÜäÕñûÚâ¿Õ¡ÿÕé¿ÕÅ»þö¿õ║ÄÕêøõ¢£ÞÇàµûçõ╗ÂÒÇüÕ¬Æõ¢ôÕÆîµíúµíêÒÇéVIA Õêøõ¢£ÞÇàÕÀÑõ¢£ÕÅ»ÚÜÅÕÉÄÞ┐øÕàÑ Studio´╝øÚô¥õ©èµôìõ¢£õ╗ìÚÇÜÞ┐ç DeSo Identity Õ«îµêÉÒÇé",
    communityAction: "Þ┐øÕàÑ VIA Studio",
    priceTitle: "Õ¢ôÕëì R2 Õƒ║þíÇõ╗Àµá╝",
    free: "µ»Åµ£êÕîàÕÉ½ 10 GB-month",
    paid: "ÞÂàÕç║ÕàìÞ┤╣ÚóØÕ║ªÕÉÄµ»Å GB-month $0.015",
    egress: "õ║ÆÞüöþ¢æÕç║ÕÅúµÁüÚçÅ´╝ÜÕàìÞ┤╣",
    operations: "õ©èõ╝áÒÇüÞ»╗ÕÅûÕÆîÕêùÕç║µôìõ¢£ÕÅ»Þâ¢þö▒µÅÉõ¥øÕòåÕìòþï¼Þ«íÞ┤╣ÒÇé",
    note: "µÅÉõ¥øÕòåÕºïþ╗êµÿ¥þñ║Õ¢ôÕëìõ╗Àµá╝ÕÆîµØíµ¼¥ÒÇéVIA õ©ìÕ£¿µ¡ñõ┐ØÕ¡ÿõ¢áþÜäµûçõ╗ÂÕë»µ£¼ÒÇé",
    providerAction: "µƒÑþ£ïÕ¢ôÕëìµÅÉõ¥øÕòåõ╗Àµá╝",
    back: "Þ┐öÕø× VIA",
  },
}

const primary = "inline-flex min-h-11 items-center justify-center rounded-[12px] border border-[#8fd4a9]/50 bg-[#0c1711]/40 px-4 py-2 text-sm font-semibold text-[#9adbb2] transition hover:border-[#8fd4a9]/75 hover:bg-[#0c1711]/65"
const secondary = "inline-flex min-h-11 items-center justify-center rounded-[12px] border border-zinc-700/80 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:border-[#8fd4a9]/45 hover:text-[#9adbb2]"

export default function StoragePage() {
  const [language, setLanguage] = useState<ViaLanguage | "Hindi">("English")

  useEffect(() => {
    const refresh = () => setLanguage(readViaLocalSettings().interfaceLanguage)
    refresh()
    window.addEventListener(VIA_SETTINGS_EVENT, refresh)
    return () => window.removeEventListener(VIA_SETTINGS_EVENT, refresh)
  }, [])

  const { activePublicKey } = useNftRecoveryAccount()
  const [approvedKey,setApprovedKey] = useState<string|null>(null)
  useEffect(() => {
    setApprovedKey(null)
    if (!activePublicKey) return
    const controller = new AbortController()
    void (async () => {
      try {
        const jwt = await viaModernIdentity.jwt()
        const r = await fetch("/api/via/recovery-access",{method:"POST",headers:{"authorization":"Bearer "+jwt,"x-via-public-key":activePublicKey},cache:"no-store",signal:controller.signal})
        if (r.ok && !controller.signal.aborted) setApprovedKey(activePublicKey)
      } catch {}
    })()
    return () => controller.abort()
  },[activePublicKey])
  const recoveryVisible = !!activePublicKey && approvedKey === activePublicKey
  const t = copy[language]

  return (
    <main className="min-h-screen bg-[#050807] px-5 py-8 text-zinc-100 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]">{t.kicker}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.25rem]">{t.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">{t.intro}</p>
          </div>
          <Link href="/" className={secondary}>{t.back}</Link>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <article className="rounded-[14px] border border-zinc-800/80 bg-zinc-950/55 p-5 sm:p-6">
            <h2 className="text-xl font-medium">{t.visitorTitle}</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{t.visitorText}</p>
            <a href={CLOUDFLARE_R2_URL} target="_blank" rel="noreferrer" className={`${primary} mt-5`}>{t.visitorAction}</a>
          </article>

          <article className="rounded-[14px] border border-zinc-800/80 bg-zinc-950/55 p-5 sm:p-6">
            <h2 className="text-xl font-medium">{t.communityTitle}</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{t.communityText}</p>
            <Link href="/studio" className={`${primary} mt-5`}>{t.communityAction}</Link>
          </article>
          {false && recoveryVisible && <article className="rounded-[14px] border border-zinc-800/80 bg-zinc-950/55 p-5 sm:p-6">
            <h2 className="text-xl font-medium">VIA Recovery</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{({Dutch:"Haal digitale bestanden terug en stel ze veilig op je eigen apparaat. Log in via VIA.",English:"Recover digital files and save them on your own device. Sign in through VIA.",French:"Recuperez vos fichiers numeriques sur votre appareil. Connectez-vous via VIA.",Spanish:"Recupera archivos digitales en tu dispositivo. Inicia sesion mediante VIA.",Hindi:"Recover digital files on your device. Sign in through VIA.",Chinese:"Recover digital files on your device. Sign in through VIA."})[language]}</p>
            <Link href="/nft-recovery-proef" className={`${primary} mt-5`}>{language==="Dutch"?"Open VIA Recovery":"VIA Recovery"}</Link>
          </article>}
        </section>

        <section className="mt-4 rounded-[14px] border border-[#8fd4a9]/20 bg-[#08110c]/55 p-5 sm:p-6">
          <h2 className="text-xl font-medium text-zinc-100">{t.priceTitle}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[t.free, t.paid, t.egress, t.operations].map((item) => (
              <div key={item} className="rounded-[11px] border border-zinc-800/80 bg-black/20 px-4 py-3 text-sm leading-6 text-zinc-300">{item}</div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-zinc-500">{t.note}</p>
          <a href={CLOUDFLARE_R2_PRICING_URL} target="_blank" rel="noreferrer" className={`${secondary} mt-4`}>{t.providerAction}</a>
        </section>
      </div>
    </main>
  )
}
