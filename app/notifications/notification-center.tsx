"use client"
import { BlogContent, parseBlog, blogMediaUrls } from "../social/blog-content"
import {readNativeNotifications } from "./native-notifications"
import { waitForTransactionFound, buildProfilePictureUrl,sendDeso,identity } from "deso-protocol"

import Link from "next/link"
import styles from "./notification-center.module.css"
import { acknowledgeNotificationVisit, validNotificationIndex } from "../notification-indicator"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowUpRight, AtSign, Badge, Check, CheckCircle2, CircleDot, CircleDollarSign, Gem, Heart, Link2, MessageSquare, RefreshCw, Repeat2, ShieldCheck, ShieldOff, Smile, UserPlus, UserRound, LayoutGrid } from "lucide-react"

const QUALITY_SHIELD_STORAGE_KEY = "via:notifications:quality-shield"
const NOTIFICATIONS_PAGE_SIZE = 50
const BODY_LABELS = {
  Dutch: { more: "Lees meer…", less: "Minder tonen" },
  English: { more: "Read more…", less: "Show less" },
  French: { more: "Lire la suite…", less: "Réduire" },
  Spanish: { more: "Leer más…", less: "Mostrar menos" },
  Chinese: { more: "展开全文…", less: "收起" },
  Hindi: { more: "और पढ़ें…", less: "कम दिखाएँ" },
}
import { viaModernIdentity, type ViaModernIdentityUser } from "../deso-identity-modern"
import { fetchViaRates, isViaRateStale } from "../via-live-rates"
import { useUI } from "../via-ui"
import type { ViaLanguage } from "../via-local-settings"
import LikeButton from "../social/like-button"
import PostComposer from "../social/post-composer"
import PostVideo from "../social/post-video"
import PostSource from "../post-source"
import RepostButton from "../social/repost-button"
import DiamondButton from "../social/diamond-button"
import PostShareButton from "../social/post-share-button"
import ScrollTopButton from "../social/scroll-top-button"
import PostActionsMenu from "../social/post-actions-menu"
import LocalSaveButton from "../social/local-save-button"
import SponsorPlatform from "../sponsor-platform"

type NotificationItem = {
  Index?: number
  Metadata?: Record<string, unknown>
}

type NotificationResponse = {
  ok?: boolean
  error?: string
  lastSeenIndex?: number | null
  notifications?: NotificationItem[]
  postsByHash?: Awaited<ReturnType<typeof readNativeNotifications>>["postsByHash"]
  profilesByPublicKey?: Awaited<ReturnType<typeof readNativeNotifications>>["profilesByPublicKey"]
}

type ActorProfile = {
  username?: string
  profilePic?: string | null
  isVerified?: boolean
  followersCount?: number | null
  numberOfHolders?: number | null
}

type ProfileResponse = {
  ok?: boolean
  profile?: ActorProfile
}

type PublicPost = {
  commentCount?: number
  postExtraData?: Record<string, string>
  postHash: string
  publicKey: string
  username: string
  body: string
  imageUrls: string[]
  videoUrls?: string[]
  RepostedPostEntryResponse?: import("deso-protocol").PostEntryResponse | null
  timestampNanos: number
  likeCount: number
  diamondCount: number
}

function nativeActorProfiles(data: NotificationResponse): Record<string, ActorProfile> {
  const result: Record<string, ActorProfile> = {}
  for (const [key, profile] of Object.entries(data.profilesByPublicKey ?? {})) {
    if (!PUBLIC_KEY_RE.test(key) || !profile || profile.PublicKeyBase58Check !== key || !profile.Username) continue
    result[key] = { username: profile.Username, profilePic: buildProfilePictureUrl(key), isVerified: profile.IsVerified === true }
  }
  return result
}

function nativePostPreviews(data: NotificationResponse): Record<string, PublicPost> {
  const result: Record<string, PublicPost> = {}
  for (const [hash, post] of Object.entries(data.postsByHash ?? {})) {
    if (!post || post.IsHidden || post.PostHashHex !== hash ) continue
    result[hash] = { postHash: hash, publicKey: post.PosterPublicKeyBase58Check, username: post.ProfileEntryResponse?.Username ?? data.profilesByPublicKey?.[post.PosterPublicKeyBase58Check]?.Username ?? "", RepostedPostEntryResponse: post.RepostedPostEntryResponse, body: post.Body, imageUrls: post.ImageURLs ?? [], videoUrls: post.VideoURLs ?? [], timestampNanos: post.TimestampNanos, likeCount: post.LikeCount, diamondCount: post.DiamondCount, commentCount: post.CommentCount, postExtraData: post.PostExtraData }
  }
  return result
}
type PostResponse = {
  ok?: boolean
  post?: PublicPost
}

type Category = "all" | "reaction" | "diamond1" | "diamondMany" | "creatorCoin" | "follow" | "mention5" | "mention6" | "reply" | "repost" | "nft" | "other"

function CategoryIcon({ category, className = "h-4 w-4" }: { category: Category; className?: string }) {
  if (category === "all") return <Check className={className} strokeWidth={2} />
  if (category === "reaction") return <Smile className={className} strokeWidth={2} />
  if (category === "diamond1") return <Gem className={className} strokeWidth={2} />
  if (category === "diamondMany") return <span className={styles.multipleDiamonds}><Gem className={className} strokeWidth={2} /><Gem className={className} strokeWidth={2} /></span>
  if (category === "creatorCoin") return <CircleDollarSign className={className} strokeWidth={1.7} />
  if (category === "follow") return <UserRound className={className} strokeWidth={2} />
  if (category === "mention5" || category === "mention6") return <span className={styles.mentionSymbol}><AtSign className={className} strokeWidth={2} /><span>{category === "mention5" ? "5" : "6+"}</span></span>
  if (category === "reply") return <MessageSquare className={className} strokeWidth={2} />
  if (category === "repost") return <Repeat2 className={className} strokeWidth={2} />
  if (category === "nft") return <Badge className={className} strokeWidth={2} />
  return <CircleDot className={className} strokeWidth={2} />
}

type Copy = {
  categories: Record<Category, string>
  login: string
  heading: string
  notificationLabel: string
  active: string
  refresh: string
  refreshing: string
  loadingNotifications: string
  recentLoaded: (count: number) => string
  noRecent: string
  unavailable: string
  filters: string
  loading: string
  nothing: string
  open: string
  close: string
  selectAll: string
  expandView: string
  replyAction: string
  copyLink: string
  linkCopied: string
  postUnavailable: string
  rewardAction: string
  rewardAmount: string
  rewardSend: string
  rewardRateUnavailable: string
  rewardSending: string
  rewardSent: string
  rewardFailed: string
  fresh: string
  actor: string
  descriptions: Record<Exclude<Category, "all">, (actor: string) => string>
}

