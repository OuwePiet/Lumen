"use client"
import {useUI} from "../via-ui"

import Link from "next/link"
import MintFlow from "../studio/mint-flow"
import type { ReactNode } from "react"
import { useEffect, useState } from "react"
import { readViaLocalSettings, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

type HubCopy = {
  kicker: string
  title: string
  intro: string
  mint: string
  myNfts: string
  creatorsMarket: string
  navLabel: string
}

const COPY: Partial<Record<ViaLanguage | "Hindi", HubCopy>> = {
  Dutch: { kicker: "VIA-deeds", title: "NFT's, eenvoudig bij elkaar", intro: "Digitale eigendomsbewijzen & NFT's op DeSo. Maak NFT's, beheer je collectie of ontdek werk van makers.", mint: "Creëren", myNfts: "Mijn NFT's", creatorsMarket: "Makers & Handel", navLabel: "VIA-deeds hoofdingangen" },
  English: { kicker: "VIA-deeds", title: "NFTs, kept simple", intro: "Digital ownership records & NFTs on DeSo. Mint your work, manage your NFTs or discover work from creators.", mint: "Mint", myNfts: "My NFTs", creatorsMarket: "Creators & Market", navLabel: "VIA-deeds main sections" },
  French: { kicker: "VIA-deeds", title: "Les NFT, simplement", intro: "Mintez votre travail, gérez vos NFT ou découvrez les créations d'autres artistes.", mint: "Minter", myNfts: "Mes NFT", creatorsMarket: "Créateurs & Marché", navLabel: "Sections principales VIA-deeds" },
  Spanish: { kicker: "VIA-deeds", title: "NFT, de forma sencilla", intro: "Mintea tu obra, gestiona tus NFT o descubre el trabajo de otros creadores.", mint: "Mintear", myNfts: "Mis NFT", creatorsMarket: "Creadores & Mercado", navLabel: "Secciones principales VIA-deeds" },
  Chinese: { kicker: "VIA-deeds", title: "简单清晰的 NFT", intro: "铸造作品、管理自己的 NFT，或发现创作者的作品。", mint: "铸造", myNfts: "我的 NFT", creatorsMarket: "创作者与市场", navLabel: "VIA-deeds 主入口" },
  Hindi: { kicker: "VIA-deeds", title: "NFT, सरल और साफ़", intro: "अपना काम mint करें, अपने NFT संभालें या creators का काम खोजें।", mint: "Mint", myNfts: "मेरे NFT", creatorsMarket: "Creators & Market", navLabel: "VIA-deeds मुख्य सेक्शन" },
}

const hubLink = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 38,
  padding: "8px 16px",
  flexShrink: 0,
  whiteSpace: "nowrap",
  justifyContent: "center",
  border: "1px solid var(--via-border)",
  borderRadius: "var(--via-radius-button)",
  color: "#b9e8c9",
  background: "var(--via-surface)",
  textDecoration: "none",
  fontSize: 13,
  fontWeight: 700,
} as const

