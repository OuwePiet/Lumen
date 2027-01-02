export const VIA_SETTINGS_KEY = "via:settings:v1"
export const VIA_SETTINGS_EVENT = "via:settings"
export const VIA_STUDIO_DRAFT_KEY = "via:studio:draft:v1"

export const VIA_LANGUAGES = ["Dutch", "English", "French", "Spanish", "Chinese", "Hindi"] as const
export const VIA_FEEDS = ["Hot Feed", "Following", "New"] as const

export type ViaLanguage = (typeof VIA_LANGUAGES)[number]
export const PUBLICATION_LANGUAGES = [...VIA_LANGUAGES,"Tamil","Telugu","Bengali","Marathi","Gujarati","Kannada","Malayalam","Punjabi"] as const
export type PublicationLanguage = (typeof PUBLICATION_LANGUAGES)[number]
export type ViaFeed = (typeof VIA_FEEDS)[number]

export type ViaLocalSettings = {
  interfaceLanguage: ViaLanguage
  defaultLanguage: PublicationLanguage
  handPreference?: "left" | "right" | "both"
  defaultFeed: ViaFeed
}

export const DEFAULT_VIA_SETTINGS: ViaLocalSettings = {
  interfaceLanguage: "English",
  defaultLanguage: "English",
  defaultFeed: "Hot Feed",
}

export function readViaBrowserLocale(): string {
  if (typeof navigator === "undefined") return "en"
  return navigator.languages?.[0] || navigator.language || "en"
}

let explicitWorldLocale: string | undefined
let automaticWorldLocale = false
const WORLD_LOCALE_KEY = "via:language:locale"
export function readViaWorldLocale(): string {
  if (typeof window !== "undefined" && !automaticWorldLocale) {
    try { if (!explicitWorldLocale && !window.localStorage.getItem(WORLD_LOCALE_KEY) && window.localStorage.getItem(VIA_SETTINGS_KEY)) return ({Dutch:"nl",English:"en",French:"fr",Spanish:"es",Chinese:"zh",Hindi:"hi"})[readViaLocalSettings().interfaceLanguage] } catch {}
  }
  if (automaticWorldLocale) { try { return Intl.getCanonicalLocales(readViaBrowserLocale())[0] || "en" } catch { return "en" } }
  if (explicitWorldLocale) return explicitWorldLocale
  try { const stored = typeof window !== "undefined" ? window.localStorage.getItem(WORLD_LOCALE_KEY) : null; if (stored && stored !== "auto") return Intl.getCanonicalLocales(stored)[0] || "en" } catch {}
  try { return Intl.getCanonicalLocales(readViaBrowserLocale())[0] || "en" } catch { return "en" }
}

export function detectViaInterfaceLanguage(): ViaLanguage {
  if (typeof navigator === "undefined") return "English"
  const supported: Record<string, ViaLanguage> = { nl: "Dutch", en: "English", fr: "French", es: "Spanish", zh: "Chinese", hi: "Hindi" }
  for (const locale of navigator.languages?.length ? navigator.languages : [readViaBrowserLocale()]) {
    const match = supported[locale.toLowerCase().split("-")[0]]
    if (match) return match
  }
  return "English"
}

let temporarySettings: ViaLocalSettings | undefined

export function readViaLocalSettings(): ViaLocalSettings {
  if (typeof window === "undefined") return DEFAULT_VIA_SETTINGS
  let auto = automaticWorldLocale
  try { auto = auto || window.localStorage.getItem(WORLD_LOCALE_KEY) === "auto" } catch {}
  if (temporarySettings) return auto ? { ...temporarySettings, interfaceLanguage: detectViaInterfaceLanguage() } : temporarySettings
  try {
    const raw = window.localStorage.getItem(VIA_SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_VIA_SETTINGS, interfaceLanguage: detectViaInterfaceLanguage() }
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const storedLanguage = typeof parsed.defaultLanguage === "string" ? parsed.defaultLanguage : ""
    const storedInterfaceLanguage = typeof parsed.interfaceLanguage === "string" ? parsed.interfaceLanguage : storedLanguage
    const rawFeed = typeof parsed.defaultFeed === "string" ? parsed.defaultFeed : ""
    const storedFeed = rawFeed === "Recent" ? "New" : rawFeed
    return {
      interfaceLanguage: !auto && VIA_LANGUAGES.includes(storedInterfaceLanguage as ViaLanguage) ? storedInterfaceLanguage as ViaLanguage : detectViaInterfaceLanguage(),
      defaultLanguage: PUBLICATION_LANGUAGES.includes(storedLanguage as PublicationLanguage) ? storedLanguage as PublicationLanguage : DEFAULT_VIA_SETTINGS.defaultLanguage,
      handPreference: parsed.handPreference === "left" || parsed.handPreference === "right" ? parsed.handPreference : "both",
      defaultFeed: VIA_FEEDS.includes(storedFeed as ViaFeed) ? storedFeed as ViaFeed : DEFAULT_VIA_SETTINGS.defaultFeed,
    }
  } catch {
    return { ...DEFAULT_VIA_SETTINGS, interfaceLanguage: detectViaInterfaceLanguage() }
  }
}

export function saveViaLocalSettings(settings: Partial<ViaLocalSettings>, explicitLanguage = false, localeOverride?: string) {
  if (explicitLanguage && settings.interfaceLanguage) {
    automaticWorldLocale = false
    explicitWorldLocale = localeOverride ?? ({ Dutch: "nl", English: "en", French: "fr", Spanish: "es", Chinese: "zh", Hindi: "hi" } as const)[settings.interfaceLanguage]
    try { window.localStorage.setItem(WORLD_LOCALE_KEY, explicitWorldLocale); explicitWorldLocale = undefined } catch {}
  }
  const current = readViaLocalSettings()
  const next = { ...current, ...settings }
  try {
    window.localStorage.setItem(VIA_SETTINGS_KEY, JSON.stringify(next))
    temporarySettings = undefined
  } catch {
    temporarySettings = next
  }
  window.dispatchEvent(new CustomEvent(VIA_SETTINGS_EVENT))
}

export function resetViaWorldLocale() {
  explicitWorldLocale = undefined
  automaticWorldLocale = true
  try { window.localStorage.setItem(WORLD_LOCALE_KEY, "auto"); automaticWorldLocale = false } catch {}
  saveViaLocalSettings({ interfaceLanguage: detectViaInterfaceLanguage() })
}
