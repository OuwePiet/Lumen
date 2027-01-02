"use client"

import { useEffect } from "react"
import { interfaceCode } from "../via-ui"
import { readViaLocalSettings, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

const en = {
  "NFT mint preflight": "NFT mint preflight",
  "Set terms. Check live cost. Approve later.": "Set terms. Check live cost. Approve later.",
  "VIA uses DeSo's native create-nft constructor. This visible step only prepares an unsigned transaction to read the current fee/spend context; it cannot sign, broadcast, charge or mint.": "VIA uses DeSo's native create-nft constructor. This visible step only prepares an unsigned transaction to read the current fee/spend context; it cannot sign, broadcast, charge or mint.",
  "No blockchain write": "No blockchain write",
  "Log in with DeSo Identity first. VIA will use only the active public key for this preflight.": "Log in with DeSo Identity first. VIA will use only the active public key for this preflight.",
  "Active DeSo Identity:": "Active DeSo Identity:",
  "NFT post hash": "NFT post hash",
  "64-character DeSo post hash": "64-character DeSo post hash",
  "Copies": "Copies",
  "Creator royalty": "Creator royalty",
  "100 basis points = 1%. Creator + coin royalty may not exceed 100%.": "100 basis points = 1%. Creator + coin royalty may not exceed 100%.",
  "Coin royalty": "Coin royalty",
  "Optional creator-coin royalty, entered in basis points.": "Optional creator-coin royalty, entered in basis points.",
  "Offer for sale": "Offer for sale",
  "Buy Now": "Buy Now",
  "Has unlockable": "Has unlockable",
  "Minimum bid": "Minimum bid",
  "DeSo nanos; 1 DESO = 1,000,000,000 nanos. No fiat conversion is assumed here.": "DeSo nanos; 1 DESO = 1,000,000,000 nanos. No fiat conversion is assumed here.",
  "Buy Now price": "Buy Now price",
  "DeSo nanos; VIA does not treat this as an EUR/USD checkout price.": "DeSo nanos; VIA does not treat this as an EUR/USD checkout price.",
  "Log in with DeSo Identity to request a mint quote.": "Log in with DeSo Identity to request a mint quote.",
  "Enter a valid 64-character DeSo NFT post hash.": "Enter a valid 64-character DeSo NFT post hash.",
  "Copies must be a whole number from 1 to 10,000.": "Copies must be a whole number from 1 to 10,000.",
  "Prices and royalties must be non-negative whole numbers.": "Prices and royalties must be non-negative whole numbers.",
  "Creator and coin royalties together cannot exceed 100%.": "Creator and coin royalties together cannot exceed 100%.",
  "Buy Now requires a sale price above zero and cannot be combined with unlockable content in this flow.": "Buy Now requires a sale price above zero and cannot be combined with unlockable content in this flow.",
  "Checking current DeSo cost…": "Checking current DeSo cost…",
  "Check current mint cost": "Check current mint cost",
  "Retrying…": "Retrying…",
  "Retry current quote": "Retry current quote",
  "Enter mint terms to request a fresh DeSo constructor quote.": "Enter mint terms to request a fresh DeSo constructor quote.",

  "Requesting current DeSo mint fee and spend context…": "Requesting current DeSo mint fee and spend context…",
  "Fresh unsigned DeSo mint quote loaded. Nothing has been signed or submitted.": "Fresh unsigned DeSo mint quote loaded. Nothing has been signed or submitted.",
  "Preflight stopped: quote account did not match the active DeSo Identity.": "Preflight stopped: quote account did not match the active DeSo Identity.",
  "Preflight stopped: current DeSo quote could not be loaded.": "Preflight stopped: current DeSo quote could not be loaded.",

  "Preflight status": "Preflight status",
  "Fresh · account matched": "Fresh · account matched",
  "Mint terms confirmed by DeSo preflight": "Mint terms confirmed by DeSo preflight",
  "Sale": "Sale",
  "Auction / bids": "Auction / bids",
  "Not for sale": "Not for sale",
  "Unlockable": "Unlockable",
  "Yes": "Yes",
  "No": "No",
  "Not applicable": "Not applicable",
  "Post hash": "Post hash",
  "Network fee": "Network fee",
  "Spend amount": "Spend amount",




  "Quote created": "Quote created",



  "Quote source": "Quote source",

  "Quote reference": "Quote reference",
  "Unavailable": "Unavailable",
  "supported": "supported",
  "unsupported": "unsupported",


  "The active DeSo Identity changed after this quote was created. This quote is no longer valid for approval.": "The active DeSo Identity changed after this quote was created. This quote is no longer valid for approval.",

  "Refreshing…": "Refreshing…",
  "Request fresh quote": "Request fresh quote",
  "Quote active account": "Quote active account",
  "Refresh quote": "Refresh quote",

  "Clear quote": "Clear quote",
  "Preparing mint…": "Preparing mint…",
  "Review in DeSo…": "Review in DeSo…",
  "Submitting…": "Submitting…",
  "Review & mint in DeSo": "Review & mint in DeSo",
  "DeSo Identity changed. The previous mint approval was closed; request a fresh quote and approval.": "DeSo Identity changed. The previous mint approval was closed; request a fresh quote and approval.",
  "Submitting approved mint to DeSo…": "Submitting approved mint to DeSo…",
  "NFT mint submitted to DeSo.": "NFT mint submitted to DeSo.",
  "The approved NFT mint could not be submitted. VIA changed nothing.": "The approved NFT mint could not be submitted. VIA changed nothing.",
  "Mint terms changed. The previous DeSo approval was closed; request a fresh quote and approval.": "Mint terms changed. The previous DeSo approval was closed; request a fresh quote and approval.",
  "Refreshing exact DeSo mint transaction for approval…": "Refreshing exact DeSo mint transaction for approval…",
  "DeSo approval was closed. Nothing was minted.": "DeSo approval was closed. Nothing was minted.",
  "Review the freshly prepared NFT mint in DeSo Identity. VIA submits only after your approval.": "Review the freshly prepared NFT mint in DeSo Identity. VIA submits only after your approval.",
  "Approval window was blocked. Nothing was minted.": "Approval window was blocked. Nothing was minted.",
  "The NFT mint could not be prepared. Nothing was minted.": "The NFT mint could not be prepared. Nothing was minted.",
  "Mint quote cleared. Enter or confirm terms, then request a fresh DeSo quote.": "Mint quote cleared. Enter or confirm terms, then request a fresh DeSo quote."
} as const

type Phrase = keyof typeof en

type Dictionary = Record<Phrase, string>

const nl: Dictionary = {
  ...en,
  "NFT mint preflight": "NFT-mintcontrole",
  "Set terms. Check live cost. Approve later.": "Stel voorwaarden in. Controleer live kosten. Keur daarna goed.",
  "VIA uses DeSo's native create-nft constructor. This visible step only prepares an unsigned transaction to read the current fee/spend context; it cannot sign, broadcast, charge or mint.": "VIA gebruikt DeSo's native create-nft-constructor. Deze zichtbare stap maakt alleen een ongetekende transactie om de actuele fee- en kostencontext te lezen; hij kan niet ondertekenen, uitzenden, afschrijven of minten.",
  "No blockchain write": "Geen blockchain-schrijfactie",
  "Log in with DeSo Identity first. VIA will use only the active public key for this preflight.": "Log eerst in met DeSo Identity. VIA gebruikt voor deze controle alleen de actieve openbare sleutel.",
  "Active DeSo Identity:": "Actieve DeSo Identity:",
  "NFT post hash": "NFT-posthash",
  "64-character DeSo post hash": "DeSo-posthash van 64 tekens",
  "Copies": "Exemplaren",
  "Creator royalty": "Creator-royalty",
  "100 basis points = 1%. Creator + coin royalty may not exceed 100%.": "100 basispunten = 1%. Creator- en coin-royalty mogen samen niet boven 100% uitkomen.",
  "Coin royalty": "Coin-royalty",
  "Optional creator-coin royalty, entered in basis points.": "Optionele creator-coin-royalty, ingevoerd in basispunten.",
  "Offer for sale": "Te koop aanbieden",
  "Buy Now": "Nu kopen",
  "Has unlockable": "Heeft unlockable",
  "Minimum bid": "Minimumbod",
  "DeSo nanos; 1 DESO = 1,000,000,000 nanos. No fiat conversion is assumed here.": "DeSo-nanos; 1 DESO = 1.000.000.000 nanos. Hier wordt geen fiat-omrekening verondersteld.",
  "Buy Now price": "Nu-kopenprijs",
  "DeSo nanos; VIA does not treat this as an EUR/USD checkout price.": "DeSo-nanos; VIA behandelt dit niet als een EUR/USD-afrekenprijs.",
  "Log in with DeSo Identity to request a mint quote.": "Log in met DeSo Identity om een mintofferte op te vragen.",
  "Enter a valid 64-character DeSo NFT post hash.": "Voer een geldige DeSo NFT-posthash van 64 tekens in.",
  "Copies must be a whole number from 1 to 10,000.": "Het aantal exemplaren moet een geheel getal van 1 tot 10.000 zijn.",
  "Prices and royalties must be non-negative whole numbers.": "Prijzen en royalties moeten niet-negatieve gehele getallen zijn.",
  "Creator and coin royalties together cannot exceed 100%.": "Creator- en coin-royalties mogen samen niet hoger zijn dan 100%.",
  "Buy Now requires a sale price above zero and cannot be combined with unlockable content in this flow.": "Nu kopen vereist een verkoopprijs boven nul en kan in deze flow niet met unlockable content worden gecombineerd.",
  "Checking current DeSo cost…": "Actuele DeSo-kosten controleren…",
  "Check current mint cost": "Actuele mintkosten controleren",
  "Retrying…": "Opnieuw proberen…",
  "Retry current quote": "Actuele offerte opnieuw proberen",
  "Enter mint terms to request a fresh DeSo constructor quote.": "Voer mintvoorwaarden in om een nieuwe DeSo-constructorofferte op te vragen.",

  "Requesting current DeSo mint fee and spend context…": "Actuele DeSo-mintfee en kostencontext opvragen…",
  "Fresh unsigned DeSo mint quote loaded. Nothing has been signed or submitted.": "Nieuwe ongetekende DeSo-mintofferte geladen. Er is niets ondertekend of verzonden.",
  "Preflight stopped: quote account did not match the active DeSo Identity.": "Controle gestopt: het offerte-account kwam niet overeen met de actieve DeSo Identity.",
  "Preflight stopped: current DeSo quote could not be loaded.": "Controle gestopt: de actuele DeSo-offerte kon niet worden geladen.",

  "Preflight status": "Controlestatus",
  "Fresh · account matched": "Actueel · account komt overeen",
  "Mint terms confirmed by DeSo preflight": "Mintvoorwaarden bevestigd door DeSo-controle",
  "Sale": "Verkoop",
  "Auction / bids": "Veiling / biedingen",
  "Not for sale": "Niet te koop",
  "Unlockable": "Unlockable",
  "Yes": "Ja",
  "No": "Nee",
  "Not applicable": "Niet van toepassing",
  "Post hash": "Posthash",
  "Network fee": "Netwerkfee",
  "Spend amount": "Te besteden bedrag",




  "Quote created": "Offerte aangemaakt",



  "Quote source": "Offertebron",

  "Quote reference": "Offertreferentie",
  "Unavailable": "Niet beschikbaar",
  "supported": "ondersteund",
  "unsupported": "niet ondersteund",


  "The active DeSo Identity changed after this quote was created. This quote is no longer valid for approval.": "De actieve DeSo Identity is gewijzigd nadat deze offerte is gemaakt. Deze offerte is niet meer geldig voor goedkeuring.",

  "Refreshing…": "Vernieuwen…",
  "Request fresh quote": "Nieuwe offerte aanvragen",
  "Quote active account": "Offerte voor actief account",
  "Refresh quote": "Offerte vernieuwen",

  "Clear quote": "Offerte wissen",
  "Preparing mint…": "Mint voorbereiden…",
  "Review in DeSo…": "Controleren in DeSo…",
  "Submitting…": "Verzenden…",
  "Review & mint in DeSo": "Controleren & minten in DeSo",
  "DeSo Identity changed. The previous mint approval was closed; request a fresh quote and approval.": "DeSo Identity is gewijzigd. De vorige mintgoedkeuring is gesloten; vraag een nieuwe offerte en goedkeuring aan.",
  "Submitting approved mint to DeSo…": "Goedgekeurde mint naar DeSo verzenden…",
  "NFT mint submitted to DeSo.": "NFT-mint naar DeSo verzonden.",
  "The approved NFT mint could not be submitted. VIA changed nothing.": "De goedgekeurde NFT-mint kon niet worden verzonden. VIA heeft niets gewijzigd.",
  "Mint terms changed. The previous DeSo approval was closed; request a fresh quote and approval.": "Mintvoorwaarden gewijzigd. De vorige DeSo-goedkeuring is gesloten; vraag een nieuwe offerte en goedkeuring aan.",
  "Refreshing exact DeSo mint transaction for approval…": "Exacte DeSo-minttransactie vernieuwen voor goedkeuring…",
  "DeSo approval was closed. Nothing was minted.": "DeSo-goedkeuring is gesloten. Er is niets gemint.",
  "Review the freshly prepared NFT mint in DeSo Identity. VIA submits only after your approval.": "Controleer de nieuw voorbereide NFT-mint in DeSo Identity. VIA verzendt pas na jouw goedkeuring.",
  "Approval window was blocked. Nothing was minted.": "Het goedkeuringsvenster is geblokkeerd. Er is niets gemint.",
  "The NFT mint could not be prepared. Nothing was minted.": "De NFT-mint kon niet worden voorbereid. Er is niets gemint.",
  "Mint quote cleared. Enter or confirm terms, then request a fresh DeSo quote.": "Mintofferte gewist. Voer de voorwaarden in of bevestig ze en vraag daarna een nieuwe DeSo-offerte aan."
}

const simpleOverrides: Record<Exclude<ViaLanguage, "Dutch" | "English" | "Hindi">, Partial<Dictionary>> = {
  French: {
    "NFT mint preflight": "Contrôle avant mint NFT", "Set terms. Check live cost. Approve later.": "Définissez les conditions. Vérifiez le coût en direct. Approuvez ensuite.", "No blockchain write": "Aucune écriture blockchain", "Copies": "Exemplaires", "Creator royalty": "Royalty créateur", "Coin royalty": "Royalty coin", "Offer for sale": "Mettre en vente", "Buy Now": "Acheter maintenant", "Has unlockable": "Contenu déverrouillable", "Minimum bid": "Enchère minimale", "Buy Now price": "Prix d'achat immédiat", "Checking current DeSo cost…": "Vérification du coût DeSo…", "Check current mint cost": "Vérifier le coût du mint", "Preflight status": "État du contrôle", "Fresh · account matched": "Récent · compte correspondant", "Sale": "Vente", "Not for sale": "Pas à vendre", "Yes": "Oui", "No": "Non", "Network fee": "Frais réseau", "Spend amount": "Montant dépensé",   "Quote created": "Devis créé",   "Quote source": "Source du devis",  "Quote reference": "Référence du devis", "Unavailable": "Indisponible", "Request fresh quote": "Demander un nouveau devis", "Refresh quote": "Actualiser le devis", "Clear quote": "Effacer le devis", "Preparing mint…": "Préparation du mint…", "Review in DeSo…": "Vérifier dans DeSo…", "Submitting…": "Envoi…", "Review & mint in DeSo": "Vérifier et minter dans DeSo"
  },
  Spanish: {
    "NFT mint preflight": "Comprobación previa del mint NFT", "Set terms. Check live cost. Approve later.": "Define las condiciones. Comprueba el coste en vivo. Aprueba después.", "No blockchain write": "Sin escritura en blockchain", "Copies": "Copias", "Creator royalty": "Royalty del creador", "Coin royalty": "Royalty de coin", "Offer for sale": "Ofrecer en venta", "Buy Now": "Comprar ahora", "Has unlockable": "Tiene desbloqueable", "Minimum bid": "Puja mínima", "Buy Now price": "Precio de compra inmediata", "Checking current DeSo cost…": "Comprobando coste DeSo…", "Check current mint cost": "Comprobar coste actual del mint", "Preflight status": "Estado de comprobación", "Fresh · account matched": "Actual · cuenta coincidente", "Sale": "Venta", "Not for sale": "No está en venta", "Yes": "Sí", "No": "No", "Network fee": "Comisión de red", "Spend amount": "Importe de gasto",   "Quote created": "Cotización creada",   "Quote source": "Fuente de cotización",  "Quote reference": "Referencia de cotización", "Unavailable": "No disponible", "Request fresh quote": "Solicitar nueva cotización", "Refresh quote": "Actualizar cotización", "Clear quote": "Borrar cotización", "Preparing mint…": "Preparando mint…", "Review in DeSo…": "Revisar en DeSo…", "Submitting…": "Enviando…", "Review & mint in DeSo": "Revisar y mintear en DeSo"
  },
  Chinese: {
    "NFT mint preflight": "NFT 铸造预检", "Set terms. Check live cost. Approve later.": "设置条款。检查实时费用。随后批准。", "No blockchain write": "不写入区块链", "Copies": "份数", "Creator royalty": "创作者版税", "Coin royalty": "Coin 版税", "Offer for sale": "出售", "Buy Now": "立即购买", "Has unlockable": "含可解锁内容", "Minimum bid": "最低出价", "Buy Now price": "立即购买价格", "Checking current DeSo cost…": "正在检查 DeSo 当前费用…", "Check current mint cost": "检查当前铸造费用", "Preflight status": "预检状态", "Fresh · account matched": "最新 · 账户匹配", "Sale": "出售", "Not for sale": "不出售", "Yes": "是", "No": "否", "Network fee": "网络费用", "Spend amount": "支出金额",   "Quote created": "报价创建时间",   "Quote source": "报价来源",  "Quote reference": "报价参考", "Unavailable": "不可用", "Request fresh quote": "请求新报价", "Refresh quote": "刷新报价", "Clear quote": "清除报价", "Preparing mint…": "正在准备铸造…", "Review in DeSo…": "在 DeSo 中检查…", "Submitting…": "正在提交…", "Review & mint in DeSo": "在 DeSo 中检查并铸造"
  }
}

const hi: Dictionary = {
  ...en,
  "VIA uses DeSo's native create-nft constructor. This visible step only prepares an unsigned transaction to read the current fee/spend context; it cannot sign, broadcast, charge or mint.": "VIA DeSo के native create-nft constructor का उपयोग करता है। यह चरण केवल मौजूदा fee/spend संदर्भ पढ़ने के लिए unsigned transaction तैयार करता है; यह sign, broadcast, charge या mint नहीं कर सकता।",
  "Log in with DeSo Identity first. VIA will use only the active public key for this preflight.": "पहले DeSo Identity से login करें। VIA इस पूर्व-जाँच के लिए केवल सक्रिय public key का उपयोग करेगा।",
  "Log in with DeSo Identity to request a mint quote.": "Mint quote माँगने के लिए DeSo Identity से login करें।",
  "Enter a valid 64-character DeSo NFT post hash.": "मान्य 64-character DeSo NFT post hash दर्ज करें।",
  "Copies must be a whole number from 1 to 10,000.": "Copies की संख्या 1 से 10,000 तक पूर्णांक होनी चाहिए।",
  "Prices and royalties must be non-negative whole numbers.": "Prices और royalties शून्य या उससे अधिक पूर्णांक होने चाहिए।",
  "Creator and coin royalties together cannot exceed 100%.": "Creator और coin royalties मिलाकर 100% से अधिक नहीं हो सकतीं।",
  "Buy Now requires a sale price above zero and cannot be combined with unlockable content in this flow.": "Buy Now के लिए sale price शून्य से अधिक होना चाहिए और इस flow में इसे unlockable content के साथ नहीं जोड़ा जा सकता।",
  "Enter mint terms to request a fresh DeSo constructor quote.": "नया DeSo constructor quote माँगने के लिए mint की शर्तें दर्ज करें।",

  "Requesting current DeSo mint fee and spend context…": "वर्तमान DeSo mint fee और spend संदर्भ माँगा जा रहा है…",
  "Fresh unsigned DeSo mint quote loaded. Nothing has been signed or submitted.": "नया unsigned DeSo mint quote लोड हो गया। कुछ भी sign या submit नहीं किया गया है।",
  "Preflight stopped: quote account did not match the active DeSo Identity.": "पूर्व-जाँच रोकी गई: quote account सक्रिय DeSo Identity से मेल नहीं खाता।",
  "Preflight stopped: current DeSo quote could not be loaded.": "पूर्व-जाँच रोकी गई: वर्तमान DeSo quote लोड नहीं हो सका।",

  "Mint terms confirmed by DeSo preflight": "Mint की शर्तें DeSo पूर्व-जाँच द्वारा पुष्टि की गईं",



  "The active DeSo Identity changed after this quote was created. This quote is no longer valid for approval.": "यह quote बनने के बाद सक्रिय DeSo Identity बदल गई है। यह quote अब approval के लिए मान्य नहीं है।",


  "DeSo Identity changed. The previous mint approval was closed; request a fresh quote and approval.": "DeSo Identity बदल गई है। पिछला mint approval बंद कर दिया गया; नया quote और approval माँगें।",
  "The approved NFT mint could not be submitted. VIA changed nothing.": "स्वीकृत NFT mint submit नहीं किया जा सका। VIA ने कुछ नहीं बदला।",
  "Mint terms changed. The previous DeSo approval was closed; request a fresh quote and approval.": "Mint की शर्तें बदल गई हैं। पिछला DeSo approval बंद कर दिया गया; नया quote और approval माँगें।",
  "Refreshing exact DeSo mint transaction for approval…": "Approval के लिए सटीक DeSo mint transaction रीफ़्रेश किया जा रहा है…",
  "Review the freshly prepared NFT mint in DeSo Identity. VIA submits only after your approval.": "नया तैयार किया गया NFT mint DeSo Identity में जाँचें। VIA केवल आपकी approval के बाद submit करता है।",
  "Mint quote cleared. Enter or confirm terms, then request a fresh DeSo quote.": "Mint quote साफ़ कर दिया गया। शर्तें दर्ज या पुष्टि करें और फिर नया DeSo quote माँगें।",
  "64-character DeSo post hash": "64-character DeSo post hash",
  "100 basis points = 1%. Creator + coin royalty may not exceed 100%.": "100 basis points = 1%। Creator + coin royalty 100% से अधिक नहीं हो सकती।",
  "Optional creator-coin royalty, entered in basis points.": "वैकल्पिक creator-coin royalty, basis points में दर्ज करें।",
  "DeSo nanos; 1 DESO = 1,000,000,000 nanos. No fiat conversion is assumed here.": "DeSo nanos; 1 DESO = 1,000,000,000 nanos। यहाँ कोई fiat conversion मानकर नहीं चलाया जाता।",
  "DeSo nanos; VIA does not treat this as an EUR/USD checkout price.": "DeSo nanos; VIA इसे EUR/USD checkout price नहीं मानता।",
  "NFT mint preflight": "NFT mint पूर्व-जाँच",
  "Set terms. Check live cost. Approve later.": "शर्तें तय करें। वर्तमान लागत जाँचें। बाद में मंज़ूरी दें।",
  "No blockchain write": "ब्लॉकचेन पर कोई लेखन नहीं",
  "Active DeSo Identity:": "सक्रिय DeSo Identity:",
  "NFT post hash": "NFT पोस्ट हैश", "Copies": "प्रतियाँ", "Creator royalty": "क्रिएटर रॉयल्टी", "Coin royalty": "Coin रॉयल्टी",
  "Offer for sale": "बिक्री के लिए रखें", "Buy Now": "अभी खरीदें", "Has unlockable": "Unlockable है", "Minimum bid": "न्यूनतम बोली", "Buy Now price": "अभी खरीदें मूल्य",
  "Checking current DeSo cost…": "वर्तमान DeSo लागत जाँची जा रही है…", "Check current mint cost": "वर्तमान mint लागत जाँचें",
  "Retrying…": "फिर प्रयास हो रहा है…", "Retry current quote": "वर्तमान quote फिर जाँचें",
  "Preflight status": "पूर्व-जाँच स्थिति", "Fresh · account matched": "ताज़ा · खाता मेल खाता है", "Sale": "बिक्री", "Auction / bids": "नीलामी / बोलियाँ",
  "Not for sale": "बिक्री के लिए नहीं", "Unlockable": "Unlockable", "Yes": "हाँ", "No": "नहीं", "Not applicable": "लागू नहीं",
  "Post hash": "पोस्ट हैश", "Network fee": "नेटवर्क शुल्क", "Spend amount": "खर्च राशि",
   "Quote created": "Quote बनाया गया",
  "Quote source": "Quote स्रोत",  "Quote reference": "Quote संदर्भ", "Unavailable": "उपलब्ध नहीं", "supported": "समर्थित", "unsupported": "असमर्थित",
  "Refreshing…": "रीफ़्रेश हो रहा है…", "Request fresh quote": "नया quote माँगें", "Quote active account": "Quote सक्रिय खाता", "Refresh quote": "Quote रीफ़्रेश करें",
  "Clear quote": "Quote साफ़ करें", "Preparing mint…": "Mint तैयार हो रहा है…", "Review in DeSo…": "DeSo में समीक्षा करें…", "Submitting…": "जमा हो रहा है…",
  "Review & mint in DeSo": "DeSo में समीक्षा और mint करें", "Submitting approved mint to DeSo…": "स्वीकृत mint DeSo पर जमा हो रहा है…",
  "NFT mint submitted to DeSo.": "NFT mint DeSo पर जमा कर दिया गया।", "DeSo approval was closed. Nothing was minted.": "DeSo मंज़ूरी बंद कर दी गई। कुछ भी mint नहीं हुआ।",
  "Approval window was blocked. Nothing was minted.": "मंज़ूरी विंडो ब्लॉक थी। कुछ भी mint नहीं हुआ।",
  "The NFT mint could not be prepared. Nothing was minted.": "NFT mint तैयार नहीं हो सका। कुछ भी mint नहीं हुआ।"
}

const dictionaries: Record<ViaLanguage | "Hindi", Dictionary> = {
  English: en,
  Dutch: nl,
  French: { ...en, ...simpleOverrides.French },
  Spanish: { ...en, ...simpleOverrides.Spanish },
  Chinese: { ...en, ...simpleOverrides.Chinese },
  Hindi: hi,
}

const currentDutch: Record<string,string> = {"Set terms. Optionally check live cost. Mint through DeSo.":"Stel voorwaarden in. Controleer desgewenst de actuele kosten. Mint via DeSo.","Mint from DeSo account":"Minten vanuit DeSo-account","Active signing public key:":"Actieve openbare ondertekeningssleutel:","100 basis points = 1%. DeSo validates royalty limits.":"100 basispunten = 1%. DeSo controleert de royaltylimieten.","Terms changed. Refresh the optional DeSo cost estimate.":"Voorwaarden gewijzigd. Vernieuw desgewenst de DeSo-kostenraming.","DeSo Identity changed. Refresh the optional cost estimate.":"DeSo Identity gewijzigd. Vernieuw desgewenst de kostenraming.","Choose media and storage":"Kies media en opslag","STEP 1 · MEDIA":"STAP 1 · MEDIA","Step 1 · Media":"Stap 1 · Media","Your original stays yours. Keep a master copy on your iPad, computer, SSD/HDD or NAS. The public NFT media can use the route you choose below.":"Je origineel blijft van jou. Bewaar een hoofdkopie op je iPad, computer, SSD/HDD of NAS. Kies hieronder de opslagroute voor de openbare NFT-media.","Choose image or video for DeSo, or use Advanced for other NFT media":"Kies een afbeelding of video voor DeSo, of gebruik Geavanceerd voor andere NFT-media.","Video upload":"Video uploaden","One video at a time. DeSo determines accepted uploads.":"Eén video tegelijk. DeSo bepaalt welke uploads worden geaccepteerd.","Choose video for DeSo upload":"Kies video voor DeSo-upload","Standard · DeSo":"Standaard · DeSo","Recommended · Arweave":"Aanbevolen · Arweave","Advanced":"Geavanceerd","Use the normal DeSo media route. Recommended for a simple native DeSo NFT.":"Gebruik de normale DeSo-mediaroute. Aanbevolen voor een eenvoudige DeSo-NFT.","Permanent decentralized media storage. VIA shows the current network quote before upload; the creator pays the storage provider directly.":"Permanente decentrale mediaopslag. VIA toont de actuele netwerkofferte vóór upload; de maker betaalt rechtstreeks aan de opslagaanbieder.","Use a supported external/IPFS provider, your own server, or an existing durable media URL.":"Gebruik een ondersteunde externe/IPFS-aanbieder, je eigen server of een bestaande duurzame media-URL.","Standard uses VIA's existing DeSo media route. Nothing is uploaded until you choose Upload image to DeSo.":"Standaard gebruikt de bestaande DeSo-mediaroute van VIA. Er wordt niets geüpload totdat je kiest voor Afbeelding uploaden naar DeSo.","Any changed mint term invalidates the displayed quote. The cost estimate is optional. DeSo constructs the final mint transaction and controls permissions and signing. Payment/provider checkout remain separate from this native mint flow; NFT transfer is handled by the released owner controls on NFT detail.":"Elke gewijzigde mintvoorwaarde maakt de getoonde offerte ongeldig. De kostenraming is optioneel. DeSo maakt de definitieve minttransactie en regelt machtigingen en ondertekening. Betaling aan opslagaanbieders blijft afzonderlijk; NFT-overdracht verloopt via de eigenaarsfuncties op de NFT-detailpagina."}
const reverse = new Map<string, Phrase>()
for (const phrase of Object.keys(en) as Phrase[]) {
  reverse.set(phrase, phrase)
  for (const dictionary of Object.values(dictionaries)) reverse.set(dictionary[phrase], phrase)
}

const extraKeys = ["Copies","Creator royalty","Coin royalty","Offer for sale","Buy Now","Minimum bid","Check current mint cost","Review & mint in DeSo","Choose media and storage","Advanced","Network fee","Estimated total cost"]
const extraRows: Record<string,string[]> = {"ta":["பிரதிகள்","படைப்பாளர் ராயல்டி","நாணய ராயல்டி","விற்பனைக்கு வை","இப்போது வாங்கு","குறைந்தபட்ச ஏலம்","மின்ட் செலவைச் சரிபார்","DeSoவில் சரிபார்த்து மின்ட் செய்","ஊடகம் மற்றும் சேமிப்பைத் தேர்வு செய்","மேம்பட்டது","நெட்வொர்க் கட்டணம்","மதிப்பிடப்பட்ட மொத்த செலவு"],"te":["ప్రతులు","సృష్టికర్త రాయల్టీ","కాయిన్ రాయల్టీ","అమ్మకానికి పెట్టండి","ఇప్పుడే కొనండి","కనీస బిడ్","మింట్ ఖర్చు తనిఖీ","DeSoలో సమీక్షించి మింట్ చేయండి","మీడియా మరియు నిల్వను ఎంచుకోండి","అధునాతన","నెట్‌వర్క్ రుసుము","అంచనా మొత్తం ఖర్చు"],"bn":["কপি","নির্মাতার রয়্যালটি","কয়েন রয়্যালটি","বিক্রয়ের জন্য দিন","এখন কিনুন","ন্যূনতম দর","মিন্ট খরচ যাচাই","DeSo-তে যাচাই ও মিন্ট","মিডিয়া ও স্টোরেজ বাছুন","উন্নত","নেটওয়ার্ক ফি","আনুমানিক মোট খরচ"],"mr":["प्रती","निर्माता रॉयल्टी","कॉइन रॉयल्टी","विक्रीसाठी ठेवा","आता खरेदी करा","किमान बोली","मिंट खर्च तपासा","DeSo मध्ये तपासा व मिंट करा","मीडिया व संचयन निवडा","प्रगत","नेटवर्क शुल्क","अंदाजित एकूण खर्च"],"gu":["નકલો","સર્જક રોયલ્ટી","કોઇન રોયલ્ટી","વેચાણ માટે મૂકો","હવે ખરીદો","ન્યૂનતમ બોલી","મિન્ટ ખર્ચ તપાસો","DeSo માં તપાસો અને મિન્ટ કરો","મીડિયા અને સંગ્રહ પસંદ કરો","અદ્યતન","નેટવર્ક ફી","અંદાજિત કુલ ખર્ચ"],"kn":["ಪ್ರತಿಗಳು","ರಚನೆಕಾರರ ರಾಯಲ್ಟಿ","ಕಾಯಿನ್ ರಾಯಲ್ಟಿ","ಮಾರಾಟಕ್ಕೆ ಇಡಿ","ಈಗ ಖರೀದಿಸಿ","ಕನಿಷ್ಠ ಬಿಡ್","ಮಿಂಟ್ ವೆಚ್ಚ ಪರಿಶೀಲಿಸಿ","DeSo ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ ಮಿಂಟ್ ಮಾಡಿ","ಮಾಧ್ಯಮ ಮತ್ತು ಸಂಗ್ರಹ ಆಯ್ಕೆಮಾಡಿ","ಸುಧಾರಿತ","ನೆಟ್‌ವರ್ಕ್ ಶುಲ್ಕ","ಅಂದಾಜು ಒಟ್ಟು ವೆಚ್ಚ"],"ml":["പകർപ്പുകൾ","സ്രഷ്ടാവിന്റെ റോയൽറ്റി","കോയിൻ റോയൽറ്റി","വിൽപ്പനയ്ക്ക് നൽകുക","ഇപ്പോൾ വാങ്ങുക","കുറഞ്ഞ ബിഡ്","മിന്റ് ചെലവ് പരിശോധിക്കുക","DeSoയിൽ പരിശോധിച്ച് മിന്റ് ചെയ്യുക","മീഡിയയും സംഭരണവും തിരഞ്ഞെടുക്കുക","വിപുലമായത്","നെറ്റ്‌വർക്ക് ഫീസ്","കണക്കാക്കിയ ആകെ ചെലവ്"],"pa":["ਕਾਪੀਆਂ","ਸਿਰਜਣਹਾਰ ਰਾਇਲਟੀ","ਕੋਇਨ ਰਾਇਲਟੀ","ਵਿਕਰੀ ਲਈ ਰੱਖੋ","ਹੁਣ ਖਰੀਦੋ","ਘੱਟੋ-ਘੱਟ ਬੋਲੀ","ਮਿੰਟ ਲਾਗਤ ਜਾਂਚੋ","DeSo ਵਿੱਚ ਜਾਂਚੋ ਅਤੇ ਮਿੰਟ ਕਰੋ","ਮੀਡੀਆ ਅਤੇ ਸਟੋਰੇਜ ਚੁਣੋ","ਉੱਨਤ","ਨੈੱਟਵਰਕ ਫੀਸ","ਅਨੁਮਾਨਿਤ ਕੁੱਲ ਲਾਗਤ"]}
function translated(value: string, language: ViaLanguage | "Hindi") {
  const locale = interfaceCode()
  const extraSource = extraKeys.find((key,i)=>key===value || Object.values(extraRows).some(row=>row[i]===value))
  if(extraSource && extraRows[locale]) return extraRows[locale][extraKeys.indexOf(extraSource)]
  if(extraSource) value=extraSource
  const currentSource = Object.keys(currentDutch).find(key=>currentDutch[key]===value) ?? value
  if(currentDutch[currentSource]) return language === "Dutch" ? currentDutch[currentSource] : currentSource
  const canonical = reverse.get(value) ?? value as Phrase
  return dictionaries[language][canonical] ?? value
}

function translateDynamic(value: string, language: ViaLanguage | "Hindi") {
  const direct = translated(value, language)
  if (direct !== value) return direct
  const prefixes: Array<[string, string]> = language === "Dutch" ? [
    ["Preflight stopped: ", "Controle gestopt: "],
    ["Blocked · ", "Geblokkeerd · "],
  ] : []
  for (const [from, to] of prefixes) if (value.startsWith(from)) return to + value.slice(from.length)
  return value
}

function applyLanguage(root: HTMLElement, language: ViaLanguage | "Hindi") {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node) {
    const raw = node.nodeValue ?? ""
    const trimmed = raw.trim()
    if (trimmed) {
      const next = translateDynamic(trimmed, language)
      if (next !== trimmed) node.nodeValue = raw.replace(trimmed, next)
    }
    node = walker.nextNode()
  }
  root.querySelectorAll<HTMLInputElement>("input[placeholder]").forEach((input) => {
    const current = input.getAttribute("placeholder") ?? ""
    const next = translateDynamic(current, language)
    if (next !== current) input.setAttribute("placeholder", next)
  })
}

export default function MintPreflightLocalizer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-via-mint-flow]") ?? document.getElementById("mint-nft")
    if (!root) return
    let observer: MutationObserver | null = null
    const refresh = () => {
      observer?.disconnect()
      applyLanguage(root, readViaLocalSettings().interfaceLanguage)
      observer?.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder"] })
    }
    observer = new MutationObserver(refresh)
    refresh()
    window.addEventListener(VIA_SETTINGS_EVENT, refresh)
    return () => {
      observer?.disconnect()
      window.removeEventListener(VIA_SETTINGS_EVENT, refresh)
    }
  }, [])
  return null
}