const COPY: Record<ViaLanguage | "Hindi", Copy> = {
  Dutch: {
    categories: { all: "Alles", reaction: "Reacties", diamond1: "1 diamant", diamondMany: "Meerdere diamanten", creatorCoin: "Creator Coin", follow: "Volgen", mention5: "Vermeldingen · max 5", mention6: "Vermeldingen · 6+", reply: "Antwoorden", repost: "Reposts", nft: "NFT", other: "Overig" },
    login: "Log in met DeSo om meldingen voor je actieve account te zien.",
    heading: "Wat bereikte jouw account?",
    notificationLabel: "Meldingen",
    active: "Actief account",
    refresh: "Vernieuwen",
    refreshing: "Vernieuwen…",
    loadingNotifications: "Meldingen laden…",
    recentLoaded: (count) => `${count} recente meldingen geladen.`,
    noRecent: "Geen recente meldingen.",
    unavailable: "Meldingen zijn tijdelijk niet beschikbaar.",
    filters: "Meldingsfilters",
    loading: "Laden…",
    nothing: "Niets in dit filter.",
    open: "Openen",
    close: "Sluiten",
    selectAll: "Alles selecteren",
    expandView: "Uitgebreide weergave",
    replyAction: "Antwoorden",
    copyLink: "Link kopiëren",
    linkCopied: "Link gekopieerd",
    postUnavailable: "Bericht niet beschikbaar.",
    rewardAction: "Beloning in $", rewardAmount: "Bedrag in USD", rewardSend: "Verstuur beloning", rewardRateUnavailable: "Actuele DESO/USD-koers niet beschikbaar.", rewardSending: "Beloning voorbereiden…", rewardSent: "Beloning verzonden.", rewardFailed: "Beloning niet verzonden.",
    fresh: "Nieuw",
    actor: "DeSo-account",
    descriptions: {
      reaction: (actor) => `${actor} reageerde op een van je berichten.`,
      diamond1: (actor) => `${actor} stuurde 1 diamant.`,
      diamondMany: (actor) => `${actor} stuurde meerdere diamanten.`,
      creatorCoin: (actor) => `${actor} veroorzaakte Creator Coin-activiteit.`,
      mention5: (actor) => `${actor} heeft je vermeld.`,
      mention6: (actor) => `${actor} heeft je vermeld in een bericht met 6 of meer tags.`,
      reply: (actor) => `${actor} reageerde op een bericht waarbij jij betrokken bent.`,
      follow: (actor) => `${actor} wijzigde de volgrelatie met jouw account.`,
      repost: (actor) => `${actor} heeft een bericht opnieuw gedeeld waarbij jij betrokken bent.`,
      nft: (actor) => `${actor} veroorzaakte NFT-activiteit voor jouw account.`,
      other: (actor) => `${actor} veroorzaakte accountactiviteit voor jou.`,
    },
  },
  English: {
    categories: { all: "All", reaction: "Reactions", diamond1: "Single Diamond", diamondMany: "Multiple Diamonds", creatorCoin: "Creator Coin", follow: "Follows", mention5: "Mentions · max 5", mention6: "Mentions · 6+", reply: "Replies", repost: "Reposts", nft: "NFT", other: "Other" },
    login: "Log in with DeSo to see notifications for your active account.",
    heading: "What reached your account?",
    notificationLabel: "Notifications",
    active: "Active account",
    refresh: "Refresh",
    refreshing: "Refreshing…",
    loadingNotifications: "Loading notifications…",
    recentLoaded: (count) => `${count} recent notifications loaded.`,
    noRecent: "No recent notifications.",
    unavailable: "Notifications are temporarily unavailable.",
    filters: "Notification filters",
    loading: "Loading…",
    nothing: "Nothing in this filter.",
    open: "Open",
    close: "Close",
    selectAll: "Select All",
    expandView: "Expand View",
    replyAction: "Reply",
    copyLink: "Copy link",
    linkCopied: "Link copied",
    postUnavailable: "Post unavailable.",
    rewardAction: "Reward in $", rewardAmount: "Amount in USD", rewardSend: "Send reward", rewardRateUnavailable: "Current DESO/USD rate unavailable.", rewardSending: "Preparing reward…", rewardSent: "Reward sent.", rewardFailed: "Reward not sent.",
    fresh: "New",
    actor: "DeSo account",
    descriptions: {
      reaction: (actor) => `${actor} reacted to one of your posts.`,
      diamond1: (actor) => `${actor} sent 1 Diamond.`,
      diamondMany: (actor) => `${actor} sent multiple Diamonds.`,
      creatorCoin: (actor) => `${actor} generated Creator Coin activity.`,
      mention5: (actor) => `${actor} mentioned you.`,
      mention6: (actor) => `${actor} mentioned you in a post with 6 or more tags.`,
      reply: (actor) => `${actor} replied to a post involving you.`,
      follow: (actor) => `${actor} changed a follow relationship with your account.`,
      repost: (actor) => `${actor} reposted content involving you.`,
      nft: (actor) => `${actor} generated NFT activity for your account.`,
      other: (actor) => `${actor} generated account activity for you.`,
    },
  },
  French: {
    categories: { all: "Tout", reaction: "Réactions", diamond1: "1 diamant", diamondMany: "Plusieurs diamants", creatorCoin: "Creator Coin", follow: "Abonnements", mention5: "Mentions · max 5", mention6: "Mentions · 6+", reply: "Réponses", repost: "Reposts", nft: "NFT", other: "Autre" },
    login: "Connectez-vous avec DeSo pour voir les notifications du compte actif.",
    heading: "Qu’est-ce qui a atteint votre compte ?",
    notificationLabel: "Notifications",
    active: "Compte actif",
    refresh: "Actualiser",
    refreshing: "Actualisation…",
    loadingNotifications: "Chargement des notifications…",
    recentLoaded: (count) => `${count} notifications récentes chargées.`,
    noRecent: "Aucune notification récente.",
    unavailable: "Les notifications sont temporairement indisponibles.",
    filters: "Filtres de notifications",
    loading: "Chargement…",
    nothing: "Aucun élément dans ce filtre.",
    open: "Ouvrir",
    close: "Fermer",
    selectAll: "Tout sélectionner",
    expandView: "Vue étendue",
    replyAction: "Répondre",
    copyLink: "Copier le lien",
    linkCopied: "Lien copié",
    postUnavailable: "Publication indisponible.",
    rewardAction: "Récompense en $", rewardAmount: "Montant en USD", rewardSend: "Envoyer la récompense", rewardRateUnavailable: "Taux DESO/USD actuel indisponible.", rewardSending: "Préparation de la récompense…", rewardSent: "Récompense envoyée.", rewardFailed: "Récompense non envoyée.",
    fresh: "Nouveau",
    actor: "Compte DeSo",
    descriptions: {
      reaction: (actor) => `${actor} a réagi à l’une de vos publications.`,
      diamond1: (actor) => `${actor} a envoyé 1 diamant.`,
      diamondMany: (actor) => `${actor} a envoyé plusieurs diamants.`,
      creatorCoin: (actor) => `${actor} a généré une activité Creator Coin.`,
      mention5: (actor) => `${actor} vous a mentionné.`,
      mention6: (actor) => `${actor} vous a mentionné avec 6 tags ou plus.`,
      reply: (actor) => `${actor} a répondu à une publication qui vous concerne.`,
      follow: (actor) => `${actor} a modifié sa relation d’abonnement avec votre compte.`,
      repost: (actor) => `${actor} a repartagé du contenu qui vous concerne.`,
      nft: (actor) => `${actor} a généré une activité NFT pour votre compte.`,
      other: (actor) => `${actor} a généré une activité de compte pour vous.`,
    },
  },
  Spanish: {
    categories: { all: "Todo", reaction: "Reacciones", diamond1: "1 diamante", diamondMany: "Varios diamantes", creatorCoin: "Creator Coin", follow: "Seguimientos", mention5: "Menciones · máx 5", mention6: "Menciones · 6+", reply: "Respuestas", repost: "Reposts", nft: "NFT", other: "Otros" },
    login: "Inicia sesión con DeSo para ver las notificaciones de tu cuenta activa.",
    heading: "¿Qué llegó a tu cuenta?",
    notificationLabel: "Notificaciones",
    active: "Cuenta activa",
    refresh: "Actualizar",
    refreshing: "Actualizando…",
    loadingNotifications: "Cargando notificaciones…",
    recentLoaded: (count) => `${count} notificaciones recientes cargadas.`,
    noRecent: "No hay notificaciones recientes.",
    unavailable: "Las notificaciones no están disponibles temporalmente.",
    filters: "Filtros de notificaciones",
    loading: "Cargando…",
    nothing: "No hay nada en este filtro.",
    open: "Abrir",
    close: "Cerrar",
    selectAll: "Seleccionar todo",
    expandView: "Vista ampliada",
    replyAction: "Responder",
    copyLink: "Copiar enlace",
    linkCopied: "Enlace copiado",
    postUnavailable: "Publicación no disponible.",
    rewardAction: "Recompensa en $", rewardAmount: "Importe en USD", rewardSend: "Enviar recompensa", rewardRateUnavailable: "Tipo DESO/USD actual no disponible.", rewardSending: "Preparando recompensa…", rewardSent: "Recompensa enviada.", rewardFailed: "Recompensa no enviada.",
    fresh: "Nuevo",
    actor: "Cuenta DeSo",
    descriptions: {
      reaction: (actor) => `${actor} reaccionó a una de tus publicaciones.`,
      diamond1: (actor) => `${actor} envió 1 diamante.`,
      diamondMany: (actor) => `${actor} envió varios diamantes.`,
      creatorCoin: (actor) => `${actor} generó actividad de Creator Coin.`,
      mention5: (actor) => `${actor} te mencionó.`,
      mention6: (actor) => `${actor} te mencionó con 6 etiquetas o más.`,
      reply: (actor) => `${actor} respondió a una publicación en la que participas.`,
      follow: (actor) => `${actor} cambió la relación de seguimiento con tu cuenta.`,
      repost: (actor) => `${actor} volvió a compartir contenido relacionado contigo.`,
      nft: (actor) => `${actor} generó actividad NFT para tu cuenta.`,
      other: (actor) => `${actor} generó actividad de cuenta para ti.`,
    },
  },
  Hindi: {
    categories: { all: "सभी", reaction: "प्रतिक्रियाएँ", diamond1: "1 Diamond", diamondMany: "कई Diamonds", creatorCoin: "Creator Coin", follow: "फ़ॉलो", mention5: "उल्लेख · अधिकतम 5", mention6: "उल्लेख · 6+", reply: "जवाब", repost: "रीपोस्ट", nft: "NFT", other: "अन्य" },
    login: "अपने सक्रिय खाते की सूचनाएँ देखने के लिए DeSo से लॉग इन करें।",
    heading: "आपके खाते तक क्या पहुँचा?", active: "सक्रिय खाता", refresh: "रीफ़्रेश", refreshing: "रीफ़्रेश हो रहा है…",
    notificationLabel: "सूचनाएँ",
    loadingNotifications: "सूचनाएँ लोड हो रही हैं…", recentLoaded: (count) => `${count} हाल की सूचनाएँ लोड हुईं।`,
    noRecent: "कोई हाल की सूचना नहीं।", unavailable: "सूचनाएँ अस्थायी रूप से उपलब्ध नहीं हैं।", filters: "सूचना फ़िल्टर",
    loading: "लोड हो रहा है…", nothing: "इस फ़िल्टर में कुछ नहीं है।", open: "खोलें", close: "बंद करें", selectAll: "सभी चुनें", expandView: "विस्तृत दृश्य", replyAction: "जवाब दें", copyLink: "लिंक कॉपी करें", linkCopied: "लिंक कॉपी हो गया", postUnavailable: "पोस्ट उपलब्ध नहीं है।",
    rewardAction: "$ में इनाम", rewardAmount: "USD राशि", rewardSend: "इनाम भेजें", rewardRateUnavailable: "वर्तमान DESO/USD दर उपलब्ध नहीं है।", rewardSending: "इनाम तैयार हो रहा है…", rewardSent: "इनाम भेज दिया गया।", rewardFailed: "इनाम नहीं भेजा गया।", fresh: "नया", actor: "DeSo खाता",
    descriptions: {
      reaction: (actor) => `${actor} ने आपकी एक पोस्ट पर प्रतिक्रिया दी।`,
      diamond1: (actor) => `${actor} ने 1 Diamond भेजा।`,
      diamondMany: (actor) => `${actor} ने कई Diamonds भेजे।`,
      creatorCoin: (actor) => `${actor} ने Creator Coin गतिविधि की।`,
      mention5: (actor) => `${actor} ने आपका उल्लेख किया।`,
      mention6: (actor) => `${actor} ने 6 या अधिक टैग वाली पोस्ट में आपका उल्लेख किया।`,
      reply: (actor) => `${actor} ने आपसे संबंधित पोस्ट का जवाब दिया।`,
      follow: (actor) => `${actor} ने आपके खाते के साथ फ़ॉलो संबंध बदला।`,
      repost: (actor) => `${actor} ने आपसे संबंधित सामग्री रीपोस्ट की।`,
      nft: (actor) => `${actor} ने आपके खाते के लिए NFT गतिविधि की।`,
      other: (actor) => `${actor} ने आपके खाते से संबंधित गतिविधि की।`,
    },
  },
  Chinese: {
    categories: { all: "全部", reaction: "反应", diamond1: "1 颗钻石", diamondMany: "多颗钻石", creatorCoin: "Creator Coin", follow: "关注", mention5: "提及 · 最多 5", mention6: "提及 · 6+", reply: "回复", repost: "转发", nft: "NFT", other: "其他" },
    login: "使用 DeSo 登录以查看当前账户的通知。",
    heading: "你的账户收到了什么？",
    notificationLabel: "通知",
    active: "当前账户",
    refresh: "刷新",
    refreshing: "正在刷新…",
    loadingNotifications: "正在加载通知…",
    recentLoaded: (count) => `已加载 ${count} 条最近通知。`,
    noRecent: "没有最近通知。",
    unavailable: "通知暂时不可用。",
    filters: "通知筛选",
    loading: "正在加载…",
    nothing: "此筛选中没有内容。",
    open: "打开",
    close: "关闭",
    selectAll: "全选",
    expandView: "展开视图",
    replyAction: "回复",
    copyLink: "复制链接",
    linkCopied: "链接已复制",
    postUnavailable: "帖子不可用。",
    rewardAction: "美元奖励", rewardAmount: "USD 金额", rewardSend: "发送奖励", rewardRateUnavailable: "当前 DESO/USD 汇率不可用。", rewardSending: "正在准备奖励…", rewardSent: "奖励已发送。", rewardFailed: "奖励未发送。",
    fresh: "新",
    actor: "DeSo 账户",
    descriptions: {
      reaction: (actor) => `${actor} 对你的帖子作出了反应。`,
      diamond1: (actor) => `${actor} 发送了 1 颗钻石。`,
      diamondMany: (actor) => `${actor} 发送了多颗钻石。`,
      creatorCoin: (actor) => `${actor} 产生了 Creator Coin 活动。`,
      mention5: (actor) => `${actor} 提到了你。`,
      mention6: (actor) => `${actor} 在包含 6 个或更多标签的帖子中提到了你。`,
      reply: (actor) => `${actor} 回复了与你相关的帖子。`,
      follow: (actor) => `${actor} 更改了与你账户的关注关系。`,
      repost: (actor) => `${actor} 转发了与你相关的内容。`,
      nft: (actor) => `${actor} 为你的账户产生了 NFT 活动。`,
      other: (actor) => `${actor} 为你的账户产生了活动。`,
    },
  },
}

