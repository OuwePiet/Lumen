import { getExchangeRates } from "deso-protocol"

export type ViaRates = {
  status: "current" | "unavailable"
  checkedAt: string
  asset?: "DESO"
  rates: { USD: number; EUR: null } | null
}

export const VIA_RATE_REFRESH_MS = 60_000
export const VIA_RATE_STALE_MS = 3 * VIA_RATE_REFRESH_MS

let quoteCache: ViaRates | null = null
let quoteRequest: Promise<ViaRates> | null = null

export async function fetchViaRates(signal?: AbortSignal): Promise<ViaRates> {
  signal?.throwIfAborted()
  if (!quoteCache || Date.now() - Date.parse(quoteCache.checkedAt) >= VIA_RATE_REFRESH_MS) {
    if (!quoteRequest) {
      quoteRequest = getExchangeRates({ nodeURI: "https://node.deso.org" }).catch(async () => { const response = await fetch("https://node.deso.org/api/v0/get-exchange-rate", {cache:"no-store",credentials:"omit"}); if(!response.ok) throw new Error("DeSo rate unavailable"); return response.json() }).then(data => {
        const usd = data.USDCentsPerDeSoExchangeRate / 100
        if (!Number.isFinite(usd) || usd <= 0) throw new Error("DeSo rate unavailable")
        const quote: ViaRates = { status: "current", checkedAt: new Date().toISOString(), asset: "DESO", rates: { USD: usd, EUR: null } }
        quoteCache = quote
        return quote
      }).finally(() => { quoteRequest = null })
    }
    const quote = await quoteRequest
    signal?.throwIfAborted()
    return quote
  }
  return quoteCache
}
export function isViaRateStale(checkedAt: string, now = Date.now()) {
  const timestamp = Date.parse(checkedAt)
  return !Number.isFinite(timestamp) || now - timestamp > VIA_RATE_STALE_MS
}

// One display-only quote for all mounted Diamond controls.
// A subscriber never owns or cancels the request of another subscriber.
let usdRate: number | null = null
let usdCheckedAt: string | null = null
let usdRequest: Promise<void> | null = null
let usdTimer: ReturnType<typeof setInterval> | null = null
const usdListeners = new Set<() => void>()

export function getViaUsdRate() { return usdRate }
export function getViaUsdServerRate() { return null }

function publishUsdRate(next: number | null) {
  if (Object.is(next, usdRate)) return
  usdRate = next
  usdListeners.forEach(listener => listener())
}

function refreshUsdRate() {
  if (usdRequest) return usdRequest
  usdRequest = fetchViaRates().then(quote => {
    const next = quote.rates?.USD
    if (typeof next !== "number" || !Number.isFinite(next) || next <= 0) {
      throw new Error("Invalid or stale display quote")
    }
    usdCheckedAt = quote.checkedAt
    publishUsdRate(next)
  }).catch(() => {
    if (!usdCheckedAt || isViaRateStale(usdCheckedAt)) publishUsdRate(null)
  }).finally(() => { usdRequest = null })
  return usdRequest
}

export function subscribeViaUsdRate(listener: () => void) {
  usdListeners.add(listener)
  if (usdTimer === null) {
    if (usdCheckedAt && isViaRateStale(usdCheckedAt)) publishUsdRate(null)
    void refreshUsdRate()
    usdTimer = setInterval(() => {
      if (usdCheckedAt && isViaRateStale(usdCheckedAt)) publishUsdRate(null)
      void refreshUsdRate()
    }, VIA_RATE_REFRESH_MS)
  }
  return () => {
    usdListeners.delete(listener)
    if (usdListeners.size === 0 && usdTimer !== null) {
      clearInterval(usdTimer)
      usdTimer = null
    }
  }
}