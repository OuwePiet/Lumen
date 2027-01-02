"use client"

import messages from "../via-ui-labels.json"
import { VIA_LANGUAGES } from "../via-local-settings"
import { interfaceCode, interfaceCodes } from "../via-ui"
import { useEffect } from "react"
import { VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

type Copy = {
  exact: Record<string, string>
  patterns: Array<[RegExp, (...parts: string[]) => string]>
}

const COPY: Record<ViaLanguage | "Hindi", Copy> = {
  English: { exact: {}, patterns: [] },
  Dutch: {
    exact: {
      "Following": "Volgend",
      "Hot": "Populair",
      "Recent": "Recent",
      "Choose social feed": "Kies berichtenoverzicht",
      "Account": "Account",
      "Geen actief DeSo-account": "Geen actief DeSo-account",
      "DeSo-account toevoegen": "DeSo-account toevoegen",
      "Uitloggen": "Uitloggen",
      "Sluiten": "Sluiten",
            "VIA Post Office": "VIA Postkantoor",
      "Post Office": "Postkantoor",
      "VIA Post Office shortcuts": "VIA Postkantoor snelkeuzes",
      "VIA Post Office feed": "VIA Postkantoor feed",
      "Write a post": "Schrijf een bericht",
      "Write, publish and follow DeSo posts in the VIA way.": "Schrijf, publiceer en volg DeSo-berichten op de VIA-manier.",
"Public DeSo conversation on VIA.": "Openbare DeSo-gesprekken op VIA.",
      "Social shortcuts": "Sociale snelkoppelingen",
      "Notifications": "Meldingen",
      "Saved": "Opgeslagen",
      "Create": "Maken",
      "Share a post": "Deel een bericht",
      "Edit your post": "Bewerk je bericht",
      "Feed": "Feed",
      "Posts": "Berichten",
      "Filter posts": "Filter berichten",
      "All": "Alles",
      "Image": "Afbeelding",
      "Video": "Video",
      "Public Hot feed": "Openbare Hot-feed",
      "Newest public DeSo posts": "Nieuwste openbare DeSo-berichten",
      "DeSo login required for Following": "DeSo-login vereist voor Volgend",
      "Open Following": "Open Volgend",
      "Open Hot": "Open Hot",
      "Open New": "Open Nieuw",
      "Loading…": "Laden…",
      "Choose a feed and load posts.": "Kies een feed en laad berichten.",
      "Hot is ready.": "Hot is klaar.",
      "Newest public DeSo posts are ready.": "De nieuwste openbare DeSo-berichten staan klaar.",
      "Log in with DeSo to open Following.": "Log in met DeSo om Volgend te openen.",
      "Following uses your active DeSo account.": "Volgend gebruikt je actieve DeSo-account.",
      "No posts found.": "Geen berichten gevonden.",
      "Posts are temporarily unavailable.": "Berichten zijn tijdelijk niet beschikbaar.",
      "No loaded posts match this filter.": "Geen geladen berichten passen bij dit filter.",
      "Media post": "Mediabericht",
      "Like": "Vind ik leuk",
      "Reply": "Reageren",
      "Repost": "Repost",
      "Diamond": "Diamond",
      "Quote": "Citeren",
      "Participation & safety": "Deelname & veiligheid",
      "Public view · DeSo participation": "Openbare weergave · DeSo-deelname",
      "Public feeds stay open. Posting and other DeSo actions become available only after a valid DeSo Identity login. Blockchain actions keep their own review and approval step.": "Openbare feeds blijven zichtbaar. Plaatsen en andere DeSo-acties worden pas beschikbaar na een geldige DeSo Identity-login. Blockchainacties houden hun eigen controle- en goedkeuringsstap.",
      "VIA never treats a login as a trust badge and never asks for or stores a visitor's seed phrase. Spam, bot, scam and moderation safeguards remain separate from DeSo account access.": "VIA behandelt een login nooit als vertrouwensbadge en vraagt of bewaart nooit de seed phrase van een bezoeker. Beveiliging tegen spam, bots, scams en moderatie blijft losstaan van DeSo-accounttoegang.",
      "Save draft": "Concept opslaan",
      "Clear draft": "Concept wissen",
      "Photo": "Foto",
      "Choose image": "Kies afbeelding",
      "Poll": "Poll",
      "Emoji": "Emoji",
      "Publish": "Publiceren",
      "Quote Repost": "Quote Repost"
    },
    patterns: [
      [/^Actief · (.+)$/u, (account) => `Actief · ${account}`],
      [/^Wissel · (.+)$/u, (account) => `Wissel · ${account}`],
      [/^(\d+) posts loaded\.$/u, (count) => `${count} berichten geladen.`],
      [/^Following for (.+)$/u, (account) => `Volgend voor ${account}`],
      [/^Like · (\d+)$/u, (count) => `Vind ik leuk · ${count}`],
      [/^Reply · (\d+)$/u, (count) => `Reageren · ${count}`],
      [/^Repost · (\d+)$/u, (count) => `Repost · ${count}`],
      [/^Diamond · (\d+)$/u, (count) => `Diamond · ${count}`],
      [/^(\d+) reposts$/u, (count) => `${count} reposts`],
      [/^(\d+) characters left$/u, (count) => `${count} tekens over`]
    ]
  },
  French: {
    exact: {
      "Following": "Abonnements",
      "Hot": "Populaires",
      "Recent": "Récents",
      "Choose social feed": "Choisir le fil",
      "Account": "Compte",
      "Geen actief DeSo-account": "Aucun compte DeSo actif",
      "DeSo-account toevoegen": "Ajouter un compte DeSo",
      "Uitloggen": "Se déconnecter",
      "Sluiten": "Fermer",
            "VIA Post Office": "VIA Bureau de poste",
      "Post Office": "Bureau de poste",
      "VIA Post Office shortcuts": "Raccourcis du Bureau de poste VIA",
      "VIA Post Office feed": "Fil du Bureau de poste VIA",
      "Write a post": "Écrire une publication",
      "Write, publish and follow DeSo posts in the VIA way.": "Écrivez, publiez et suivez les publications DeSo à la manière VIA.",
"Public DeSo conversation on VIA.": "Conversation DeSo publique sur VIA.",
      "Notifications": "Notifications",
      "Saved": "Enregistrés",
      "Create": "Créer",
      "Share a post": "Partager une publication",
      "Edit your post": "Modifier votre publication",
      "Feed": "Fil",
      "Posts": "Publications",
      "All": "Tout",
      "Image": "Image",
      "Video": "Vidéo",
      "Public Hot feed": "Fil Hot public",
      "Newest public DeSo posts": "Publications DeSo publiques les plus récentes",
      "DeSo login required for Following": "Connexion DeSo requise pour Following",
      "Open Following": "Ouvrir Following",
      "Open Hot": "Ouvrir Hot",
      "Open New": "Ouvrir Nouveau",
      "Loading…": "Chargement…",
      "No posts found.": "Aucune publication trouvée.",
      "Posts are temporarily unavailable.": "Les publications sont temporairement indisponibles.",
      "No loaded posts match this filter.": "Aucune publication chargée ne correspond à ce filtre.",
      "Media post": "Publication média",
      "Participation & safety": "Participation et sécurité",
      "Save draft": "Enregistrer le brouillon",
      "Clear draft": "Effacer le brouillon",
      "Photo": "Photo",
      "Choose image": "Choisir une image",
      "Poll": "Sondage",
      "Emoji": "Emoji",
      "Publish": "Publier"
    },
    patterns: [
      [/^Actief · (.+)$/u, (account) => `Actif · ${account}`],
      [/^Wissel · (.+)$/u, (account) => `Changer · ${account}`],
      [/^(\d+) posts loaded\.$/u, (count) => `${count} publications chargées.`],
      [/^Following for (.+)$/u, (account) => `Following pour ${account}`],
      [/^Like · (\d+)$/u, (count) => `J’aime · ${count}`],
      [/^Reply · (\d+)$/u, (count) => `Répondre · ${count}`],
      [/^Repost · (\d+)$/u, (count) => `Repost · ${count}`],
      [/^Diamond · (\d+)$/u, (count) => `Diamond · ${count}`],
      [/^(\d+) characters left$/u, (count) => `${count} caractères restants`]
    ]
  },
  Spanish: {
    exact: {
      "Following": "Siguiendo",
      "Hot": "Populares",
      "Recent": "Recientes",
      "Choose social feed": "Elegir feed",
      "Account": "Cuenta",
      "Geen actief DeSo-account": "No hay una cuenta DeSo activa",
      "DeSo-account toevoegen": "Añadir cuenta DeSo",
      "Uitloggen": "Cerrar sesión",
      "Sluiten": "Cerrar",
            "VIA Post Office": "VIA Oficina de correos",
      "Post Office": "Oficina de correos",
      "VIA Post Office shortcuts": "Accesos de la Oficina de correos VIA",
      "VIA Post Office feed": "Feed de la Oficina de correos VIA",
      "Write a post": "Escribir una publicación",
      "Write, publish and follow DeSo posts in the VIA way.": "Escribe, publica y sigue publicaciones DeSo al estilo VIA.",
"Public DeSo conversation on VIA.": "Conversación pública de DeSo en VIA.",
      "Notifications": "Notificaciones",
      "Saved": "Guardados",
      "Create": "Crear",
      "Share a post": "Compartir una publicación",
      "Edit your post": "Editar tu publicación",
      "Feed": "Feed",
      "Posts": "Publicaciones",
      "All": "Todo",
      "Image": "Imagen",
      "Video": "Vídeo",
      "Public Hot feed": "Feed Hot público",
      "Newest public DeSo posts": "Publicaciones públicas de DeSo más recientes",
      "DeSo login required for Following": "Se requiere inicio de sesión DeSo para Following",
      "Open Following": "Abrir Following",
      "Open Hot": "Abrir Hot",
      "Open New": "Abrir Nuevo",
      "Loading…": "Cargando…",
      "No posts found.": "No se encontraron publicaciones.",
      "Posts are temporarily unavailable.": "Las publicaciones no están disponibles temporalmente.",
      "No loaded posts match this filter.": "Ninguna publicación cargada coincide con este filtro.",
      "Media post": "Publicación multimedia",
      "Participation & safety": "Participación y seguridad",
      "Save draft": "Guardar borrador",
      "Clear draft": "Borrar borrador",
      "Photo": "Foto",
      "Choose image": "Elegir imagen",
      "Poll": "Encuesta",
      "Emoji": "Emoji",
      "Publish": "Publicar"
    },
    patterns: [
      [/^Actief · (.+)$/u, (account) => `Activo · ${account}`],
      [/^Wissel · (.+)$/u, (account) => `Cambiar · ${account}`],
      [/^(\d+) posts loaded\.$/u, (count) => `${count} publicaciones cargadas.`],
      [/^Following for (.+)$/u, (account) => `Following para ${account}`],
      [/^Like · (\d+)$/u, (count) => `Me gusta · ${count}`],
      [/^Reply · (\d+)$/u, (count) => `Responder · ${count}`],
      [/^Repost · (\d+)$/u, (count) => `Repost · ${count}`],
      [/^Diamond · (\d+)$/u, (count) => `Diamond · ${count}`],
      [/^(\d+) characters left$/u, (count) => `${count} caracteres restantes`]
    ]
  },
  Chinese: {
    exact: {
      "Following": "关注",
      "Hot": "热门",
      "Recent": "最新",
      "Choose social feed": "选择动态",
      "Account": "账户",
      "Geen actief DeSo-account": "没有活跃的 DeSo 账户",
      "DeSo-account toevoegen": "添加 DeSo 账户",
      "Uitloggen": "退出登录",
      "Sluiten": "关闭",
            "VIA Post Office": "VIA 邮局",
      "Post Office": "邮局",
      "VIA Post Office shortcuts": "VIA 邮局快捷方式",
      "VIA Post Office feed": "VIA 邮局动态",
      "Write a post": "撰写帖子",
      "Write, publish and follow DeSo posts in the VIA way.": "以 VIA 的方式撰写、发布和关注 DeSo 帖子。",
"Public DeSo conversation on VIA.": "VIA 上的公开 DeSo 对话。",
      "Notifications": "通知",
      "Saved": "已保存",
      "Create": "创建",
      "Share a post": "发布内容",
      "Edit your post": "编辑你的帖子",
      "Feed": "动态",
      "Posts": "帖子",
      "All": "全部",
      "Image": "图片",
      "Video": "视频",
      "Public Hot feed": "公开 Hot 动态",
      "Newest public DeSo posts": "最新公开 DeSo 帖子",
      "DeSo login required for Following": "Following 需要 DeSo 登录",
      "Open Following": "打开 Following",
      "Open Hot": "打开 Hot",
      "Open New": "打开最新",
      "Loading…": "正在加载…",
      "No posts found.": "未找到帖子。",
      "Posts are temporarily unavailable.": "帖子暂时不可用。",
      "No loaded posts match this filter.": "没有已加载的帖子符合此筛选条件。",
      "Media post": "媒体帖子",
      "Participation & safety": "参与与安全",
      "Save draft": "保存草稿",
      "Clear draft": "清除草稿",
      "Photo": "照片",
      "Choose image": "选择图片",
      "Poll": "投票",
      "Emoji": "表情",
      "Publish": "发布"
    },
    patterns: [
      [/^Actief · (.+)$/u, (account) => `当前 · ${account}`],
      [/^Wissel · (.+)$/u, (account) => `切换 · ${account}`],
      [/^(\d+) posts loaded\.$/u, (count) => `已加载 ${count} 个帖子。`],
      [/^Following for (.+)$/u, (account) => `${account} 的 Following`],
      [/^Like · (\d+)$/u, (count) => `点赞 · ${count}`],
      [/^Reply · (\d+)$/u, (count) => `回复 · ${count}`],
      [/^Repost · (\d+)$/u, (count) => `转发 · ${count}`],
      [/^Diamond · (\d+)$/u, (count) => `Diamond · ${count}`],
      [/^(\d+) characters left$/u, (count) => `还可输入 ${count} 个字符`]
    ]
  },
  Hindi: {
    exact: {
      "Following": "फ़ॉलोइंग",
      "Hot": "लोकप्रिय",
      "Recent": "हालिया",
      "Choose social feed": "फ़ीड चुनें",
      "Account": "खाता",
      "Geen actief DeSo-account": "कोई सक्रिय DeSo खाता नहीं",
      "DeSo-account toevoegen": "DeSo खाता जोड़ें",
      "Uitloggen": "लॉग आउट",
      "Sluiten": "बंद करें",
            "VIA Post Office": "VIA डाकघर",
      "Post Office": "डाकघर",
      "VIA Post Office shortcuts": "VIA डाकघर शॉर्टकट",
      "VIA Post Office feed": "VIA डाकघर फ़ीड",
      "Write a post": "पोस्ट लिखें",
      "Write, publish and follow DeSo posts in the VIA way.": "VIA के तरीके से DeSo पोस्ट लिखें, प्रकाशित करें और फ़ॉलो करें।",
"Public DeSo conversation on VIA.": "VIA पर सार्वजनिक DeSo बातचीत।",
      "Social shortcuts": "सोशल शॉर्टकट",
      "Notifications": "सूचनाएँ",
      "Saved": "सहेजे गए",
      "Create": "बनाएँ",
      "Share a post": "पोस्ट साझा करें",
      "Edit your post": "अपनी पोस्ट संपादित करें",
      "Feed": "फ़ीड",
      "Posts": "पोस्ट",
      "Filter posts": "पोस्ट फ़िल्टर करें",
      "All": "सभी",
      "Image": "चित्र",
      "Video": "वीडियो",
      "Public Hot feed": "सार्वजनिक Hot फ़ीड",
      "Newest public DeSo posts": "नवीनतम सार्वजनिक DeSo पोस्ट",
      "DeSo login required for Following": "Following के लिए DeSo लॉगिन आवश्यक है",
      "Open Following": "Following खोलें",
      "Open Hot": "Hot खोलें",
      "Open New": "नया खोलें",
      "Loading…": "लोड हो रहा है…",
      "Choose a feed and load posts.": "फ़ीड चुनें और पोस्ट लोड करें।",
      "No posts found.": "कोई पोस्ट नहीं मिली।",
      "Posts are temporarily unavailable.": "पोस्ट अस्थायी रूप से उपलब्ध नहीं हैं।",
      "No loaded posts match this filter.": "लोड की गई कोई पोस्ट इस फ़िल्टर से मेल नहीं खाती।",
      "Media post": "मीडिया पोस्ट",
      "Like": "पसंद",
      "Reply": "जवाब",
      "Repost": "रीपोस्ट",
      "Diamond": "Diamond",
      "Quote": "उद्धरण",
      "Participation & safety": "भागीदारी और सुरक्षा",
      "Public view · DeSo participation": "सार्वजनिक दृश्य · DeSo भागीदारी",
      "Public feeds stay open. Posting and other DeSo actions become available only after a valid DeSo Identity login. Blockchain actions keep their own review and approval step.": "सार्वजनिक फ़ीड खुले रहते हैं। पोस्ट करना और अन्य DeSo actions केवल वैध DeSo Identity login के बाद उपलब्ध होते हैं। Blockchain actions के लिए अपनी अलग review और approval प्रक्रिया बनी रहती है।",
      "VIA never treats a login as a trust badge and never asks for or stores a visitor's seed phrase. Spam, bot, scam and moderation safeguards remain separate from DeSo account access.": "VIA login को कभी trust badge नहीं मानता और किसी visitor की seed phrase न मांगता है, न संग्रहीत करता है। Spam, bot, scam और moderation safeguards DeSo account access से अलग रहते हैं।",
      "Save draft": "ड्राफ्ट सहेजें",
      "Clear draft": "ड्राफ्ट हटाएँ",
      "Photo": "फ़ोटो",
      "Choose image": "चित्र चुनें",
      "Poll": "पोल",
      "Emoji": "इमोजी",
      "Publish": "प्रकाशित करें",
      "Quote Repost": "Quote Repost"
    },
    patterns: [
      [/^Actief · (.+)$/u, (account) => `सक्रिय · ${account}`],
      [/^Wissel · (.+)$/u, (account) => `बदलें · ${account}`],
      [/^(\\d+) posts loaded\\.$/u, (count) => `${count} पोस्ट लोड हुईं।`],
      [/^Following for (.+)$/u, (account) => `${account} के लिए Following`],
      [/^Like · (\\d+)$/u, (count) => `पसंद · ${count}`],
      [/^Reply · (\\d+)$/u, (count) => `जवाब · ${count}`],
      [/^Repost · (\\d+)$/u, (count) => `रीपोस्ट · ${count}`],
      [/^Diamond · (\\d+)$/u, (count) => `Diamond · ${count}`],
      [/^(\\d+) characters left$/u, (count) => `${count} अक्षर शेष`]
    ]
  }
}

const originalText = new WeakMap<Text, string>()
const appliedText = new WeakMap<Text, string>()
const originalAttributes = new WeakMap<Element, Map<string, string>>()

function translated(source: string, copy: Copy) {
  const exact = copy.exact[source]
  if (exact !== undefined) return exact
  for (const [pattern, replacement] of copy.patterns) {
    const match = source.match(pattern)
    if (match) return replacement(...match.slice(1))
  }
  return source
}

function translateRoot(root: HTMLElement, locale: string) {
  const i = Math.max(0, interfaceCodes.indexOf(locale))
  const language = VIA_LANGUAGES[i] ?? "English"
  const base = COPY[language] ?? COPY.English
  const shared: Record<string, keyof typeof messages> = {
    "Post Office":"post", "Following":"following", "Hot":"hot", "Recent":"recent",
    "Posts":"short", "Feed":"feed", "Notifications":"alerts", "Saved":"done",
    "Open original post":"original", "Filter posts":"filter", "Loading DeSo posts...":"loading",
    "Loading DeSo posts…":"loading", "Loading…":"loading", "More actions":"more",
    "Translate":"translate", "Translating…":"wait", "Copy link":"link", "Copied":"copied",
    "Close":"close", "Search":"search", "Load more":"load", "Send":"send",
    "Participation & safety":"security"
  }
  const exact = {...base.exact, ...Object.fromEntries(Object.entries(shared).map(([source,key])=>[source,messages[key][i] ?? messages[key][1]]))}
  const copy: Copy = {...base,exact}
  const publicFeed = ["Openbare populaire berichten","Public popular feed","Fil populaire public","Publicaciones populares públicas","公开热门动态","सार्वजनिक लोकप्रिय फ़ीड","பிரபலமான பொதுப் பதிவுகள்","ప్రజాదరణ పొందిన పబ్లిక్ పోస్టులు","জনপ্রিয় পাবলিক পোস্ট","लोकप्रिय सार्वजनिक पोस्ट","લોકપ્રિય જાહેર પોસ્ટ","ಜನಪ್ರಿಯ ಸಾರ್ವಜನಿಕ ಪೋಸ್ಟ್‌ಗಳು","ജനപ്രിയ പൊതു പോസ്റ്റുകൾ","ਪ੍ਰਸਿੱਧ ਜਨਤਕ ਪੋਸਟਾਂ"]
  copy.exact["Public Hot feed"] = publicFeed[i]
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node) {
    const textNode = node as Text
    const parent = textNode.parentElement
    if (parent?.closest("[data-via-user-content], textarea, input, [contenteditable]")) {
      node = walker.nextNode()
      continue
    }
    const current = textNode.nodeValue ?? ""
    const trimmed = current.trim()
    if (trimmed) {
      const previous = appliedText.get(textNode)
      if (!originalText.has(textNode) || (previous !== undefined && trimmed !== previous)) originalText.set(textNode, trimmed)
      const source = originalText.get(textNode) ?? trimmed
      const next = locale === "en" ? source : translated(source, copy)
      appliedText.set(textNode, next)
      if (next !== trimmed) {
        const leading = current.slice(0, current.length - current.trimStart().length)
        const trailing = current.slice(current.trimEnd().length)
        textNode.nodeValue = `${leading}${next}${trailing}`
      }
    }
    node = walker.nextNode()
  }

  for (const element of Array.from(root.querySelectorAll<HTMLElement>("[placeholder], [aria-label], [title]"))) {
    for (const attribute of ["placeholder", "aria-label", "title"] as const) {
      const current = element.getAttribute(attribute)
      if (!current) continue
      let originals = originalAttributes.get(element)
      if (!originals) {
        originals = new Map<string, string>()
        originalAttributes.set(element, originals)
      }
      const source = originals.get(attribute) ?? current
      if (!originals.has(attribute)) originals.set(attribute, source)
      const next = locale === "en" ? source : translated(source, copy)
      if (next !== current) element.setAttribute(attribute, next)
    }
  }
}

export default function SocialLocalizer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-via-social-page]")
    if (!root) return

    let queued = false
    const apply = () => {
      queued = false
      translateRoot(root, interfaceCode())
    }
    const schedule = () => {
      if (queued) return
      queued = true
      window.requestAnimationFrame(apply)
    }

    apply()
    const observer = new MutationObserver(schedule)
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title"] })
    window.addEventListener(VIA_SETTINGS_EVENT, schedule)
    window.addEventListener("storage", schedule)
    return () => {
      observer.disconnect()
      window.removeEventListener(VIA_SETTINGS_EVENT, schedule)
      window.removeEventListener("storage", schedule)
    }
  }, [])

  return null
}