export default function CollectionHub({ children }: { children: ReactNode }) {
  const {ui,locale}=useUI()
  const [tab, setTab] = useState<"browse" | "mint">("browse")
  const [selectedCategory, setCategory] = useState("")
  const [language, setLanguage] = useState<ViaLanguage>("English")

  useEffect(() => {
    const sync = () => setLanguage(readViaLocalSettings().interfaceLanguage)
    sync()
    window.addEventListener(VIA_SETTINGS_EVENT, sync)
    return () => window.removeEventListener(VIA_SETTINGS_EVENT, sync)
  }, [])

  const t = COPY[language] ?? COPY.English!
  const categoryRows: Record<string,string> = {"fr":"Photographie|Art|Musique|Film et vidéo|Livres|3D & VR|Créations IA|Certificats|Billets d’accès|Collections|Cadeaux|Patrimoine","es":"Fotografía|Arte|Música|Cine y vídeo|Libros|3D & VR|Creaciones IA|Certificados|Entradas|Colecciones|Regalos|Patrimonio","zh":"摄影|艺术|音乐|电影与视频|书籍|3D & VR|AI 创作|证书|通行证|收藏|礼物|遗产","hi":"फ़ोटोग्राफ़ी|कला|संगीत|फ़िल्म और वीडियो|पुस्तकें|3D & VR|AI रचनाएँ|प्रमाणपत्र|प्रवेश पास|संग्रह|उपहार|विरासत","ta":"புகைப்படம்|கலை|இசை|திரைப்படம் & காணொளி|புத்தகங்கள்|3D & VR|AI படைப்புகள்|சான்றிதழ்கள்|நுழைவுச் சீட்டுகள்|தொகுப்புகள்|பரிசுகள்|பாரம்பரியம்","te":"ఫోటోగ్రఫీ|కళ|సంగీతం|చలనచిత్రం & వీడియో|పుస్తకాలు|3D & VR|AI సృష్టులు|ధృవపత్రాలు|ప్రవేశ పాసులు|సేకరణలు|బహుమతులు|వారసత్వం","bn":"ফটোগ্রাফি|শিল্প|সংগীত|চলচ্চিত্র ও ভিডিও|বই|3D & VR|AI সৃষ্টি|সনদ|প্রবেশপত্র|সংগ্রহ|উপহার|ঐতিহ্য","mr":"छायाचित्रण|कला|संगीत|चित्रपट व व्हिडिओ|पुस्तके|3D & VR|AI निर्मिती|प्रमाणपत्रे|प्रवेशपत्रे|संग्रह|भेटवस्तू|वारसा","gu":"ફોટોગ્રાફી|કલા|સંગીત|ફિલ્મ અને વિડિયો|પુસ્તકો|3D & VR|AI રચનાઓ|પ્રમાણપત્રો|પ્રવેશ પાસ|સંગ્રહો|ભેટો|વારસો","kn":"ಛಾಯಾಗ್ರಹಣ|ಕಲೆ|ಸಂಗೀತ|ಚಲನಚಿತ್ರ ಮತ್ತು ವಿಡಿಯೋ|ಪುಸ್ತಕಗಳು|3D & VR|AI ಸೃಷ್ಟಿಗಳು|ಪ್ರಮಾಣಪತ್ರಗಳು|ಪ್ರವೇಶ ಪತ್ರಗಳು|ಸಂಗ್ರಹಗಳು|ಉಡುಗೊರೆಗಳು|ಪರಂಪರೆ","ml":"ഫോട്ടോഗ്രഫി|കല|സംഗീതം|സിനിമയും വീഡിയോയും|പുസ്തകങ്ങൾ|3D & VR|AI സൃഷ്ടികൾ|സർട്ടിഫിക്കറ്റുകൾ|പ്രവേശന പാസുകൾ|ശേഖരങ്ങൾ|സമ്മാനങ്ങൾ|പൈതൃകം","pa":"ਫੋਟੋਗ੍ਰਾਫੀ|ਕਲਾ|ਸੰਗੀਤ|ਫ਼ਿਲਮ ਅਤੇ ਵੀਡੀਓ|ਕਿਤਾਬਾਂ|3D & VR|AI ਰਚਨਾਵਾਂ|ਸਰਟੀਫਿਕੇਟ|ਦਾਖਲਾ ਪਾਸ|ਸੰਗ੍ਰਹਿ|ਤੋਹਫ਼ੇ|ਵਿਰਾਸਤ"}
  const categories = categoryRows[locale]?.split("|") ?? (language === "Dutch" ? ["Fotografie","Kunst","Muziek","Film & Video","Boeken","3D & VR","AI-creaties","Certificaten","Toegangsbewijzen","Collecties","Cadeaus","Erfgoed"] : ["Photography","Art","Music","Film & Video","Books","3D & VR","AI creations","Certificates","Access passes","Collections","Gifts","Heritage"])

  return (
    <section className="via-modern-panel via-collection-modern" style={{ maxWidth: 1480, margin: "0 auto", padding: "10px clamp(10px, 2vw, 20px) 0" }} aria-label={t.navLabel}>
      <div className="via-collection-hero" data-via-localized style={{ border: "1px solid var(--via-border)", borderRadius: "var(--via-radius-card)", background: "var(--via-bg)", backdropFilter: "blur(5px)", padding: 10 }}>
        <h1 style={{ display: "flex", alignItems: "center", gap: 2, margin: "0 0 4px", color: "#f1f6f3", fontSize: "clamp(20px,3vw,26px)", lineHeight: 1.08 }}><img src="/via-logo-menu-transparent.png" alt="VIA" style={{width:100,height:52,objectFit:"contain"}} />deeds</h1>
        <p style={{ margin: "0 0 8px", color: "#b3beb8", fontSize: 14, lineHeight: 1.55 }}>{t.intro}</p>
        {tab === "mint" && <div className="via-super-nft-categories" aria-label={language === "Dutch" ? "NFT-categorieen" : "NFT categories"}>
          {categories.filter((_,index)=>![8,10,11].includes(index)).map((category) => <button key={category} type="button" onClick={() => setCategory(category)} aria-pressed={category === selectedCategory} className="via-super-nft-category">{category}</button>)}
        </div>}
        <p style={{color:"#b3beb8",fontSize:13,margin:"10px 0"}}>{ui("terms")} — DeSo SDK 3.4.1</p>
        <nav className="via-collection-hub-nav" style={{ display: "flex", flexWrap: "wrap", gap: 6 }} aria-label={t.navLabel}>
          <button type="button" style={hubLink} aria-pressed={tab === "browse"} onClick={() => setTab("browse")}>{language === "Dutch" ? "NFT's" : "NFTs"}</button>
          <button type="button" style={{...hubLink, minWidth: 104}} aria-pressed={tab === "mint"} onClick={() => setTab("mint")}>{t.mint}</button>
          <a href="#collection-controls" onClick={() => setTab("browse")} style={hubLink}>{t.myNfts}</a>
          <Link href="/market" style={hubLink}>{t.creatorsMarket}</Link>
        </nav>
        <style>{`
          .via-super-nft-categories { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
          .via-collection-modern button[aria-pressed="true"] { background:#22c55e !important; color:#052e16 !important; border-color:#22c55e !important; }
          .via-collection-modern button[aria-pressed="false"] { background:var(--via-surface) !important; color:#b9e8c9 !important; border:1px solid rgba(143,212,169,.4) !important; }
          .via-super-nft-category { padding:12px 8px; border:1px solid rgba(143,212,169,.28); border-radius:10px; background:rgba(4,12,7,.72); color:#e3eae5; text-align:center; font-size:14px; }
          @media (max-width: 480px) { .via-super-nft-categories { grid-template-columns:repeat(2,minmax(0,1fr)); } }
          @media (max-width: 720px) {
            .via-collection-hub-nav { flex-wrap: nowrap !important; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
            .via-collection-hub-nav::-webkit-scrollbar { display: none; }
            .via-collection-hub-nav > a { flex: 0 0 auto; }
            .via-collection-hub-nav > a, .via-collection-hub-nav > button { min-height: 44px !important; flex: 0 0 auto; box-sizing: border-box; }
          }
        `}</style>
      </div>
    <div hidden={tab !== "mint"} className="mt-3"><MintFlow category={selectedCategory} /></div><div hidden={tab !== "browse"}>{children}</div>
    </section>
  )
}
