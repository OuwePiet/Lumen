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
    kicker: "VIA Ôö¼├Ç EXTERNE OPSLAG",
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
    kicker: "VIA Ôö¼├Ç EXTERNAL STORAGE",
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
    kicker: "VIA Ôö¼├Ç STOCKAGE EXTERNE",
    title: "Stockage sans serveur VIA propre",
    intro: "Pour les fichiers volumineux, mÔö£┬«dias, documents, archives et collections, VIA utilise un stockage externe. Votre fichier reste chez le fournisseur choisi; VIA n'agit pas comme fournisseur de stockage.",
    visitorTitle: "Pour les visiteurs",
    visitorText: "Besoin uniquement d'un stockage externe fiable? Ouvrez directement le fournisseur. Aucun compte DeSo n'est requis.",
    visitorAction: "Ouvrir le stockage externe",
    communityTitle: "Pour les membres de la communautÔö£┬«",
    communityText: "Utilisez le mÔö£┬¼me stockage externe pour vos fichiers crÔö£┬«ateur, mÔö£┬«dias et archives. Pour le travail crÔö£┬«ateur VIA, poursuivez ensuite dans Studio; les actions on-chain restent via DeSo Identity.",
    communityAction: "Ouvrir VIA Studio",
    priceTitle: "Tarif de base R2 actuel",
    free: "10 GB-mois inclus chaque mois",
    paid: "$0,015 par GB-mois au-delÔö£├í du stockage inclus",
    egress: "Egress Internet: gratuit",
    operations: "Les opÔö£┬«rations d'upload, lecture et liste peuvent Ôö£┬¼tre facturÔö£┬«es sÔö£┬«parÔö£┬«ment par le fournisseur.",
    note: "Le fournisseur affiche toujours le prix et les conditions en vigueur. VIA ne conserve pas sa propre copie du fichier ici.",
    providerAction: "Voir les tarifs actuels",
    back: "Retour Ôö£├í VIA",
  },
  Spanish: {
    kicker: "VIA Ôö¼├Ç ALMACENAMIENTO EXTERNO",
    title: "Almacenamiento sin servidor propio de VIA",
    intro: "Para archivos grandes, medios, documentos, archivos y colecciones, VIA utiliza almacenamiento externo. Tu archivo permanece con el proveedor elegido; VIA no actÔö£Ôòæa como proveedor de almacenamiento.",
    visitorTitle: "Para visitantes",
    visitorText: "Ôö¼ÔöÉSolo necesitas almacenamiento externo fiable? Abre directamente el proveedor. No necesitas una cuenta DeSo.",
    visitorAction: "Abrir almacenamiento externo",
    communityTitle: "Para miembros de la comunidad",
    communityText: "Usa el mismo almacenamiento externo para archivos de creador, medios y archivos. Para trabajo de creador en VIA, continÔö£Ôòæa despuÔö£┬«s en Studio; las acciones on-chain siguen usando DeSo Identity.",
    communityAction: "Ir a VIA Studio",
    priceTitle: "Precio base actual de R2",
    free: "10 GB-mes incluidos cada mes",
    paid: "$0,015 por GB-mes por encima del almacenamiento incluido",
    egress: "Egress a Internet: gratis",
    operations: "Las operaciones de subida, lectura y listado pueden cobrarse aparte por el proveedor.",
    note: "El proveedor siempre muestra el precio y las condiciones actuales. VIA no conserva aquÔö£┬í una copia propia del archivo.",
    providerAction: "Ver precios actuales del proveedor",
    back: "Volver a VIA",
  },
  Hindi: {
    kicker: "VIA Ôö¼├Ç ├ô├▒┬╝├ô├▒┬Ñ├ô├▒Ôòú├ô├▒Ôûæ├ô├æ├ç ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú",
    title: "VIA ├ô├▒├▓├ô├æ├º ├ô├▒├á├ô├▒┬¼├ô├▒┬┐├ô├æ├º ├ô├▒┬®├ô├▒Ôûæ├ô├æ├¼├ô├▒├ü├ô├▒Ôûæ ├ô├▒├▓├ô├æ├º ├ô├▒┬╝├ô├▒ÔöÉ├ô├▒┬┐├ô├▒┬Ñ ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú",
    intro: "├ô├▒┬╝├ô├▒├¡├ô├▒ÔòØ├ô├æ├ç ├ô├▒┬¢├ô├▒┬Ñ├ô├▒├º├ô├▒Ôûô├ô├æ├»├ô├▒├®, ├ô├▒┬½├ô├æ├ç├ô├▒├¡├ô├▒ÔöÉ├ô├▒┬╗├ô├▒┬Ñ, ├ô├▒┬¬├ô├▒┬®├ô├æ├¼├ô├▒├▒├ô├▒┬Ñ├ô├▒├ü├ô├æ├º├ô├▒┬ú├ô├▒ÔòØ├ô├æ├»├ô├▒├®, ├ô├▒├á├ô├▒┬í├ô├▒ÔöÉ├ô├▒Ôûô├ô├æ├º├ô├▒├╗├ô├æ├»├ô├▒├® ├ô├▒├Â├ô├▒Ôûæ ├ô├▒┬®├ô├▒├®├ô├▒├╣├ô├æ├¼├ô├▒Ôûæ├ô├▒Ôòú├ô├æ├»├ô├▒├® ├ô├▒├▓├ô├æ├º ├ô├▒Ôûô├ô├▒ÔöÉ├ô├▒├à VIA ├ô├▒┬╝├ô├▒┬Ñ├ô├▒Ôòú├ô├▒Ôûæ├ô├æ├ç ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒├▓├ô├▒┬Ñ ├ô├▒├½├ô├▒┬¼├ô├▒┬╗├ô├æ├»├ô├▒├╣ ├ô├▒├▓├ô├▒Ôûæ├ô├▒├▒├ô├▒┬Ñ ├ô├▒Ôòú├ô├æ├¬├ô├æ├▒ ├ô├▒├Ñ├ô├▒┬¼├ô├▒├▓├ô├æ├ç ├ô├▒┬¢├ô├▒┬Ñ├ô├▒├º├ô├▒Ôûô ├ô├▒├£├ô├æ├╝├ô├▒┬┐├ô├æ├º ├ô├▒├╣├ô├▒├à ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒┬¬├ô├▒┬Ñ├ô├▒├▒├ô├▒┬Ñ ├ô├▒├▓├ô├æ├º ├ô├▒┬¼├ô├▒┬Ñ├ô├▒┬® ├ô├▒Ôûæ├ô├▒Ôòú├ô├▒├▒├ô├æ├ç ├ô├▒Ôòú├ô├æ├¬; VIA ├ô├▒┬®├ô├æ├¼├ô├▒├ü├ô├▒┬╗├ô├▒├® ├ô├▒├▓├ô├æ├» ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒┬¬├ô├▒┬Ñ├ô├▒├▒├ô├▒┬Ñ ├ô├▒├▓├ô├æ├º ├ô├▒Ôûæ├ô├æ├®├ô├▒┬¼ ├ô├▒┬½├ô├æ├º├ô├▒├® ├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒┬®├ô├æ├¼├ô├▒├▒├ô├æ├╝├ô├▒├▒ ├ô├▒┬┐├ô├▒Ôòú├ô├æ├ç├ô├▒├® ├ô├▒├▓├ô├▒Ôûæ├ô├▒├▒├ô├▒┬Ñ├ô├æ├▒",
    visitorTitle: "├ô├▒├ü├ô├▒ÔöÉ├ô├▒┬ú├ô├▒ÔòØ├ô├▒ÔöÉ├ô├▒ãÆ├ô├▒Ôûæ├ô├æ├¼├ô├▒┬® ├ô├▒├▓├ô├æ├º ├ô├▒Ôûô├ô├▒ÔöÉ├ô├▒├à",
    visitorText: "├ô├▒├▓├ô├æ├º├ô├▒├ü├ô├▒Ôûô ├ô├▒┬í├ô├▒Ôûæ├ô├æ├»├ô├▒┬®├ô├æ├º├ô├▒┬½├ô├▒├®├ô├▒┬¬ ├ô├▒┬╝├ô├▒┬Ñ├ô├▒Ôòú├ô├▒Ôûæ├ô├æ├ç ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒├£├ô├▒┬Ñ├ô├▒Ôòú├ô├▒ÔöÉ├ô├▒├à? ├ô├▒┬╝├ô├▒┬Ñ├ô├▒Ôòú├ô├▒Ôûæ├ô├æ├ç ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒┬¬├ô├▒┬Ñ├ô├▒├▒├ô├▒┬Ñ ├ô├▒├▓├ô├æ├» ├ô├▒┬®├ô├æ├ç├ô├▒┬║├ô├æ├º ├ô├▒├╗├ô├æ├»├ô├▒Ôûô├ô├æ├º├ô├▒├®├ô├æ├▒ ├ô├▒├º├ô├▒┬®├ô├▒├▓├ô├æ├º ├ô├▒Ôûô├ô├▒ÔöÉ├ô├▒├à DeSo ├ô├▒├á├ô├▒├▓├ô├▒┬Ñ├ô├▒├½├ô├▒├®├ô├▒ãÆ ├ô├▒├Ñ├ô├▒├ü├ô├▒├é├ô├æ├¼├ô├▒┬╗├ô├▒├▓ ├ô├▒┬┐├ô├▒Ôòú├ô├æ├ç├ô├▒├® ├ô├▒Ôòú├ô├æ├¬├ô├æ├▒",
    visitorAction: "├ô├▒┬╝├ô├▒┬Ñ├ô├▒Ôòú├ô├▒Ôûæ├ô├æ├ç ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒├╗├ô├æ├»├ô├▒Ôûô├ô├æ├º├ô├▒├®",
    communityTitle: "├ô├▒├▓├ô├▒┬½├ô├æ├¼├ô├▒┬╗├ô├æ├╝├ô├▒┬┐├ô├▒ÔöÉ├ô├▒ãÆ├ô├æ├ç ├ô├▒┬®├ô├▒┬¬├ô├▒┬®├ô├æ├¼├ô├▒┬╗├ô├æ├»├ô├▒├® ├ô├▒├▓├ô├æ├º ├ô├▒Ôûô├ô├▒ÔöÉ├ô├▒├à",
    communityText: "├ô├▒├▓├ô├æ├¼├ô├▒Ôûæ├ô├▒ÔöÉ├ô├▒├à├ô├▒ãÆ├ô├▒Ôûæ ├ô├▒┬¢├ô├▒┬Ñ├ô├▒├º├ô├▒Ôûô├ô├æ├»├ô├▒├®, ├ô├▒┬½├ô├æ├ç├ô├▒├¡├ô├▒ÔöÉ├ô├▒┬╗├ô├▒┬Ñ ├ô├▒├Â├ô├▒Ôûæ ├ô├▒├á├ô├▒┬í├ô├▒ÔöÉ├ô├▒Ôûô├ô├æ├º├ô├▒├╗├ô├æ├»├ô├▒├® ├ô├▒├▓├ô├æ├º ├ô├▒Ôûô├ô├▒ÔöÉ├ô├▒├à ├ô├▒├½├ô├▒┬®├ô├æ├ç ├ô├▒┬╝├ô├▒┬Ñ├ô├▒Ôòú├ô├▒Ôûæ├ô├æ├ç ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒├▓├ô├▒┬Ñ ├ô├▒├½├ô├▒┬¼├ô├▒┬╗├ô├æ├»├ô├▒├╣ ├ô├▒├▓├ô├▒Ôûæ├ô├æ├º├ô├▒├®├ô├æ├▒ VIA ├ô├▒├▓├ô├æ├¼├ô├▒Ôûæ├ô├▒ÔöÉ├ô├▒├à├ô├▒ãÆ├ô├▒Ôûæ ├ô├▒├▓├ô├▒┬Ñ├ô├▒Ôûæ├ô├æ├¼├ô├▒┬╗ ├ô├▒├▓├ô├æ├º ├ô├▒Ôûô├ô├▒ÔöÉ├ô├▒├à ├ô├▒├º├ô├▒┬®├ô├▒├▓├ô├æ├º ├ô├▒┬╝├ô├▒┬Ñ├ô├▒┬¬ Studio ├ô├▒┬½├ô├æ├º├ô├▒├® ├ô├▒┬ú├ô├▒┬Ñ├ô├▒├à├ô├▒├╝; on-chain ├ô├▒├▓├ô├▒┬Ñ├ô├▒Ôûæ├ô├æ├¼├ô├▒┬╗ DeSo Identity ├ô├▒├▓├ô├æ├º ├ô├▒┬½├ô├▒┬Ñ├ô├▒┬║├ô├æ├¼├ô├▒┬╗├ô├▒┬½ ├ô├▒┬®├ô├æ├º ├ô├▒Ôòú├ô├æ├ç ├ô├▒Ôòú├ô├æ├»├ô├▒├▒├ô├æ├º ├ô├▒Ôòú├ô├æ├¬├ô├▒├®├ô├æ├▒",
    communityAction: "VIA Studio ├ô├▒┬¼├ô├▒Ôûæ ├ô├▒┬ú├ô├▒┬Ñ├ô├▒├à├ô├▒├╝",
    priceTitle: "├ô├▒┬½├ô├æ├«├ô├▒┬ú├ô├æ├®├ô├▒┬¬├ô├▒┬Ñ R2 ├ô├▒├Ñ├ô├▒┬║├ô├▒┬Ñ├ô├▒Ôûæ ├ô├▒┬½├ô├æ├®├ô├▒Ôûô├ô├æ├¼├ô├▒┬╗",
    free: "├ô├▒Ôòú├ô├▒Ôûæ ├ô├▒┬½├ô├▒Ôòú├ô├æ├ç├ô├▒┬┐├ô├æ├º 10 GB-month ├ô├▒├é├ô├▒┬Ñ├ô├▒┬½├ô├▒ÔöÉ├ô├▒Ôûô",
    paid: "├ô├▒├é├ô├▒┬Ñ├ô├▒┬½├ô├▒ÔöÉ├ô├▒Ôûô ├ô├▒┬®├ô├æ├¼├ô├▒ãÆ├ô├æ├»├ô├▒Ôûæ├ô├æ├º├ô├▒┬ú ├ô├▒┬®├ô├æ├º ├ô├▒├¿├ô├▒┬¼├ô├▒Ôûæ $0.015 ├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒├▒├ô├▒ÔöÉ GB-month",
    egress: "Internet egress: ├ô├▒┬┐├ô├▒ÔöÉ├ô├▒├ó├ô├▒├é├ô├æ├╝├ô├▒Ôûô├ô├æ├¼├ô├▒├▓",
    operations: "Upload, read ├ô├▒├Â├ô├▒Ôûæ list operations ├ô├▒├▓├ô├æ├º ├ô├▒Ôûô├ô├▒ÔöÉ├ô├▒├à ├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒┬¬├ô├▒┬Ñ├ô├▒├▒├ô├▒┬Ñ ├ô├▒├á├ô├▒Ôûô├ô├▒├╣ ├ô├▒├é├ô├æ├╝├ô├▒Ôûô├ô├æ├¼├ô├▒├▓ ├ô├▒Ôûô├ô├æ├º ├ô├▒┬®├ô├▒├▓├ô├▒├▒├ô├▒┬Ñ ├ô├▒Ôòú├ô├æ├¬├ô├æ├▒",
    note: "├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒┬¬├ô├▒┬Ñ├ô├▒├▒├ô├▒┬Ñ ├ô├▒Ôòú├ô├▒┬½├ô├æ├º├ô├▒├é├ô├▒┬Ñ ├ô├▒┬½├ô├æ├«├ô├▒┬ú├ô├æ├®├ô├▒┬¬├ô├▒┬Ñ ├ô├▒├▓├ô├æ├ç├ô├▒┬½├ô├▒├▒ ├ô├▒├Â├ô├▒Ôûæ ├ô├▒├é├ô├▒Ôûæ├ô├æ├¼├ô├▒├▒├ô├æ├º├ô├▒├® ├ô├▒┬¬├ô├▒ÔöÉ├ô├▒├╗├ô├▒┬Ñ├ô├▒├▒├ô├▒┬Ñ ├ô├▒Ôòú├ô├æ├¬├ô├æ├▒ VIA ├ô├▒┬╗├ô├▒Ôòú├ô├▒┬Ñ├ô├▒├╝ ├ô├▒├Ñ├ô├▒┬¼├ô├▒├▓├ô├æ├ç ├ô├▒┬¢├ô├▒┬Ñ├ô├▒├º├ô├▒Ôûô ├ô├▒├▓├ô├æ├ç ├ô├▒├á├ô├▒┬¼├ô├▒┬┐├ô├æ├ç ├ô├▒├▓├ô├æ├½├ô├▒┬¼├ô├æ├ç ├ô├▒┬┐├ô├▒Ôòú├ô├æ├ç├ô├▒├® ├ô├▒Ôûæ├ô├▒├╗├ô├▒├▒├ô├▒┬Ñ├ô├æ├▒",
    providerAction: "├ô├▒┬½├ô├æ├«├ô├▒┬ú├ô├æ├®├ô├▒┬¬├ô├▒┬Ñ ├ô├▒┬¼├ô├æ├¼├ô├▒Ôûæ├ô├▒┬¬├ô├▒┬Ñ├ô├▒├▒├ô├▒┬Ñ ├ô├▒┬½├ô├æ├®├ô├▒Ôûô├ô├æ├¼├ô├▒┬╗ ├ô├▒┬¬├ô├æ├º├ô├▒├╗├ô├æ├º├ô├▒├®",
    back: "VIA ├ô├▒┬¼├ô├▒Ôûæ ├ô├▒├ü├ô├▒┬Ñ├ô├▒┬¼├ô├▒┬® ├ô├▒┬ú├ô├▒┬Ñ├ô├▒├à├ô├▒├╝",
  },
  Chinese: {
    kicker: "VIA Ôö¼├Ç ├ò├▒├╗├Ü├ó┬┐├ò┬í├┐├ò├®┬┐",
    title: "┬Á├╣├í├Ü┬ú├ç VIA ├×├º┬¼├òÔòùÔòæ┬Á┬ú├¼├ò├¿├¡├ò├û┬┐├¥├£├ñ├ò┬í├┐├ò├®┬┐",
    intro: "├ò┬╗Ôòú├ÁÔòæ├ä├ò├▒┬║├ò├ù├»┬Á├╗├º├ÁÔòù├é├Æ├ç├╝├ò┬¼├å├Á┬ó├┤├Æ├ç├╝┬Á├╗├º┬Á├¡├║├Æ├ç├╝┬Á├¡├║┬Á├¡├¬├ò├å├«┬Á├Â├é├×├╣├à┬┤ÔòØ├«VIA ├Á┬óÔöÉ├¥├Â┬┐├ò├▒├╗├Ü├ó┬┐├ò┬í├┐├ò├®┬┐├Æ├ç├®┬Á├╗├º├ÁÔòù├é├ÁÔöÉ├ÿ├ò┬í├┐├ò┬ú┬┐┬Á├½├ç├Ü├ç├½├ò┬í├┐├ò├®┬┐┬Á├à├ë├Á┬Ñ├©├ò├▓├Ñ├ò├▒├ñ┬┤ÔòØ├©VIA ┬Á┬ú┬╝├×Ôòæ┬¢├Á┬®├¼├Á┬ó┬ú├Á┬®Ôòæ├ò┬í├┐├ò├®┬┐┬Á├à├ë├Á┬Ñ├©├ò├▓├Ñ├Æ├ç├®",
    visitorTitle: "├×┬½ÔöÉ├ò┬½├│",
    visitorText: "├ò┬¬├®┬Á├ù┬ú├Á┬ó├í├ò├à┬¼├Ü┬ú├ç├×┬¬├╝├ò├à┬╗├Ü├ÿ├í├¥├£├ñ├ò├▒├╗├Ü├ó┬┐├ò┬í├┐├ò├®┬┐┬┤ÔòØ├«├ò├à┬╗├ÁÔòù├æ├¥├©Ôöñ┬Á├ä├æ┬Á├½├┤├òÔòØ├ç├ò├▒├╗├Ü├ó┬┐├ò┬í├┐├ò├®┬┐┬Á├à├ë├Á┬Ñ├©├ò├▓├Ñ┬┤ÔòØ├«┬Á├╣├í├Ü┬ú├ç DeSo ├×Ôöñ┬¬┬Á├¬├Ç├Æ├ç├®",
    visitorAction: "┬Á├½├┤├òÔòØ├ç├ò├▒├╗├Ü├ó┬┐├ò┬í├┐├ò├®┬┐",
    communityTitle: "├¥├▒┬Ñ├ò├«Ôòæ┬Á├¬├ë├ò├ª├┐",
    communityText: "├ò├ë├«┬Á├í├Ç├¥├£├ñ├ò├▒├╗├Ü├ó┬┐├ò┬í├┐├ò├®┬┐├ò├à┬╗├¥├Â┬┐├ÁÔòæ├ä├ò├¬├©├Á┬ó┬ú├×├ç├á┬Á├╗├º├ÁÔòù├é├Æ├ç├╝├ò┬¼├å├Á┬ó├┤├ò├å├«┬Á├¡├║┬Á├¡├¬├Æ├ç├®VIA ├ò├¬├©├Á┬ó┬ú├×├ç├á├ò├Ç├æ├Á┬ó┬ú├ò├à┬╗├Ü├£├à├ò├ë├ä├×ÔöÉ├©├ò├á├æ Studio┬┤ÔòØ├©├Ü├┤┬Ñ├Á┬®├¿┬Á├┤├¼├Á┬ó┬ú├ÁÔòù├¼├Ü├ç├£├×ÔöÉ├º DeSo Identity ├ò┬½├«┬Á├¬├ë├Æ├ç├®",
    communityAction: "├×ÔöÉ├©├ò├á├æ VIA Studio",
    priceTitle: "├ò┬ó├┤├ò├½├¼ R2 ├òãÆÔòæ├¥├¡├ç├ÁÔòù├Ç┬Á├íÔòØ",
    free: "┬Á┬╗├à┬Á┬ú├¬├ò├«├á├ò├ë┬¢ 10 GB-month",
    paid: "├×├é├á├ò├ºÔòæ├ò├á├¼├×ÔöñÔòú├Ü├│├ÿ├òÔòæ┬¬├ò├ë├ä┬Á┬╗├à GB-month $0.015",
    egress: "├ÁÔòæ├å├×├╝├Â├¥┬ó├ª├ò├ºÔòæ├ò├à├║┬Á├ü├╝├Ü├º├à┬┤ÔòØ├£├ò├á├¼├×ÔöñÔòú",
    operations: "├Á┬®├¿├ÁÔòØ├í├Æ├ç├╝├×┬╗Ôòù├ò├à├╗├ò├å├«├ò├¬├╣├ò├ºÔòæ┬Á├┤├¼├Á┬ó┬ú├ò├à┬╗├×├ó┬ó├¥├ÂÔûÆ┬Á├à├ë├Á┬Ñ├©├ò├▓├Ñ├ò├¼├▓├¥├»┬╝├×┬½├¡├×ÔöñÔòú├Æ├ç├®",
    note: "┬Á├à├ë├Á┬Ñ├©├ò├▓├Ñ├ò┬║├»├¥Ôòù├¬┬Á├┐┬Ñ├¥├▒Ôòæ├ò┬ó├┤├ò├½├¼├ÁÔòù├Ç┬Á├íÔòØ├ò├å├«┬Á├ÿ├¡┬Á┬╝┬Ñ├Æ├ç├®VIA ├Á┬®├¼├ò┬ú┬┐┬Á┬í├▒├ÁÔöÉ├ÿ├ò┬í├┐├Á┬ó├í├¥├£├ñ┬Á├╗├º├ÁÔòù├é├ò├½┬╗┬Á┬ú┬╝├Æ├ç├®",
    providerAction: "┬ÁãÆ├æ├¥┬ú├»├ò┬ó├┤├ò├½├¼┬Á├à├ë├Á┬Ñ├©├ò├▓├Ñ├ÁÔòù├Ç┬Á├íÔòØ",
    back: "├×ÔöÉ├Â├ò├©├ù VIA",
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
          {recoveryVisible && <article className="rounded-[14px] border border-zinc-800/80 bg-zinc-950/55 p-5 sm:p-6">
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