const POST_HASH_RE = /^[0-9a-fA-F]{64}$/
const PUBLIC_KEY_RE = /^[1-9A-HJ-NP-Za-km-z]{20,100}$/

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function firstHash(source: Record<string, unknown> | null, keys: string[]) {
  if (!source) return null
  for (const key of keys) {
    const value = source[key]
    if (typeof value === "string" && POST_HASH_RE.test(value)) return value
  }
  return null
}

function mentionCount(source: Record<string, unknown> | null) {
  if (!source) return 0
  for (const key of ["MentionedPublicKeys", "MentionedUsernames", "MentionedUsers"]) {
    const value = source[key]
    if (Array.isArray(value)) return value.length
  }
  for (const key of ["MentionCount", "NumMentions", "MentionedUsersCount"]) {
    const value = source[key]
    if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.floor(value))
  }
  return 0
}

function categoryOf(item: NotificationItem, reader?: string): Exclude<Category, "all"> {
  const metadata = record(item.Metadata) ?? {}
  const basic = record(metadata.BasicTransferTxindexMetadata)
  const creatorTransfer = record(metadata.CreatorCoinTransferTxindexMetadata)
  const diamond = basic?.DiamondLevel || creatorTransfer?.DiamondLevel || 0
  if (typeof diamond === "number" && diamond > 0) return diamond > 1 ? "diamondMany" : "diamond1"
  if (metadata.TxnType === "LIKE" || record(metadata.LikeTxindexMetadata) || (metadata.TxnType === "CREATE_POST_ASSOCIATION" && String(record(metadata.CreatePostAssociationTxindexMetadata)?.AssociationType ?? "").toUpperCase() === "REACTION")) return "reaction"
  if (record(metadata.FollowTxindexMetadata)) return "follow"
  if (metadata.TxnType === "BASIC_TRANSFER" || metadata.TxnType === "CREATOR_COIN" || metadata.TxnType === "CREATOR_COIN_TRANSFER" || record(metadata.CreatorCoinTxindexMetadata) || creatorTransfer) return "creatorCoin"
  const post = record(metadata.SubmitPostTxindexMetadata)
  if (post) {
    const affected = Array.isArray(metadata.AffectedPublicKeys) ? metadata.AffectedPublicKeys.map(record).filter(Boolean) : []
    const mentions = new Set(affected.filter(key => key?.Metadata === "MentionedPublicKeyBase58Check").map(key => key?.PublicKeyBase58Check).filter(key => typeof key === "string"))
    for (const key of affected) {
      if (!reader || key?.PublicKeyBase58Check !== reader) continue
      if (key.Metadata === "ParentPosterPublicKeyBase58Check") return "reply"
      if (key.Metadata === "MentionedPublicKeyBase58Check") return Math.max(mentions.size, mentionCount(post)) >= 6 ? "mention6" : "mention5"
      if (key.Metadata === "RepostedPublicKeyBase58Check") return "repost"
    }
    return "other"
  }
  if (record(metadata.NFTBidTxindexMetadata) || record(metadata.AcceptNFTBidTxindexMetadata) || record(metadata.NFTTransferTxindexMetadata) || record(metadata.CreateNFTTxindexMetadata) || record(metadata.UpdateNFTTxindexMetadata)) return "nft"
  return "other"
}

function shortKey(value: unknown, fallback: string) {
  if (typeof value !== "string" || value.length < 12) return fallback
  return `${value.slice(0, 8)}…${value.slice(-5)}`
}

