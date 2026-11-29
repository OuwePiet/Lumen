import type { ViaLanguage } from "./via-local-settings"

type Copy = {
  title: string
  intro: string
  back: string
  noAccount: string
  noAccountText: string
  loading: string
  unavailable: string
  stale: string
  available: string
  updated: string
  rate: string
  creatorCoins: string
  bought: string
  received: string
  balanceNote: string
  boughtTitle: string
  receivedTitle: string
  emptyCoins: string
  publicKey: string
  copied: string
  copyKey: string
  coins: string
}

export const viaWalletCopies: Record<ViaLanguage, Copy> = {
  Dutch: {
    title: "Mijn Wallet",
    intro: "DeSo Wallet",
    back: "Terug naar Mijn VIA",
    noAccount: "Geen DeSo-account verbonden",
    noAccountText: "Gebruik de VIA-accountknop hierboven om in te loggen met DeSo Identity.",
    loading: "Wallet laden…",
    unavailable: "Het walletsaldо is tijdelijk niet beschikbaar.",
    stale: "De laatst beschikbare walletgegevens worden getoond.",
    available: "Beschikbaar saldo",
    updated: "Laatst bijgewerkt",
    rate: "tegen de huidige VIA DESO-referentiekoers",
    creatorCoins: "creator coins",
    bought: "gekocht",
    received: "ontvangen",
    balanceNote: "Saldi worden rechtstreeks van DeSo gelezen. VIA bewaart deze fondsen of coins niet.",
    boughtTitle: "Creator coins · Gekocht",
    receivedTitle: "Creator coins · Ontvangen",
    emptyCoins: "Geen creator coins in deze categorie.",
    publicKey: "Publieke sleutel",
    copied: "Gekopieerd",
    copyKey: "Kopieer publieke sleutel",
    coins: "coins",
  },
  English: {
    title: "My Wallet",
    intro: "DeSo Wallet",
    back: "Back to My VIA",
    noAccount: "No DeSo account connected",
    noAccountText: "Use the VIA account button above to log in with DeSo Identity.",
    loading: "Loading wallet…",
    unavailable: "Wallet balance is temporarily unavailable.",
    stale: "Showing the last available wallet data.",
    available: "Available balance",
    updated: "Last updated",
    rate: "at the current VIA DESO reference rate",
    creatorCoins: "creator coins",
    bought: "bought",
    received: "received",
    balanceNote: "Balances are read directly from DeSo. VIA does not hold these funds or coins.",
    boughtTitle: "Creator coins · Bought",
    receivedTitle: "Creator coins · Received",
    emptyCoins: "No creator coins in this category.",
    publicKey: "Public key",
    copied: "Copied",
    copyKey: "Copy public key",
    coins: "coins",
  },
  French: {
    title: "Mon Wallet",
    intro: "DeSo Wallet",
    back: "Retour à Mon VIA",
    noAccount: "Aucun compte DeSo connecté",
    noAccountText: "Utilisez le bouton de compte VIA ci-dessus pour vous connecter avec DeSo Identity.",
    loading: "Chargement du portefeuille…",
    unavailable: "Le solde du portefeuille est temporairement indisponible.",
    stale: "Affichage des dernières données disponibles.",
    available: "Solde disponible",
    updated: "Dernière mise à jour",
    rate: "au taux de référence DESO actuel de VIA",
    creatorCoins: "creator coins",
    bought: "achetés",
    received: "reçus",
    balanceNote: "Les soldes sont lus directement depuis DeSo. VIA ne détient pas ces fonds ni ces coins.",
    boughtTitle: "Creator coins · Achetés",
    receivedTitle: "Creator coins · Reçus",
    emptyCoins: "Aucun creator coin dans cette catégorie.",
    publicKey: "Clé publique",
    copied: "Copié",
    copyKey: "Copier la clé publique",
    coins: "coins",
  },
  Spanish: {
    title: "Mi Wallet",
    intro: "DeSo Wallet",
    back: "Volver a Mi VIA",
    noAccount: "No hay una cuenta DeSo conectada",
    noAccountText: "Usa el botón de cuenta VIA de arriba para iniciar sesión con DeSo Identity.",
    loading: "Cargando wallet…",
    unavailable: "El saldo del wallet no está disponible temporalmente.",
    stale: "Se muestran los últimos datos disponibles.",
    available: "Saldo disponible",
    updated: "Última actualización",
    rate: "al tipo de referencia DESO actual de VIA",
    creatorCoins: "creator coins",
    bought: "comprados",
    received: "recibidos",
    balanceNote: "Los saldos se leen directamente de DeSo. VIA no custodia estos fondos ni coins.",
    boughtTitle: "Creator coins · Comprados",
    receivedTitle: "Creator coins · Recibidos",
    emptyCoins: "No hay creator coins en esta categoría.",
    publicKey: "Clave pública",
    copied: "Copiado",
    copyKey: "Copiar clave pública",
    coins: "coins",
  },
  Chinese: {
    title: "我的钱包",
    intro: "DeSo Wallet",
    back: "返回我的 VIA",
    noAccount: "未连接 DeSo 账户",
    noAccountText: "请使用上方的 VIA 账户按钮通过 DeSo Identity 登录。",
    loading: "正在加载钱包…",
    unavailable: "钱包余额暂时不可用。",
    stale: "正在显示最近一次可用的钱包数据。",
    available: "可用余额",
    updated: "最后更新",
    rate: "按 VIA 当前 DESO 参考汇率",
    creatorCoins: "creator coins",
    bought: "已购买",
    received: "已接收",
    balanceNote: "余额直接从 DeSo 读取。VIA 不持有这些资金或 coins。",
    boughtTitle: "Creator coins · 已购买",
    receivedTitle: "Creator coins · 已接收",
    emptyCoins: "此类别中没有 creator coins。",
    publicKey: "公钥",
    copied: "已复制",
    copyKey: "复制公钥",
    coins: "coins",
  },
  Hindi: {
    title: "मेरा वॉलेट",
    intro: "DeSo Wallet",
    back: "मेरे VIA पर वापस जाएँ",
    noAccount: "कोई DeSo खाता जुड़ा नहीं है",
    noAccountText: "DeSo Identity से लॉग इन करने के लिए ऊपर VIA खाता बटन का उपयोग करें।",
    loading: "वॉलेट लोड हो रहा है…",
    unavailable: "वॉलेट बैलेंस अभी उपलब्ध नहीं है।",
    stale: "अंतिम उपलब्ध वॉलेट डेटा दिखाया जा रहा है।",
    available: "उपलब्ध बैलेंस",
    updated: "अंतिम अपडेट",
    rate: "VIA की वर्तमान DESO संदर्भ दर पर",
    creatorCoins: "creator coins",
    bought: "खरीदे गए",
    received: "प्राप्त",
    balanceNote: "बैलेंस सीधे DeSo से पढ़े जाते हैं। VIA इन फंड्स या coins को अपने पास नहीं रखता।",
    boughtTitle: "Creator coins · खरीदे गए",
    receivedTitle: "Creator coins · प्राप्त",
    emptyCoins: "इस श्रेणी में कोई creator coins नहीं हैं।",
    publicKey: "पब्लिक की",
    copied: "कॉपी किया गया",
    copyKey: "पब्लिक की कॉपी करें",
    coins: "coins",
  },
}

