"use client"

import { useEffect } from "react"
import { interfaceCode, interfaceCodes } from "../via-ui"
import labels from "../via-ui-labels.json"
import { VIA_LANGUAGES, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

type Copy = {
  exact: Record<string, string>
  patterns: Array<[RegExp, (...parts: string[]) => string]>
}

const COPY: Record<ViaLanguage | "Hindi", Copy> = {
  English: { exact: {}, patterns: [] },
  Dutch: {
    exact: {
      "VIA · NFT hub": "VIA · NFT-groep",
      "Everything NFT in one place": "Alles rond NFT's op één plek",
      "Browse collections, create and mint, buy or sell, manage bids and follow transfers without separate homepage groups.": "Bekijk collecties, maak en mint, koop of verkoop, beheer biedingen en volg transfers zonder aparte hoofdgroepen op de homepage.",
      "Collection": "Collectie",
      "Create & Mint": "Maken & minten",
      "Market": "Markt",
      "Received Bids": "Ontvangen biedingen",
      "My Bids": "Mijn biedingen",
      "Find NFT creator": "Zoek NFT-maker",
      "NFT collection": "NFT-collectie",
      "Explore public DeSo NFTs through VIA. Collection data is loaded read-only from the DeSo network.": "Ontdek openbare DeSo-NFTs via VIA. Collectiegegevens worden alleen-lezen geladen vanaf het DeSo-netwerk.",
      "Collection controls": "Collectiebediening",
      "Filter collection… title, creator or your own word": "Filter collectie… titel, maker of je eigen zoekwoord",
      "Sort": "Sorteren",
      "View": "Weergave",
      "Comfortable": "Comfortabel",
      "Compact": "Compact",
      "Price low–high": "Prijs laag–hoog",
      "Price high–low": "Prijs hoog–laag",
      "Reset controls": "Bediening resetten",
      "Active": "Actief",
      "Voice settings": "Spraakinstellingen",
      "Speech processing": "Spraakverwerking",
      "Voice": "Spraak",
      "Voice off": "Spraak uit",
      "Voice on": "Spraak aan",
      "Reset voice settings": "Spraakinstellingen resetten",
      "Not supported on this device": "Niet ondersteund op dit apparaat",
      "Search a public DeSo account and open its NFT collection.": "Zoek een openbaar DeSo-account en open de NFT-collectie.",
      "DeSo username": "DeSo-gebruikersnaam",
      "Checking…": "Controleren…",
      "Find creator": "Zoek maker",
      "Checking DeSo…": "DeSo controleren…",
      "Matching DeSo accounts": "Overeenkomende DeSo-accounts",
      "View public NFTs": "Bekijk openbare NFT's",
      "Try loading public NFTs again": "Probeer openbare NFT's opnieuw te laden",
      "Loading public NFTs…": "Openbare NFT's laden…",
      "Search by NFT title or creator": "Zoek op NFT-titel of maker",
      "Collection order": "Collectievolgorde",
      "Title A–Z": "Titel A–Z",
      "Most copies owned": "Meeste exemplaren in bezit",
      "Fewest copies owned": "Minste exemplaren in bezit",
      "Lowest price": "Laagste prijs",
      "Highest price": "Hoogste prijs",
      "Sale": "Verkoop",
      "All": "Alles",
      "For sale": "Te koop",
      "Not for sale": "Niet te koop",
      "Media": "Media",
      "Image": "Afbeelding",
      "Video": "Video",
      "Audio": "Audio",
      "Unavailable": "Niet beschikbaar",
      "Reset filters": "Filters wissen",
      "Link copied": "Link gekopieerd",
      "Copy collection link": "Kopieer collectielink",
      "Refreshing from DeSo…": "Vernieuwen vanaf DeSo…",
      "Refresh from DeSo": "Vernieuw vanaf DeSo",
      "Showing cached NFTs · refreshing from DeSo…": "Opgeslagen NFT's worden getoond · vernieuwen vanaf DeSo…",
      "Loading public NFTs from DeSo…": "Openbare NFT's laden vanaf DeSo…",
      "DeSo refresh status unavailable.": "DeSo-vernieuwingsstatus niet beschikbaar.",
    },
    patterns: [
      [/^Updated (.+)$/u, (time) => `Bijgewerkt ${time}`],
      [/^No public NFTs found for @(.+)\.$/u, (name) => `Geen openbare NFT's gevonden voor @${name}.`],
      [/^(\d+) of (\d+) public NFTs match\.$/u, (a, b) => `${a} van ${b} openbare NFT's komen overeen.`],
      [/^@(.+) owns (\d+) NFT (copy|copies) across (\d+) different NFT(s?)\.$/u, (name, copies, _unit, count) => `@${name} bezit ${copies} NFT-exemplaren verdeeld over ${count} verschillende NFT's.`],
      [/^@(.+) owns (\d+) of (\d+) (copy|copies)$/u, (name, owned, total) => `@${name} bezit ${owned} van ${total} exemplaren`],
      [/^(\d+) for sale$/u, (count) => `${count} te koop`],
      [/^(\d+) for sale · From (.+) DESO$/u, (count, price) => `${count} te koop · Vanaf ${price} DESO`],
      [/^Show next (\d+)$/u, (count) => `Toon volgende ${count}`],
      [/^The public NFTs could not be retrieved from DeSo right now\.$/u, () => "De openbare NFT's kunnen nu niet van DeSo worden opgehaald."],
      [/^Enter a DeSo username\.$/u, () => "Voer een DeSo-gebruikersnaam in."],
      [/^DeSo account not found\.$/u, () => "DeSo-account niet gevonden."],
      [/^The DeSo account could not be checked right now\.$/u, () => "Het DeSo-account kan nu niet worden gecontroleerd."],
    ],
  },
  French: {
    exact: {
      "VIA · NFT hub": "VIA · groupe NFT",
      "Everything NFT in one place": "Tout ce qui concerne les NFT au même endroit",
      "Browse collections, create and mint, buy or sell, manage bids and follow transfers without separate homepage groups.": "Parcourez les collections, créez et mintez, achetez ou vendez, gérez les offres et suivez les transferts sans groupes séparés sur la page d’accueil.",
      "Collection": "Collection",
      "Create & Mint": "Créer & minter",
      "Market": "Marché",
      "Received Bids": "Offres reçues",
      "My Bids": "Mes offres",
      "Find NFT creator": "Rechercher un créateur NFT",
      "NFT collection": "Collection NFT",
      "Explore public DeSo NFTs through VIA. Collection data is loaded read-only from the DeSo network.": "Explorez les NFT DeSo publics via VIA. Les données de collection sont chargées en lecture seule depuis le réseau DeSo.",
      "Collection controls": "Commandes de collection",
      "Filter collection… title, creator or your own word": "Filtrer la collection… titre, créateur ou votre propre mot",
      "Sort": "Trier",
      "View": "Affichage",
      "Comfortable": "Confortable",
      "Compact": "Compact",
      "Price low–high": "Prix croissant",
      "Price high–low": "Prix décroissant",
      "Reset controls": "Réinitialiser les commandes",
      "Active": "Actif",
      "Voice settings": "Paramètres vocaux",
      "Speech processing": "Traitement de la parole",
      "Voice": "Voix",
      "Voice off": "Voix désactivée",
      "Voice on": "Voix activée",
      "Reset voice settings": "Réinitialiser les paramètres vocaux",
      "Not supported on this device": "Non pris en charge sur cet appareil",
      "Search a public DeSo account and open its NFT collection.": "Recherchez un compte DeSo public et ouvrez sa collection NFT.",
      "DeSo username": "Nom d’utilisateur DeSo",
      "Checking…": "Vérification…",
      "Find creator": "Rechercher",
      "Checking DeSo…": "Vérification de DeSo…",
      "Matching DeSo accounts": "Comptes DeSo correspondants",
      "View public NFTs": "Voir les NFT publics",
      "Try loading public NFTs again": "Réessayer de charger les NFT publics",
      "Loading public NFTs…": "Chargement des NFT publics…",
      "Search by NFT title or creator": "Rechercher par titre NFT ou créateur",
      "Collection order": "Ordre de la collection",
      "Title A–Z": "Titre A–Z",
      "Most copies owned": "Plus d’exemplaires possédés",
      "Fewest copies owned": "Moins d’exemplaires possédés",
      "Lowest price": "Prix le plus bas",
      "Highest price": "Prix le plus élevé",
      "Sale": "Vente",
      "All": "Tout",
      "For sale": "À vendre",
      "Not for sale": "Pas à vendre",
      "Media": "Média",
      "Image": "Image",
      "Video": "Vidéo",
      "Audio": "Audio",
      "Unavailable": "Indisponible",
      "Reset filters": "Réinitialiser les filtres",
      "Link copied": "Lien copié",
      "Copy collection link": "Copier le lien de la collection",
      "Refreshing from DeSo…": "Actualisation depuis DeSo…",
      "Refresh from DeSo": "Actualiser depuis DeSo",
      "Showing cached NFTs · refreshing from DeSo…": "NFT en cache affichés · actualisation depuis DeSo…",
      "Loading public NFTs from DeSo…": "Chargement des NFT publics depuis DeSo…",
      "DeSo refresh status unavailable.": "État d’actualisation DeSo indisponible.",
    },
    patterns: [
      [/^Updated (.+)$/u, (time) => `Mis à jour ${time}`],
      [/^No public NFTs found for @(.+)\.$/u, (name) => `Aucun NFT public trouvé pour @${name}.`],
      [/^(\d+) of (\d+) public NFTs match\.$/u, (a, b) => `${a} sur ${b} NFT publics correspondent.`],
      [/^@(.+) owns (\d+) NFT (copy|copies) across (\d+) different NFT(s?)\.$/u, (name, copies, _unit, count) => `@${name} possède ${copies} exemplaires NFT répartis sur ${count} NFT différents.`],
      [/^@(.+) owns (\d+) of (\d+) (copy|copies)$/u, (name, owned, total) => `@${name} possède ${owned} sur ${total} exemplaires`],
      [/^(\d+) for sale$/u, (count) => `${count} à vendre`],
      [/^(\d+) for sale · From (.+) DESO$/u, (count, price) => `${count} à vendre · À partir de ${price} DESO`],
      [/^Show next (\d+)$/u, (count) => `Afficher les ${count} suivants`],
    ],
  },
  Spanish: {
    exact: {
      "VIA · NFT hub": "VIA · grupo NFT",
      "Everything NFT in one place": "Todo sobre NFT en un solo lugar",
      "Browse collections, create and mint, buy or sell, manage bids and follow transfers without separate homepage groups.": "Explora colecciones, crea y acuña, compra o vende, gestiona ofertas y sigue transferencias sin grupos separados en la página de inicio.",
      "Collection": "Colección",
      "Create & Mint": "Crear y acuñar",
      "Market": "Mercado",
      "Received Bids": "Ofertas recibidas",
      "My Bids": "Mis ofertas",
      "Find NFT creator": "Buscar creador NFT",
      "NFT collection": "Colección NFT",
      "Explore public DeSo NFTs through VIA. Collection data is loaded read-only from the DeSo network.": "Explora NFT públicos de DeSo mediante VIA. Los datos de la colección se cargan en modo de solo lectura desde la red DeSo.",
      "Collection controls": "Controles de colección",
      "Filter collection… title, creator or your own word": "Filtrar colección… título, creador o tu propia palabra",
      "Sort": "Ordenar",
      "View": "Vista",
      "Comfortable": "Cómoda",
      "Compact": "Compacta",
      "Price low–high": "Precio de menor a mayor",
      "Price high–low": "Precio de mayor a menor",
      "Reset controls": "Restablecer controles",
      "Active": "Activo",
      "Voice settings": "Ajustes de voz",
      "Speech processing": "Procesamiento de voz",
      "Voice": "Voz",
      "Voice off": "Voz desactivada",
      "Voice on": "Voz activada",
      "Reset voice settings": "Restablecer ajustes de voz",
      "Not supported on this device": "No compatible con este dispositivo",
      "Search a public DeSo account and open its NFT collection.": "Busca una cuenta pública de DeSo y abre su colección NFT.",
      "DeSo username": "Usuario de DeSo",
      "Checking…": "Comprobando…",
      "Find creator": "Buscar creador",
      "Checking DeSo…": "Comprobando DeSo…",
      "Matching DeSo accounts": "Cuentas DeSo coincidentes",
      "View public NFTs": "Ver NFT públicos",
      "Try loading public NFTs again": "Intentar cargar de nuevo los NFT públicos",
      "Loading public NFTs…": "Cargando NFT públicos…",
      "Search by NFT title or creator": "Buscar por título NFT o creador",
      "Collection order": "Orden de colección",
      "Title A–Z": "Título A–Z",
      "Most copies owned": "Más copias en propiedad",
      "Fewest copies owned": "Menos copias en propiedad",
      "Lowest price": "Precio más bajo",
      "Highest price": "Precio más alto",
      "Sale": "Venta",
      "All": "Todo",
      "For sale": "En venta",
      "Not for sale": "No está en venta",
      "Media": "Medios",
      "Image": "Imagen",
      "Video": "Vídeo",
      "Audio": "Audio",
      "Unavailable": "No disponible",
      "Reset filters": "Restablecer filtros",
      "Link copied": "Enlace copiado",
      "Copy collection link": "Copiar enlace de colección",
      "Refreshing from DeSo…": "Actualizando desde DeSo…",
      "Refresh from DeSo": "Actualizar desde DeSo",
      "Showing cached NFTs · refreshing from DeSo…": "Mostrando NFT en caché · actualizando desde DeSo…",
      "Loading public NFTs from DeSo…": "Cargando NFT públicos desde DeSo…",
      "DeSo refresh status unavailable.": "Estado de actualización de DeSo no disponible.",
    },
    patterns: [
      [/^Updated (.+)$/u, (time) => `Actualizado ${time}`],
      [/^No public NFTs found for @(.+)\.$/u, (name) => `No se encontraron NFT públicos para @${name}.`],
      [/^(\d+) of (\d+) public NFTs match\.$/u, (a, b) => `${a} de ${b} NFT públicos coinciden.`],
      [/^@(.+) owns (\d+) NFT (copy|copies) across (\d+) different NFT(s?)\.$/u, (name, copies, _unit, count) => `@${name} posee ${copies} copias NFT repartidas entre ${count} NFT diferentes.`],
      [/^@(.+) owns (\d+) of (\d+) (copy|copies)$/u, (name, owned, total) => `@${name} posee ${owned} de ${total} copias`],
      [/^(\d+) for sale$/u, (count) => `${count} en venta`],
      [/^(\d+) for sale · From (.+) DESO$/u, (count, price) => `${count} en venta · Desde ${price} DESO`],
      [/^Show next (\d+)$/u, (count) => `Mostrar los siguientes ${count}`],
    ],
  },
  Chinese: {
    exact: {
      "VIA · NFT hub": "VIA · NFT 分组",
      "Everything NFT in one place": "所有 NFT 功能集中在一处",
      "Browse collections, create and mint, buy or sell, manage bids and follow transfers without separate homepage groups.": "浏览收藏、创建和铸造、买卖、管理出价并跟踪转移，不再把这些功能拆成独立的主页分组。",
      "Collection": "收藏",
      "Create & Mint": "创建与铸造",
      "Market": "市场",
      "Received Bids": "收到的出价",
      "My Bids": "我的出价",
      "Find NFT creator": "查找 NFT 创作者",
      "NFT collection": "NFT 收藏",
      "Explore public DeSo NFTs through VIA. Collection data is loaded read-only from the DeSo network.": "通过 VIA 浏览公开的 DeSo NFT。收藏数据以只读方式从 DeSo 网络加载。",
      "Collection controls": "收藏控制",
      "Filter collection… title, creator or your own word": "筛选收藏… 标题、创作者或自定义关键词",
      "Sort": "排序",
      "View": "视图",
      "Comfortable": "舒适",
      "Compact": "紧凑",
      "Price low–high": "价格从低到高",
      "Price high–low": "价格从高到低",
      "Reset controls": "重置控制",
      "Active": "已启用",
      "Voice settings": "语音设置",
      "Speech processing": "语音处理",
      "Voice": "语音",
      "Voice off": "语音关闭",
      "Voice on": "语音开启",
      "Reset voice settings": "重置语音设置",
      "Not supported on this device": "此设备不支持",
      "Search a public DeSo account and open its NFT collection.": "搜索公开的 DeSo 账户并打开其 NFT 收藏。",
      "DeSo username": "DeSo 用户名",
      "Checking…": "正在检查…",
      "Find creator": "查找创作者",
      "Checking DeSo…": "正在检查 DeSo…",
      "Matching DeSo accounts": "匹配的 DeSo 账户",
      "View public NFTs": "查看公开 NFT",
      "Try loading public NFTs again": "重新加载公开 NFT",
      "Loading public NFTs…": "正在加载公开 NFT…",
      "Search by NFT title or creator": "按 NFT 标题或创作者搜索",
      "Collection order": "收藏顺序",
      "Title A–Z": "标题 A–Z",
      "Most copies owned": "持有副本最多",
      "Fewest copies owned": "持有副本最少",
      "Lowest price": "最低价格",
      "Highest price": "最高价格",
      "Sale": "销售",
      "All": "全部",
      "For sale": "出售中",
      "Not for sale": "未出售",
      "Media": "媒体",
      "Image": "图片",
      "Video": "视频",
      "Audio": "音频",
      "Unavailable": "不可用",
      "Reset filters": "重置筛选",
      "Link copied": "链接已复制",
      "Copy collection link": "复制收藏链接",
      "Refreshing from DeSo…": "正在从 DeSo 刷新…",
      "Refresh from DeSo": "从 DeSo 刷新",
      "Showing cached NFTs · refreshing from DeSo…": "显示缓存 NFT · 正在从 DeSo 刷新…",
      "Loading public NFTs from DeSo…": "正在从 DeSo 加载公开 NFT…",
      "DeSo refresh status unavailable.": "DeSo 刷新状态不可用。",
    },
    patterns: [
      [/^Updated (.+)$/u, (time) => `更新时间 ${time}`],
      [/^No public NFTs found for @(.+)\.$/u, (name) => `未找到 @${name} 的公开 NFT。`],
      [/^(\d+) of (\d+) public NFTs match\.$/u, (a, b) => `${b} 个公开 NFT 中有 ${a} 个匹配。`],
      [/^@(.+) owns (\d+) NFT (copy|copies) across (\d+) different NFT(s?)\.$/u, (name, copies, _unit, count) => `@${name} 持有 ${copies} 个 NFT 副本，分布于 ${count} 个不同 NFT。`],
      [/^@(.+) owns (\d+) of (\d+) (copy|copies)$/u, (name, owned, total) => `@${name} 持有 ${owned}/${total} 个副本`],
      [/^(\d+) for sale$/u, (count) => `${count} 个出售中`],
      [/^(\d+) for sale · From (.+) DESO$/u, (count, price) => `${count} 个出售中 · ${price} DESO 起`],
      [/^Show next (\d+)$/u, (count) => `显示接下来的 ${count} 个`],
    ],
  },
  Hindi: {
    exact: {
      "VIA · NFT hub": "VIA · NFT हब", "Everything NFT in one place": "सभी NFT सुविधाएँ एक ही जगह",
      "Browse collections, create and mint, buy or sell, manage bids and follow transfers without separate homepage groups.": "कलेक्शन देखें, बनाएँ और mint करें, खरीदें या बेचें, बोलियाँ संभालें और ट्रांसफ़र का अनुसरण करें।",
      "Collection": "कलेक्शन", "Create & Mint": "बनाएँ और Mint करें", "Market": "बाज़ार", "Received Bids": "प्राप्त बोलियाँ", "My Bids": "मेरी बोलियाँ",
      "Find NFT creator": "NFT क्रिएटर खोजें", "NFT collection": "NFT कलेक्शन",
      "Explore public DeSo NFTs through VIA. Collection data is loaded read-only from the DeSo network.": "VIA के माध्यम से सार्वजनिक DeSo NFT देखें। कलेक्शन डेटा DeSo नेटवर्क से केवल पढ़ने के लिए लोड होता है।",
      "Collection controls": "कलेक्शन नियंत्रण", "Filter collection… title, creator or your own word": "कलेक्शन फ़िल्टर करें… शीर्षक, क्रिएटर या अपना शब्द",
      "Sort": "क्रम", "View": "दृश्य", "Comfortable": "आरामदायक", "Compact": "कॉम्पैक्ट", "Price low–high": "मूल्य कम–अधिक", "Price high–low": "मूल्य अधिक–कम",
      "Reset controls": "नियंत्रण रीसेट करें", "Active": "सक्रिय", "Voice settings": "वॉइस सेटिंग्स", "Speech processing": "वॉइस प्रोसेसिंग", "Voice": "वॉइस", "Voice off": "वॉइस बंद", "Voice on": "वॉइस चालू",
      "Reset voice settings": "वॉइस सेटिंग्स रीसेट करें", "Not supported on this device": "इस डिवाइस पर समर्थित नहीं",
      "Search a public DeSo account and open its NFT collection.": "सार्वजनिक DeSo खाता खोजें और उसका NFT कलेक्शन खोलें।", "DeSo username": "DeSo उपयोगकर्ता नाम",
      "Checking…": "जाँच हो रही है…", "Find creator": "क्रिएटर खोजें", "Checking DeSo…": "DeSo की जाँच हो रही है…", "Matching DeSo accounts": "मेल खाते DeSo खाते",
      "View public NFTs": "सार्वजनिक NFT देखें", "Try loading public NFTs again": "सार्वजनिक NFT फिर लोड करें", "Loading public NFTs…": "सार्वजनिक NFT लोड हो रहे हैं…",
      "Search by NFT title or creator": "NFT शीर्षक या क्रिएटर से खोजें", "Collection order": "कलेक्शन क्रम", "Title A–Z": "शीर्षक A–Z", "Most copies owned": "सबसे अधिक प्रतियाँ", "Fewest copies owned": "सबसे कम प्रतियाँ",
      "Lowest price": "सबसे कम मूल्य", "Highest price": "सबसे अधिक मूल्य", "Sale": "बिक्री", "All": "सभी", "For sale": "बिक्री के लिए", "Not for sale": "बिक्री के लिए नहीं",
      "Media": "मीडिया", "Image": "चित्र", "Video": "वीडियो", "Audio": "ऑडियो", "Unavailable": "उपलब्ध नहीं", "Reset filters": "फ़िल्टर रीसेट करें",
      "Link copied": "लिंक कॉपी हुआ", "Copy collection link": "कलेक्शन लिंक कॉपी करें", "Refreshing from DeSo…": "DeSo से रीफ़्रेश हो रहा है…", "Refresh from DeSo": "DeSo से रीफ़्रेश करें",
      "Showing cached NFTs · refreshing from DeSo…": "कैश किए NFT दिख रहे हैं · DeSo से रीफ़्रेश हो रहा है…", "Loading public NFTs from DeSo…": "DeSo से सार्वजनिक NFT लोड हो रहे हैं…", "DeSo refresh status unavailable.": "DeSo रीफ़्रेश स्थिति उपलब्ध नहीं है।"
    },
    patterns: [
      [/^The public NFTs could not be retrieved from DeSo right now\\.$/u, () => "अभी DeSo से सार्वजनिक NFT प्राप्त नहीं किए जा सके।"], [/^Enter a DeSo username\\.$/u, () => "DeSo उपयोगकर्ता नाम दर्ज करें।"], [/^DeSo account not found\\.$/u, () => "DeSo खाता नहीं मिला।"], [/^The DeSo account could not be checked right now\\.$/u, () => "अभी DeSo खाते की जाँच नहीं की जा सकी।"],
      [/^@(.+) owns (\\d+) NFT (copy|copies) across (\\d+) different NFT(s?)\\.$/u, (name,copies,_copy,nfts) => `@${name} के पास ${nfts} अलग-अलग NFT में ${copies} NFT प्रतियाँ हैं।`], [/^@(.+) owns (\\d+) of (\\d+) (copy|copies)$/u, (name,owned,total) => `@${name} के पास ${total} में से ${owned} प्रतियाँ हैं`],
      [/^Updated (.+)$/u, (time) => `अपडेट ${time}`], [/^No public NFTs found for @(.+)\.$/u, (name) => `@${name} के लिए कोई सार्वजनिक NFT नहीं मिला।`],
      [/^(\d+) of (\d+) public NFTs match\.$/u, (a,b) => `${b} में से ${a} सार्वजनिक NFT मेल खाते हैं।`], [/^(\d+) for sale$/u, (count) => `${count} बिक्री के लिए`],
      [/^(\d+) for sale · From (.+) DESO$/u, (count,price) => `${count} बिक्री के लिए · ${price} DESO से`], [/^Show next (\d+)$/u, (count) => `अगले ${count} दिखाएँ`]
    ],
  },
}

const textSource = new WeakMap<Text, string>()
const lastRendered = new WeakMap<Text, string>()
const attributeSource = new WeakMap<Element, Map<string, string>>()

function translate(source: string, copy: Copy) {
  const exact = copy.exact[source]
  if (exact !== undefined) return exact
  for (const [pattern, replacement] of copy.patterns) {
    const match = source.match(pattern)
    if (match) return replacement(...match.slice(1))
  }
  return source
}

const extraKeys = ["Collection","Create & Mint","Market","Received Bids","My Bids","Find NFT creator","NFT collection","Sort","View","For sale","Not for sale","All","Loading public NFTs…"]
const extraRows: Record<string,string[]> = {"ta":["தொகுப்பு","உருவாக்கு & மின்ட்","சந்தை","பெற்ற ஏலங்கள்","என் ஏலங்கள்","NFT படைப்பாளரைத் தேடு","NFT தொகுப்பு","வரிசைப்படுத்து","காட்சி","விற்பனைக்கு","விற்பனைக்கு இல்லை","அனைத்தும்","பொது NFTகள் ஏற்றப்படுகின்றன…"],"te":["సేకరణ","సృష్టించండి & మింట్","మార్కెట్","అందిన బిడ్లు","నా బిడ్లు","NFT సృష్టికర్తను వెతకండి","NFT సేకరణ","క్రమబద్ధీకరించు","వీక్షణ","అమ్మకానికి","అమ్మకానికి కాదు","అన్నీ","పబ్లిక్ NFTలు లోడ్ అవుతున్నాయి…"],"bn":["সংগ্রহ","তৈরি ও মিন্ট","বাজার","প্রাপ্ত দর","আমার দর","NFT নির্মাতা খুঁজুন","NFT সংগ্রহ","সাজান","দৃশ্য","বিক্রয়ের জন্য","বিক্রয়ের জন্য নয়","সব","পাবলিক NFT লোড হচ্ছে…"],"mr":["संग्रह","तयार करा व मिंट","बाजार","प्राप्त बोली","माझ्या बोली","NFT निर्माता शोधा","NFT संग्रह","क्रमवारी","दृश्य","विक्रीसाठी","विक्रीसाठी नाही","सर्व","सार्वजनिक NFT लोड होत आहेत…"],"gu":["સંગ્રહ","બનાવો અને મિન્ટ કરો","બજાર","મળેલી બોલીઓ","મારી બોલીઓ","NFT સર્જક શોધો","NFT સંગ્રહ","ક્રમ","દૃશ્ય","વેચાણ માટે","વેચાણ માટે નથી","બધું","જાહેર NFT લોડ થઈ રહ્યા છે…"],"kn":["ಸಂಗ್ರಹ","ರಚಿಸಿ ಮತ್ತು ಮಿಂಟ್ ಮಾಡಿ","ಮಾರುಕಟ್ಟೆ","ಸ್ವೀಕರಿಸಿದ ಬಿಡ್‌ಗಳು","ನನ್ನ ಬಿಡ್‌ಗಳು","NFT ರಚನೆಕಾರರನ್ನು ಹುಡುಕಿ","NFT ಸಂಗ್ರಹ","ವಿಂಗಡಿಸಿ","ನೋಟ","ಮಾರಾಟಕ್ಕೆ","ಮಾರಾಟಕ್ಕಿಲ್ಲ","ಎಲ್ಲಾ","ಸಾರ್ವಜನಿಕ NFTಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ…"],"ml":["ശേഖരം","സൃഷ്ടിക്കുക & മിന്റ്","വിപണി","ലഭിച്ച ബിഡുകൾ","എന്റെ ബിഡുകൾ","NFT സ്രഷ്ടാവിനെ കണ്ടെത്തുക","NFT ശേഖരം","ക്രമീകരിക്കുക","കാഴ്ച","വിൽപ്പനയ്ക്ക്","വിൽപ്പനയ്ക്കില്ല","എല്ലാം","പൊതു NFTകൾ ലോഡ് ചെയ്യുന്നു…"],"pa":["ਸੰਗ੍ਰਹਿ","ਬਣਾਓ ਅਤੇ ਮਿੰਟ ਕਰੋ","ਬਾਜ਼ਾਰ","ਪ੍ਰਾਪਤ ਬੋਲੀਆਂ","ਮੇਰੀਆਂ ਬੋਲੀਆਂ","NFT ਸਿਰਜਣਹਾਰ ਲੱਭੋ","NFT ਸੰਗ੍ਰਹਿ","ਕ੍ਰਮਬੱਧ ਕਰੋ","ਦ੍ਰਿਸ਼","ਵਿਕਰੀ ਲਈ","ਵਿਕਰੀ ਲਈ ਨਹੀਂ","ਸਭ","ਜਨਤਕ NFT ਲੋਡ ਹੋ ਰਹੇ ਹਨ…"]}
function translateRoot(root: HTMLElement, locale: string) {
  const i = Math.max(0,interfaceCodes.indexOf(locale))
  const language = VIA_LANGUAGES[i] ?? "English"
  const base = COPY[language]
  const row = extraRows[locale]
  const copy: Copy = row ? {...base,exact:{...Object.fromEntries(extraKeys.map((key,n)=>[key,row[n]])), "Unavailable":labels.na[i],"Link copied":labels.copied[i],"Voice settings":labels.settings[i],"Search":labels.search[i]}} : base
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node) {
    const textNode = node as Text
    const current = textNode.nodeValue ?? ""
    const trimmed = current.trim()
    if (trimmed && !textNode.parentElement?.closest("[data-via-localized], [data-via-user-content], textarea, input, [contenteditable], script, style")) {
      const source = lastRendered.get(textNode) === trimmed ? (textSource.get(textNode) ?? trimmed) : trimmed
      textSource.set(textNode, source)
      const next = locale === "en" ? source : translate(source, copy)
      lastRendered.set(textNode, next)
      if (trimmed !== next) {
        const leading = current.slice(0, current.length - current.trimStart().length)
        const trailing = current.slice(current.trimEnd().length)
        textNode.nodeValue = `${leading}${next}${trailing}`
      }
    }
    node = walker.nextNode()
  }

  for (const element of Array.from(root.querySelectorAll<HTMLElement>("[placeholder], [aria-label], [title]"))) {
    if (element.closest("[data-via-localized]")) continue
    for (const attribute of ["placeholder", "aria-label", "title"] as const) {
      const current = element.getAttribute(attribute)
      if (!current) continue
      let originals = attributeSource.get(element)
      if (!originals) {
        originals = new Map<string, string>()
        attributeSource.set(element, originals)
      }
      const source = originals.get(attribute) ?? current
      if (!originals.has(attribute)) originals.set(attribute, source)
      const next = locale === "en" ? source : translate(source, copy)
      if (next !== current) element.setAttribute(attribute, next)
    }
  }
}

export default function CreatorCollectionLocalizer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-via-collection-page]")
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