function notificationDestination(item: NotificationItem, reader?: string) {
  const metadata = record(item.Metadata) ?? {}
  const category = categoryOf(item, reader)

  if (category === "follow") {
    const actor = metadata.TransactorPublicKeyBase58Check
    return typeof actor === "string" && PUBLIC_KEY_RE.test(actor)
      ? `/profile/${encodeURIComponent(actor)}`
      : null
  }

  if (category === "mention5" || category === "mention6" || category === "reply" || category === "repost") {
    const post = record(metadata.SubmitPostTxindexMetadata)
    const keys = category === "repost"
      ? ["RepostedPostHashHex", "RepostPostHashHex", "PostHashHex"]
      : ["PostHashHex", "PostHashBeingModifiedHex", "ParentPostHashHex"]
    const hash = firstHash(post, keys)
    return hash ? `/social?post=${encodeURIComponent(hash)}` : null
  }

  if (category === "reaction") {
    const like = record(metadata.LikeTxindexMetadata)
    const hash = firstHash(like, ["LikedPostHashHex", "PostHashHex"]) ?? firstHash(record(metadata.CreatePostAssociationTxindexMetadata), ["PostHashHex"])
    return hash ? `/social?post=${encodeURIComponent(hash)}` : null
  }

  if (category === "diamond1" || category === "diamondMany") {
    const basic = record(metadata.BasicTransferTxindexMetadata)
    const creatorTransfer = record(metadata.CreatorCoinTransferTxindexMetadata)
    const hash = firstHash(basic, ["PostHashHex"]) ?? firstHash(creatorTransfer, ["PostHashHex"])
    return hash ? `/social?post=${encodeURIComponent(hash)}` : null
  }

  if (category === "nft") {
    const nftMetadata = [
      record(metadata.NFTBidTxindexMetadata),
      record(metadata.AcceptNFTBidTxindexMetadata),
      record(metadata.NFTTransferTxindexMetadata),
      record(metadata.CreateNFTTxindexMetadata),
      record(metadata.UpdateNFTTxindexMetadata),
    ]
    for (const entry of nftMetadata) {
      const hash = firstHash(entry, ["NFTPostHashHex", "PostHashHex"])
      if (hash) return `/nft/${encodeURIComponent(hash)}`
    }
  }

  return null
}

// Ultra pattern: bounded, account-keyed, in-memory notification cache.
const notificationCache = new Map<string, NotificationResponse>()

export default function NotificationCenter({ language }: { language: ViaLanguage }) {
  const {locale,ui} = useUI()
  const extra: Record<string,string[]> = {"ta":["DeSo மூலம் உள்நுழைந்து உங்கள் கணக்கின் அறிவிப்புகளைப் பார்க்கவும்.","புதுப்பிக்கவும்","புதுப்பிக்கிறது…","அறிவிப்புகள் ஏற்றப்படுகின்றன…","சமீபத்திய அறிவிப்புகள் இல்லை."],"te":["మీ ఖాతా నోటిఫికేషన్లను చూడటానికి DeSo ద్వారా లాగిన్ చేయండి.","రిఫ్రెష్","రిఫ్రెష్ అవుతోంది…","నోటిఫికేషన్లు లోడ్ అవుతున్నాయి…","ఇటీవలి నోటిఫికేషన్లు లేవు."],"bn":["আপনার অ্যাকাউন্টের বিজ্ঞপ্তি দেখতে DeSo দিয়ে লগ ইন করুন।","রিফ্রেশ","রিফ্রেশ হচ্ছে…","বিজ্ঞপ্তি লোড হচ্ছে…","সাম্প্রতিক বিজ্ঞপ্তি নেই।"],"mr":["तुमच्या खात्याच्या सूचना पाहण्यासाठी DeSo ने लॉग इन करा.","रीफ्रेश","रीफ्रेश होत आहे…","सूचना लोड होत आहेत…","अलीकडील सूचना नाहीत."],"gu":["તમારા ખાતાની સૂચનાઓ જોવા DeSo વડે લૉગ ઇન કરો.","રીફ્રેશ","રીફ્રેશ થઈ રહ્યું છે…","સૂચનાઓ લોડ થઈ રહી છે…","તાજેતરની સૂચનાઓ નથી."],"kn":["ನಿಮ್ಮ ಖಾತೆಯ ಅಧಿಸೂಚನೆಗಳನ್ನು ನೋಡಲು DeSo ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಿ.","ರಿಫ್ರೆಶ್","ರಿಫ್ರೆಶ್ ಆಗುತ್ತಿದೆ…","ಅಧಿಸೂಚನೆಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ…","ಇತ್ತೀಚಿನ ಅಧಿಸೂಚನೆಗಳಿಲ್ಲ."],"ml":["നിങ്ങളുടെ അക്കൗണ്ടിലെ അറിയിപ്പുകൾ കാണാൻ DeSo വഴി പ്രവേശിക്കുക.","പുതുക്കുക","പുതുക്കുന്നു…","അറിയിപ്പുകൾ ലോഡ് ചെയ്യുന്നു…","സമീപകാല അറിയിപ്പുകളില്ല."],"pa":["ਆਪਣੇ ਖਾਤੇ ਦੀਆਂ ਸੂਚਨਾਵਾਂ ਵੇਖਣ ਲਈ DeSo ਨਾਲ ਲੌਗ ਇਨ ਕਰੋ।","ਤਾਜ਼ਾ ਕਰੋ","ਤਾਜ਼ਾ ਹੋ ਰਿਹਾ ਹੈ…","ਸੂਚਨਾਵਾਂ ਲੋਡ ਹੋ ਰਹੀਆਂ ਹਨ…","ਕੋਈ ਹਾਲੀਆ ਸੂਚਨਾ ਨਹੀਂ।"]}
  const row = extra[locale]
  const copy: Copy = {...COPY[language], notificationLabel:ui("alerts"), ...(row ? {login:row[0],refresh:row[1],refreshing:row[2],loadingNotifications:row[3],noRecent:row[4],close:ui("close"),copyLink:ui("link"),linkCopied:ui("copied"),rewardAction:ui("reward")} : {})}
  const categories = useMemo(() => (Object.keys(copy.categories) as Category[]).map((id) => ({ id, label: copy.categories[id] })), [copy])
  const [session, setSession] = useState<ViaModernIdentityUser | null>(null)
  const [items, setItems] = useState<NotificationItem[]>([])
  const filterCategoryIds = useMemo(() => categories.map((option) => option.id).filter((id): id is Exclude<Category, "all"> => id !== "all" && id !== "nft" && id !== "other"), [categories])
  const [activeCategories, setActiveCategories] = useState<Exclude<Category, "all">[]>(() => ["reaction", "diamond1", "diamondMany", "creatorCoin", "follow", "mention5", "mention6", "reply", "repost", "other"])
  const [preferencesHydratedFor, setPreferencesHydratedFor] = useState<string | null>(null)
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle")
  useEffect(() => {
    if (status !== "ready" || !session || visitSnapshotRef.current?.publicKey !== session.publicKey) return
    const indices = items.map(item => item.Index).filter(validNotificationIndex)
    if (!indices.length) return
    const publicKey = session.publicKey
    const latestIndex = Math.max(...indices)
    let viewed = document.visibilityState === "visible"
    const onVisible = () => { if (document.visibilityState === "visible") viewed = true }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
      if (viewed) acknowledgeNotificationVisit(publicKey, latestIndex)
    }
  }, [session?.publicKey, status, items])
  const [messageKey, setMessageKey] = useState<"loading" | "loaded" | "empty" | "error" | "">("")
  const [lastSeenIndex, setLastSeenIndex] = useState<number | null>(null)
  // Capture the notification boundary once per account visit, before any refresh
  // or filter interaction. This is observation only: never mark notifications read here.
  const visitSnapshotRef = useRef<{ publicKey: string; latestIndex: number; lastSeenIndex: number | null } | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [hasOlder, setHasOlder] = useState(true)
  const [qualityShield, setQualityShield] = useState(false)
  const [profiles, setProfiles] = useState<Record<string, ActorProfile>>({})
  const [collapsedRows, setCollapsedRows] = useState<Record<string, boolean>>({})
  const [showAll,setShowAll] = useState(false)
  const [attachments,setAttachments] = useState(false)
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const [expandedBodies, setExpandedBodies] = useState<Record<string, boolean>>({})
  const [postCache, setPostCache] = useState<Record<string, PublicPost | null>>({})
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [copiedPost, setCopiedPost] = useState<string | null>(null)
  const [rewardPost, setRewardPost] = useState<string | null>(null)
  const [rewardUsd, setRewardUsd] = useState("1.00")
  const [rewardMessage, setRewardMessage] = useState("")
  const [rewardBusy, setRewardBusy] = useState(false)
  const rewardLock=useRef(false)
  async function sendReward(post: PublicPost) {
    if (!session || rewardBusy || rewardLock.current || session.publicKey===post.publicKey) return
    const usd = Number(rewardUsd)
    if (!Number.isFinite(usd) || usd <= 0) { setRewardMessage(copy.rewardFailed); return }
    rewardLock.current=true
    setRewardBusy(true)
    setRewardMessage(copy.rewardSending)
    try {
      const rates = await fetchViaRates()
      if (isViaRateStale(rates.checkedAt) || !rates.rates?.USD || rates.rates.USD <= 0) throw new Error("RATE")
      const amountNanos = Math.round((usd / rates.rates.USD) * 1_000_000_000)
      if (!Number.isSafeInteger(amountNanos) || amountNanos < 1) throw new Error("AMOUNT")
      const key=session.publicKey
      if ((await identity.snapshot()).currentUser?.publicKey !== key) throw Error("Account changed")
      const result = await sendDeso({SenderPublicKeyBase58Check:key,RecipientPublicKeyOrUsername:post.publicKey,AmountNanos:amountNanos,TransactionFees:[]},{localConstruction:false})
      const txnHash = result.submittedTransactionResponse?.TxnHashHex
      if (!txnHash) throw new Error("Missing DeSo transaction hash")
      await waitForTransactionFound(txnHash)
      rewardLock.current=false
      setRewardBusy(false)
      setRewardMessage("Reward transaction found on DeSo.")
    } catch (error) {
      rewardLock.current=false
      setRewardBusy(false)
      setRewardMessage(error instanceof Error && error.message === "RATE" ? copy.rewardRateUnavailable : "Reward not confirmed. Check DeSo before retrying.")
    }
  }

  useEffect(() => {
    try {
      setQualityShield(window.localStorage.getItem(QUALITY_SHIELD_STORAGE_KEY) === "on")
    } catch {}
  }, [])

  useEffect(() => {
    return viaModernIdentity.subscribe(setSession)
  }, [])

  // Notification filters are display preferences only. Keep them local and
  // separate for each DeSo public key; never send them to the blockchain.
  useEffect(() => {
    const publicKey = session?.publicKey
    if (!publicKey) {
      setPreferencesHydratedFor(null)
      return
    }
    const defaults: Exclude<Category, "all">[] = ["reaction", "diamond1", "diamondMany", "creatorCoin", "follow", "mention5", "mention6", "reply", "repost", "other"]
    let selected = defaults
    try {
      const stored = window.localStorage.getItem(`via:notifications:filters:${publicKey}`)
      if (stored !== null) {
        const parsed: unknown = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          selected = defaults.filter((id) => parsed.includes(id))
        }
      }
    } catch {}
    setActiveCategories(selected)
    setPreferencesHydratedFor(publicKey)
  }, [session?.publicKey])

  useEffect(() => {
    const publicKey = session?.publicKey
    if (!publicKey || preferencesHydratedFor !== publicKey) return
    try {
      window.localStorage.setItem(`via:notifications:filters:${publicKey}`, JSON.stringify(activeCategories))
    } catch {}
  }, [session?.publicKey, preferencesHydratedFor, activeCategories])

  useEffect(() => {
    if (!session) {
      visitSnapshotRef.current = null
      setLastSeenIndex(null)
      setHasOlder(false)
      setExpandedKey(null)
      setShowAll(false)
      setAttachments(false)
      setCollapsedRows({})
      setPostCache({})
      setProfiles({})
      setItems([])
      setStatus("idle")
      setMessageKey("")
      return
    }

    const publicKey = session.publicKey
    if (visitSnapshotRef.current?.publicKey !== publicKey) {
      visitSnapshotRef.current = null
      setItems([])
      setLastSeenIndex(null)
      setHasOlder(false)
      setExpandedKey(null)
      setShowAll(false)
      setAttachments(false)
      setCollapsedRows({})
      setPostCache({})
      setProfiles({})
    }
    const controller = new AbortController()
    async function load() {
      const cached = notificationCache.get(publicKey)
      if (cached?.notifications) {
        setItems([...cached.notifications].sort((a, b) => (b.Index ?? -1) - (a.Index ?? -1)))
        setProfiles(current => ({ ...current, ...nativeActorProfiles(cached) }))
        setPostCache(current => ({ ...current, ...nativePostPreviews(cached) }))
      }
      setStatus("loading")
      setMessageKey("loading")
      try {
        const data = await readNativeNotifications(publicKey,-1,NOTIFICATIONS_PAGE_SIZE) as unknown as NotificationResponse
        // An account switch can abort a request after its response has arrived.
        // Never let that obsolete response update the visible account or snapshot.
        if (controller.signal.aborted) return
        if (!data.ok || !Array.isArray(data.notifications)) throw new Error(data.error || "NOTIFICATIONS_FAILED")
        notificationCache.delete(publicKey)
        notificationCache.set(publicKey, data)
        if (notificationCache.size > 4) {
          const oldest = notificationCache.keys().next().value
          if (oldest !== undefined) notificationCache.delete(oldest)
        }
        const ordered = [...data.notifications].sort((a, b) => (b.Index ?? -1) - (a.Index ?? -1))
        if (!visitSnapshotRef.current && ordered.length > 0) {
          const latestIndex = ordered.find((item) => typeof item.Index === "number" && Number.isSafeInteger(item.Index) && item.Index >= 0)?.Index
          if (typeof latestIndex === "number") {
            visitSnapshotRef.current = {
              publicKey,
              latestIndex,
              lastSeenIndex: typeof data.lastSeenIndex === "number" ? data.lastSeenIndex : null,
            }
          }
        }
        setProfiles(current => ({ ...current, ...nativeActorProfiles(data) }))
        setPostCache(current => ({ ...current, ...nativePostPreviews(data) }))
        setItems(ordered)
        setHasOlder(ordered.length === NOTIFICATIONS_PAGE_SIZE && (ordered.at(-1)?.Index ?? 0) > 1)
        setLastSeenIndex(typeof data.lastSeenIndex === "number" ? data.lastSeenIndex : null)
        setStatus("ready")
        setMessageKey(ordered.length ? "loaded" : "empty")
      } catch (error) {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) return
        setItems([])
        setStatus("error")
        setMessageKey("error")
      }
    }
    void load()
    return () => controller.abort()
  }, [session, refreshToken])

  useEffect(() => {
    const publicKeys = Array.from(new Set(items.map((item) => {
      const metadata = record(item.Metadata) ?? {}
      const value = metadata.TransactorPublicKeyBase58Check
      return typeof value === "string" && PUBLIC_KEY_RE.test(value) ? value : ""
    }).filter(Boolean))).slice(0, 32)

    const missing = publicKeys.filter((publicKey) => !profiles[publicKey])
    if (!missing.length) return

    const controller = new AbortController()
    void Promise.all(missing.map(async (publicKey) => {
      try {
        const response = await fetch(`/api/via/profile?identity=${encodeURIComponent(publicKey)}&compact=1`, {
          cache: "no-store",
          signal: controller.signal,
          headers: { Accept: "application/json" },
        })
        const data = response.ok ? await response.json() as ProfileResponse : null
        return [publicKey, data?.ok && data.profile ? data.profile : {}] as const
      } catch {
        return [publicKey, {}] as const
      }
    })).then((entries) => {
      if (!controller.signal.aborted) {
        setProfiles((current) => ({ ...current, ...Object.fromEntries(entries) }))
      }
    })

    return () => controller.abort()
  }, [items, profiles])

  // Read-only DeSo post previews: preload a bounded set of recent notifications.
  // Use SDK post previews first; request only missing posts.
  useEffect(() => {
    if (!session || !items.length) return
    const hashes = Array.from(new Set((showAll || attachments ? items : items.slice(0, 8)).map((item) => {
      const href = notificationDestination(item, session?.publicKey)
      return href?.startsWith("/social?post=") ? new URL(href, "https://viadeso.online").searchParams.get("post") : null
    }).filter((hash): hash is string => Boolean(hash))))
    const missing = hashes.filter((hash) => !Object.prototype.hasOwnProperty.call(postCache, hash))
    if (!missing.length) return
    const controller = new AbortController()
    void Promise.all(missing.map(async (hash) => {
      try {
        const response = await fetch(`/api/via/post?hash=${encodeURIComponent(hash)}`, { cache: "no-store", signal: controller.signal })
        const data = response.ok ? await response.json() as PostResponse : null
        return [hash, data?.ok && data.post ? data.post : null] as const
      } catch { return [hash, null] as const }
    })).then((entries) => {
      if (!controller.signal.aborted) setPostCache((current) => ({ ...current, ...Object.fromEntries(entries) }))
    })
    return () => controller.abort()
  }, [session, items, postCache, showAll, attachments])

  async function loadOlder() {
    if (!session || loadingOlder || !hasOlder || items.length === 0) return
    const indexes = items.map((item) => item.Index).filter((value): value is number => typeof value === "number" && Number.isInteger(value))
    if (!indexes.length) { setHasOlder(false); return }
    const oldestIndex = Math.min(...indexes)
    if (oldestIndex <= 1) { setHasOlder(false); return }
    const fetchStartIndex = oldestIndex - 1
    setLoadingOlder(true)
    try {
      const key=session.publicKey
      const data = await readNativeNotifications(key,fetchStartIndex,NOTIFICATIONS_PAGE_SIZE) as unknown as NotificationResponse
      if((await viaModernIdentity.currentUser())?.publicKey!==key)return
      if (!data.ok || !Array.isArray(data.notifications)) throw new Error(data.error || "NOTIFICATIONS_FAILED")
      const existing = new Set(items.map((item) => item.Index).filter((value): value is number => typeof value === "number"))
      const older = data.notifications.filter((item) => typeof item.Index !== "number" || !existing.has(item.Index))
      const olderIndexes = older.map(item => item.Index).filter(validNotificationIndex)
      const oldestOlderIndex = olderIndexes.length ? Math.min(...olderIndexes) : 0
      setProfiles(current => ({ ...current, ...nativeActorProfiles(data) }))
      setPostCache(current => ({ ...current, ...nativePostPreviews(data) }))
      setItems((current) => [...current, ...older].sort((a, b) => (b.Index ?? -1) - (a.Index ?? -1)))
      setHasOlder(data.notifications.length === NOTIFICATIONS_PAGE_SIZE && older.length > 0 && oldestOlderIndex > 1)
    } catch {
      setMessageKey("error")
    } finally {
      setLoadingOlder(false)
    }
  }

  function postHashFor(item: NotificationItem) {
    const href = notificationDestination(item, session?.publicKey)
    if (!href || !href.startsWith("/social?post=")) return null
    try {
      return new URL(href, "https://viadeso.online").searchParams.get("post")
    } catch {
      return null
    }
  }

  async function refreshReplyCount(hash: string) {
    try {
      const response = await fetch(`/api/via/post?hash=${encodeURIComponent(hash)}`, { cache: "no-store" })
      const data = response.ok ? await response.json() as PostResponse : null
      if (data?.ok && data.post?.postHash === hash) setPostCache(current => ({ ...current, [hash]: data.post! }))
    } catch { /* retain last confirmed count */ }
  }
  async function toggleExpanded(item: NotificationItem, rowKey: string, expanded: boolean) {
    setCollapsedRows(current => ({ ...current, [rowKey]: expanded }))
    if (expanded) {
      if (expandedKey === rowKey) setExpandedKey(null)
      return
    }

    setExpandedKey(rowKey)
    const hash = postHashFor(item)
    if (!hash || Object.prototype.hasOwnProperty.call(postCache, hash)) return

    try {
      const response = await fetch(`/api/via/post?hash=${encodeURIComponent(hash)}`, { cache: "no-store" })
      const data = response.ok ? await response.json() as PostResponse : null
      setPostCache((current) => ({ ...current, [hash]: data?.ok && data.post ? data.post : null }))
    } catch {
      setPostCache((current) => ({ ...current, [hash]: null }))
    }
  }

  const allCategoriesActive = filterCategoryIds.every((id) => activeCategories.includes(id))
  const actorActivityCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const item of items) {
      const metadata = record(item.Metadata) ?? {}
      const publicKey = metadata.TransactorPublicKeyBase58Check
      if (typeof publicKey === "string" && PUBLIC_KEY_RE.test(publicKey)) counts[publicKey] = (counts[publicKey] ?? 0) + 1
    }
    return counts
  }, [items])

  function qualityShieldHides(item: NotificationItem) {
    if (!qualityShield) return false
    const metadata = record(item.Metadata) ?? {}
    const publicKey = metadata.TransactorPublicKeyBase58Check
    if (typeof publicKey !== "string" || !PUBLIC_KEY_RE.test(publicKey)) return false
    const profile = profiles[publicKey]
    if (!profile) return false

    const repeatedBurst = (actorActivityCounts[publicKey] ?? 0) >= 4
    const weakProfile = profile.isVerified !== true
      && !profile.profilePic
      && profile.followersCount === 0
      && profile.numberOfHolders === 0

    return repeatedBurst && weakProfile
  }

  const visible = useMemo(
    () => items.filter((item) => activeCategories.includes(categoryOf(item, session?.publicKey)) && !qualityShieldHides(item)),
    [items, activeCategories, qualityShield, profiles, actorActivityCounts, session?.publicKey],
  )
  const shieldHiddenCount = useMemo(
    () => qualityShield ? items.filter((item) => qualityShieldHides(item)).length : 0,
    [items, qualityShield, profiles, actorActivityCounts],
  )

  function toggleCategory(id: Category) {
    if (id === "all") {
      setActiveCategories((current) => allCategoriesActive ? current.filter((id) => !filterCategoryIds.includes(id)) : Array.from(new Set([...current, ...filterCategoryIds])))
      return
    }
    if (id === "diamond1" || id === "diamondMany") {
      setActiveCategories((current) => {
        const bothActive = current.includes("diamond1") && current.includes("diamondMany")
        if (bothActive) return current.filter((value) => value !== "diamond1" && value !== "diamondMany")
        return filterCategoryIds.filter((value) => current.includes(value) || value === "diamond1" || value === "diamondMany")
      })
      return
    }
    setActiveCategories((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id])
  }
  const message = messageKey === "loading" ? copy.loadingNotifications
    : messageKey === "loaded" ? copy.recentLoaded(items.length)
    : messageKey === "empty" ? copy.noRecent
    : messageKey === "error" ? copy.unavailable
    : ""

  if (!session) {
    return <section className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-sm leading-6 text-zinc-400">{copy.login}</section>
  }

  return (
    <section className={`${styles.center} min-w-0 w-full max-w-full rounded-2xl border border-zinc-800 bg-zinc-950/60`} aria-label={copy.notificationLabel}>
      <div id="notification-controls" data-notification-controls className="sticky top-0 z-20 bg-zinc-950 flex flex-col border-b border-zinc-800 xl:flex-row-reverse xl:items-center xl:justify-between">
      <div className={`${styles.toolbar} flex flex-nowrap items-center justify-between gap-1 bg-zinc-950/95 px-2 py-0.5 max-sm:items-stretch sm:px-3`}>
        <div className={`${styles.controls} flex w-full min-w-0 flex-nowrap items-center justify-between gap-1 sm:w-auto sm:flex-wrap sm:justify-start sm:gap-2`}>
          <button
            type="button"
            onClick={() => setQualityShield((value) => {
              const next = !value
              try {
                window.localStorage.setItem(QUALITY_SHIELD_STORAGE_KEY, next ? "on" : "off")
              } catch {}
              return next
            })}
            title={qualityShield ? `Quality Shield on · ${shieldHiddenCount} hidden` : "Quality Shield off"}
            aria-label={qualityShield ? `Quality Shield on · ${shieldHiddenCount} hidden` : "Quality Shield off"}
            aria-pressed={qualityShield}
            className={`relative grid h-9 w-9 place-items-center rounded-full border sm:h-9 sm:w-9 text-white transition ${qualityShield ? "border-[#8fd4a9] bg-[#285f40]" : "border-[#9b9b9b] bg-[#9b9b9b]"}`}
          >
            {qualityShield ? <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <ShieldOff className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
            {qualityShield && shieldHiddenCount > 0 ? <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full border border-black bg-[#8fd4a9] px-1 text-[9px] font-bold leading-none text-black">{shieldHiddenCount}</span> : null}
          </button>
          <button type="button" onClick={() => setActiveCategories(allCategoriesActive ? [] : filterCategoryIds)} title={copy.selectAll} aria-label={copy.selectAll} aria-pressed={allCategoriesActive} className={`grid h-9 w-9 place-items-center rounded-full border sm:h-9 sm:w-9 text-white transition ${allCategoriesActive ? "border-[#8fd4a9] bg-[#285f40]" : "border-[#9b9b9b] bg-[#9b9b9b]"}`}>
            <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button type="button" onClick={() => setRefreshToken((value) => value + 1)} disabled={status === "loading"} title={copy.refresh} aria-label={copy.refresh} className="grid h-9 w-9 place-items-center rounded-full border sm:h-9 sm:w-9 border-[#8fd4a9] bg-[#285f40] text-white transition disabled:cursor-wait disabled:opacity-60">
            <RefreshCw className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${status === "loading" ? "animate-spin" : ""}`} />
          </button>
          <div className="hidden flex-col items-center gap-0.5 max-sm:flex">
            <div className="relative h-7 w-7 overflow-hidden rounded-full [&>button]:!absolute [&>button]:!inset-0 [&>button]:!z-0 [&>button]:!grid [&>button]:!h-7 [&>button]:!w-7 [&>button]:!min-h-0 [&>button]:!place-items-center [&>button]:!overflow-hidden [&>button]:!rounded-full [&>button]:!p-0 [&>button]:!text-[0] [&>button]:!leading-none [&>button>span]:!hidden [&>button>svg]:!m-0 [&>button>svg]:!h-4 [&>button>svg]:!w-4">
              <SponsorPlatform compact />
            </div>
            <span className="text-[8px] leading-[10px] text-zinc-500">Sponsor VIA</span>
          </div>
          <div className="hidden flex-col items-center gap-0.5 max-sm:flex">
            <Link href="/social" prefetch={false} aria-label={language === "Dutch" ? "Postkantoor" : language === "French" ? "Bureau de poste" : language === "Spanish" ? "Oficina de correos" : language === "Chinese" ? "邮局" : language === "Hindi" ? "डाकघर" : "Post Office"} title={language === "Dutch" ? "Postkantoor" : language === "French" ? "Bureau de poste" : language === "Spanish" ? "Oficina de correos" : language === "Chinese" ? "邮局" : language === "Hindi" ? "डाकघर" : "Post Office"} className="relative z-10 grid h-7 w-7 touch-manipulation place-items-center rounded-full border border-[#8fd4a9]/35 bg-[#050b08]/80 text-[#9adbb2]">
              <span className="text-lg font-light leading-none" aria-hidden="true">←</span>
            </Link>
            <span className="text-[8px] leading-[10px] text-zinc-500">{language === "Dutch" ? "Postkantoor" : language === "French" ? "Poste" : language === "Spanish" ? "Correos" : language === "Chinese" ? "邮局" : language === "Hindi" ? "डाकघर" : "Post Office"}</span>
          </div>
        </div>
      </div>

      <div className={`${styles.filters} min-w-0 bg-zinc-950/95 px-1 py-0 sm:px-2`} aria-label={copy.filters}>
        <div className={`${styles.filterRow} min-w-0`}>
          {([
            { id: "reaction", label: copy.categories.reaction, ids: ["reaction"] },
            { id: "diamond1", label: copy.categories.diamond1, ids: ["diamond1"] },
            { id: "diamondMany", label: copy.categories.diamondMany, ids: ["diamondMany"] },
            { id: "creatorCoin", label: copy.categories.creatorCoin, ids: ["creatorCoin"] },
            { id: "follow", label: copy.categories.follow, ids: ["follow"] },
            { id: "mention5", label: copy.categories.mention5, ids: ["mention5"] },
            { id: "mention6", label: copy.categories.mention6, ids: ["mention6"] },
            { id: "reply", label: copy.categories.reply, ids: ["reply"] },
            { id: "repost", label: copy.categories.repost, ids: ["repost"] },
          ] as { id: Exclude<Category, "all">; label: string; ids: Exclude<Category, "all">[] }[]).map((option) => {
            const active = option.ids.every((id) => activeCategories.includes(id))
            return <button key={option.id} type="button" aria-pressed={active} onClick={() => {
              setActiveCategories((current) => {
                const allActive = option.ids.every((id) => current.includes(id))
                return allActive ? current.filter((id) => !option.ids.includes(id)) : Array.from(new Set([...current, ...option.ids]))
              })
            }} title={option.label} aria-label={option.label} className={`${styles.filter} relative inline-flex items-center justify-center text-[11px] font-semibold transition`}>
              <span aria-hidden="true"><CategoryIcon category={option.id} className="h-5 w-5" /></span>
            </button>
          })}
        </div>
      </div>

      </div>

      <div className="flex flex-wrap gap-2 px-3 py-2">
        <button type="button" aria-pressed={showAll} onClick={()=>{setShowAll(v=>!v);setCollapsedRows({});setExpandedKey(null)}} className="min-h-11 rounded-xl border border-emerald-500/40 px-3 text-sm">{language === "Dutch" ? (showAll ? "Inklappen" : "Uitklappen") : (showAll ? "Collapse" : "Expand")}</button>
        <button type="button" aria-pressed={attachments} onClick={()=>{setAttachments(v=>!v);setCollapsedRows({})}} className="min-h-11 rounded-xl border border-emerald-500/40 px-3 text-sm">{language === "Dutch" ? (attachments ? "Bijlagen verbergen" : "Bijlagen tonen") : (attachments ? "Hide attachments" : "Show attachments")}</button>
      </div>
      <p className={status === "error" ? "px-3 py-1 text-xs text-amber-300" : "sr-only"} role="status">{message}</p>

      <div className="mt-1 sm:mt-2 sm:divide-y sm:divide-zinc-800">
        {status === "loading" ? <div className="px-4 py-5 text-sm text-zinc-500 sm:px-5">{copy.loading}</div> : null}
        {status === "ready" && visible.length === 0 ? <div className="px-4 py-5 text-sm text-zinc-500 sm:px-5">{copy.nothing}</div> : null}
        {visible.map((item, index) => {
          const itemCategory = categoryOf(item, session?.publicKey)
          const unread = typeof item.Index === "number" && lastSeenIndex !== null && item.Index > lastSeenIndex
          const destination = notificationDestination(item, session?.publicKey)
          const metadata = record(item.Metadata) ?? {}
          const actorPublicKey = typeof metadata.TransactorPublicKeyBase58Check === "string" && PUBLIC_KEY_RE.test(metadata.TransactorPublicKeyBase58Check)
            ? metadata.TransactorPublicKeyBase58Check
            : ""
          const profile = actorPublicKey ? profiles[actorPublicKey] ?? {} : {}
          const username = profile.username?.trim().replace(/^@/, "")
          const actor = username ? `@${username}` : shortKey(actorPublicKey || metadata.TransactorPublicKeyBase58Check, copy.actor)
          const rowKey = `${item.Index ?? "n"}-${index}`
          const isCreatorPost = itemCategory === "reply" || itemCategory === "mention5" || itemCategory === "mention6" || itemCategory === "repost"
          const expanded = !collapsedRows[rowKey] && (((showAll || attachments) && Boolean(postHashFor(item))) || expandedKey === rowKey || (isCreatorPost && index < 8 && Boolean(postHashFor(item))))
          const postHash = postHashFor(item)
          const post = postHash ? postCache[postHash] : undefined
          return <article key={rowKey} className={`${styles.row} mx-1 mb-1 grid grid-cols-[34px_minmax(0,1fr)] gap-2 rounded-xl border px-2 py-1.5 transition sm:mx-0 sm:mb-0 sm:rounded-none sm:border-x-0 sm:border-b-0 sm:grid-cols-[46px_minmax(0,1fr)] sm:gap-3 sm:px-4 sm:py-2 ${unread ? "border-[#285f40]/70 bg-[#0b1510]/70" : "border-zinc-800 bg-black/10"}`}>
            <Link href={actorPublicKey ? `/profile/${encodeURIComponent(actorPublicKey)}` : destination || "/notifications"} aria-label={actorPublicKey ? `Open creator profile ${actor}` : copy.actor} className="relative block h-8 w-8 sm:h-11 sm:w-11">
              {profile.profilePic ? <img src={profile.profilePic} alt="" referrerPolicy="no-referrer" className="h-full w-full rounded-full border border-zinc-700 object-cover" /> : <div aria-hidden="true" className={`grid h-full w-full place-items-center rounded-full border text-base font-bold ${unread ? "border-[#8fd4a9] bg-[#285f40] text-white" : "border-[#8e8e8e] bg-[#8e8e8e] text-white"}`}><CategoryIcon category={itemCategory} className="h-5 w-5" /></div>}
              <span aria-hidden="true" className="absolute -bottom-1 -right-1 grid h-4 w-4 sm:h-5 sm:w-5 place-items-center rounded-full border border-zinc-700 bg-black text-white"><CategoryIcon category={itemCategory} className="h-3 w-3" /></span>
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {actorPublicKey ? <Link href={`/profile/${encodeURIComponent(actorPublicKey)}`} className="truncate text-[13px] font-semibold text-zinc-100 hover:text-[#9adbb2] sm:text-sm">{actor}</Link> : <strong className="truncate text-[13px] font-semibold text-zinc-100 sm:text-sm">{actor}</strong>}
                <span className={`${styles.category} text-[10px] font-semibold uppercase tracking-[0.06em] text-[#7dbb93] sm:text-[11px] sm:tracking-[0.08em]`}>{copy.categories[itemCategory]}</span>
                {unread ? <span className="inline-flex items-center gap-1 rounded-full border border-[#285f40] px-2 py-0.5 text-[10px] text-[#9adbb2]"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />{copy.fresh}</span> : null}
              </div>
              <p className="mt-0 text-[12px] leading-4 text-zinc-400 sm:mt-1 sm:text-sm sm:leading-5">{copy.descriptions[itemCategory](actor)}</p>
              {destination && !(expanded && postHash) ? <button type="button" onClick={() => void toggleExpanded(item, rowKey, expanded)} className="mt-1 min-h-9 rounded-lg px-2 text-xs text-[#9adbb2] hover:bg-white/10">{expanded ? copy.close : copy.open}</button> : null}
              {expanded && postHash ? <div className={`${styles.post} relative mt-1 border-t border-zinc-800/70 pt-1`}>
                <button type="button" title={copy.close} aria-label={copy.close} onClick={() => void toggleExpanded(item, rowKey, expanded)} className="absolute right-0 top-0 grid size-9 place-items-center rounded-lg text-zinc-400 hover:bg-white/10"><span aria-hidden="true">×</span></button>
                {post === undefined ? <p className="text-xs text-zinc-500">{copy.loading}</p> : post ? <>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 min-h-9 pr-10"><p className="min-w-0 break-words text-xs font-semibold text-zinc-300">@{post.username?.replace(/^@/, "") || shortKey(post.publicKey, copy.actor)}</p>{Number.isFinite(post.timestampNanos) && post.timestampNanos > 0 && Number.isFinite(new Date(post.timestampNanos / 1_000_000).getTime()) ? <time data-via-post-time dateTime={new Date(post.timestampNanos / 1_000_000).toISOString()} title={language === "Dutch" ? "Geplaatst op (lokale tijd)" : "Posted at (local time)"} className="text-xs tabular-nums text-zinc-400">{new Date(post.timestampNanos / 1_000_000).toLocaleString(language === "Dutch" ? "nl-NL" : language === "French" ? "fr-FR" : language === "Spanish" ? "es-ES" : language === "Chinese" ? "zh-CN" : language === "Hindi" ? "hi-IN" : "en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time> : null}</div>
                  {post.postExtraData ? <PostSource extra={post.postExtraData} /> : null}{parseBlog(post.postExtraData) ? <BlogContent extra={post.postExtraData} ops={parseBlog(post.postExtraData)!} /> : post.body ? <>
                    <p id={`notification-body-${rowKey}`} className={`${expandedBodies[rowKey] ? "" : styles.bodyPreview} mt-0.5 whitespace-pre-wrap text-sm leading-5 text-zinc-200`}>{post.body}</p>
                    {post.body.length > 240 || post.body.split("\n").length > 5 ? <button type="button" className={styles.readMore} aria-expanded={Boolean(expandedBodies[rowKey])} aria-controls={`notification-body-${rowKey}`} onClick={() => setExpandedBodies(current => ({ ...current, [rowKey]: !current[rowKey] }))}>{expandedBodies[rowKey] ? BODY_LABELS[language].less : BODY_LABELS[language].more}</button> : null}
                  </> : null}
                  {(attachments || expandedKey === rowKey) && post.imageUrls?.length ? <div className="mt-3 grid gap-2 sm:grid-cols-2">{post.imageUrls.filter(url => !blogMediaUrls(parseBlog(post.postExtraData), post.postExtraData).has(url)).map((url) => <img key={url} src={url} alt="" loading="lazy" className="max-h-72 w-full rounded-xl object-contain" />)}</div> : null}
                  {(attachments || expandedKey === rowKey) && post.videoUrls?.length ? <div className="mt-3 space-y-2">{post.videoUrls.filter(url => { try { return new URL(url).protocol === "https:" } catch { return false } }).map(url => <PostVideo key={url} url={url} />)}</div> : null}
                  {post.RepostedPostEntryResponse && !post.RepostedPostEntryResponse.IsHidden ? <div className="mt-3 rounded-xl border border-emerald-500/30 p-3"><Link href={"/social?post="+encodeURIComponent(post.RepostedPostEntryResponse.PostHashHex)} className="text-sm text-emerald-300">@{post.RepostedPostEntryResponse.ProfileEntryResponse?.Username || shortKey(post.RepostedPostEntryResponse.PosterPublicKeyBase58Check,copy.actor)}</Link><p className="whitespace-pre-wrap break-words text-sm">{post.RepostedPostEntryResponse.Body}</p>{(attachments || expandedKey === rowKey) ? <>{(post.RepostedPostEntryResponse.ImageURLs ?? []).filter(url=>url.startsWith("https://")).map(url=><img key={url} src={url} alt="" loading="lazy" className="mx-auto max-h-[360px] max-w-full rounded-xl object-contain"/>)}{(post.RepostedPostEntryResponse.VideoURLs ?? []).filter(url=>url.startsWith("https://")).map(url=><PostVideo key={url} url={url}/>)}</> : null}</div> : null}                  {isCreatorPost && actorPublicKey === post.publicKey ? <><div data-via-post-actions className="mt-1 flex flex-wrap items-start gap-1 pt-1"><ScrollTopButton />
                    <button
                      type="button"
                      onClick={() => setReplyingTo((current) => current === post.postHash ? null : post.postHash)}
                      title={copy.replyAction}
                      aria-label={copy.replyAction}
                      aria-pressed={replyingTo === post.postHash}
                      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full border px-2 text-xs transition ${replyingTo === post.postHash ? "border-[#8fd4a9] bg-[#285f40] text-white" : "border-zinc-800 text-zinc-300 hover:border-[#8fd4a9] hover:text-white"}`}
                    >
                      <MessageSquare className="h-4 w-4" />{typeof post.commentCount === "number" ? <span>{post.commentCount}</span> : null}
                    </button>
                    <RepostButton quotedPost={post} postHash={post.postHash} initialCount={0} variant="icon" />
                    <DiamondButton postHash={post.postHash} receiverPublicKey={post.publicKey} initialCount={post.diamondCount} variant="icon" />
                    <LikeButton postHash={post.postHash} initialCount={post.likeCount} variant="icon" />
                    <PostShareButton postHash={post.postHash} />
                    <LocalSaveButton postHash={post.postHash} body={post.body ?? ""} publicKey={post.publicKey} timestampNanos={post.timestampNanos ?? 0} />
                    <PostActionsMenu postHash={post.postHash} body={post.body ?? ""} publicKey={post.publicKey} authenticated onReward={() => { setRewardPost(current => current === post.postHash ? null : post.postHash); setRewardMessage("") }} />
                  </div>
                  {rewardPost === post.postHash ? <div className="mt-3 rounded-xl border border-[#285f40]/70 bg-[#07110b] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-xs text-zinc-400" htmlFor={`reward-${post.postHash}`}>{copy.rewardAmount}</label>
                      <div className="flex items-center rounded-lg border border-zinc-700 bg-black/30 px-2">
                        <span className="text-sm text-zinc-400">$</span>
                        <input id={`reward-${post.postHash}`} value={rewardUsd} onChange={(event) => setRewardUsd(event.target.value)} inputMode="decimal" className="w-20 bg-transparent px-1.5 py-1.5 text-sm text-white outline-none" aria-label={copy.rewardAmount} />
                      </div>
                      <span className="min-w-0 truncate text-[11px] text-zinc-500">@{post.username?.replace(/^@/, "") || shortKey(post.publicKey, copy.actor)}</span>
                      <button type="button" disabled={rewardBusy} onClick={() => void sendReward(post)} title={copy.rewardSend} aria-label={copy.rewardSend} className="inline-flex h-8 items-center gap-1 rounded-full border border-[#8fd4a9] bg-[#285f40] px-3 text-xs font-semibold text-white disabled:opacity-50">
                        <ArrowUpRight className="h-3.5 w-3.5" /><span>{rewardUsd ? `${rewardUsd}` : "$"}</span>
                      </button>
                    </div>
                    {rewardMessage ? <p className="mt-2 text-[11px] text-zinc-400" role="status">{rewardMessage}</p> : null}
                  </div> : null}
                  {replyingTo === post.postHash ? <div className="mt-3"><PostComposer parentStakeID={post.postHash} compact onDone={() => { setReplyingTo(null); void refreshReplyCount(post.postHash) }} /></div> : null}</> : null}
                </> : <p className="text-xs text-zinc-500">{copy.postUnavailable}</p>}
              </div> : expanded && destination ? <div className="mt-3 rounded-xl border border-zinc-800 bg-black/25 p-3 text-xs text-zinc-500">{destination}</div> : null}
            </div>
          </article>
        })}
        {status === "ready" && hasOlder && items.length > 0 ? <div className="px-4 py-4 text-center sm:px-5"><button type="button" onClick={() => void loadOlder()} disabled={loadingOlder} className="rounded-full border border-[#8fd4a9]/45 px-4 py-2 text-xs text-[#9adbb2] disabled:opacity-50">{loadingOlder ? copy.loading : (language === "Dutch" ? "Meer laden" : "Load more")}</button></div> : null}
      </div>
    </section>
  )
}
