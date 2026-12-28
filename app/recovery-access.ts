import "server-only"
import { exemption } from "./recovery-exemptions"

const waived = new WeakMap<Request,string>()

// Called only after DeSo validates the JWT. A waiver applies to this request and this creator only.
export async function authorizeRecovery(request:Request,key:string) {
  if (recoveryRequestAllowed(request,key)) return true
  const url = new URL(request.url)
  if (!validKey(key) || recoveryRole(key) || !recoveryOrigin(url.origin) ||
      request.headers.get("host")!==url.host || request.headers.get("origin")!==url.origin) return false
  if (!(await exemption(key)).active) return false
  waived.set(request,key)
  return true
}

import { RECOVERY_RECIPIENT, verifyCreatorEntitlement } from "./recovery-creator-payment"

// Exemptions follow verified public keys even if a profile is renamed.
const ARNOUD_VANDER_PLAS = "BC1YLgo93UkfMCf6o5Z7H3Ckgvcg7BbSsHa6UCaTXsczqnEuGW9qWwY"

export function recoveryOrigin(origin:string) {
  return ["https://viadeso.online","https://www.viadeso.online"].includes(origin) ||
    (process.env.VERCEL_ENV === "preview" && [process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].some(host=>host && origin === "https://"+host))
}

export function recoveryPaidRequest(request: Request, key: string): boolean {
  if (recoveryIsFree() || !validKey(key)) return false
  const url = new URL(request.url)
  if (!recoveryOrigin(url.origin) ||
      request.headers.get("host") !== url.host || request.headers.get("origin") !== url.origin) return false
  const token = request.headers.get("x-via-recovery-entitlement") || ""
  return verifyCreatorEntitlement(token,key)
}

export function recoveryRequestTargets(request: Request, key: string): string[] | null | undefined {
  const existing = recoveryTargets(key)
  if (existing !== undefined) return existing
  return (waived.get(request) === key || recoveryPaidRequest(request,key)) ? [key] : undefined
}


const validKey = (key: string) => /^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(key)

export const RECOVERY_FREE_FROM = Date.parse("2027-01-13T00:00:00+01:00")
export function recoveryIsFree(now = Date.now()): boolean { return process.env.VIA_RECOVERY_PAYMENT_ENABLED !== "true" || now >= RECOVERY_FREE_FROM }

export function recoveryRequestAllowed(request: Request, key: string): boolean {
  const role = recoveryRole(key)
  if (role === "owner") return true
  if (role !== "member" && role !== "public") return recoveryPaidRequest(request,key)
  const url = new URL(request.url)
  return recoveryOrigin(url.origin) && request.headers.get("host") === url.host && request.headers.get("origin") === url.origin
}

export function recoveryRole(key: string): "owner" | "member" | "public" | null {
  const owner = process.env.VIA_RECOVERY_OWNER_PUBLIC_KEY?.trim() || ""
  const member = process.env.VIA_RECOVERY_MEMBER_PUBLIC_KEY?.trim() || ""
  if (!validKey(key)) return null
  if (validKey(owner) && key === owner) return "owner"
  if (recoveryIsFree()) return "public"
  if (key === ARNOUD_VANDER_PLAS || key === RECOVERY_RECIPIENT) return "member"
  if (!validKey(owner) || !validKey(member) || owner === member) return null
  if (key === member) return "member"
  return null
}

export function recoveryTargets(key: string): string[] | null | undefined {
  const role = recoveryRole(key)
  if (!role) return undefined
  if (role === "owner") return null
  if (role === "public") return null
  if (process.env.VERCEL_ENV !== "production") return [key]
  const owner = process.env.VIA_RECOVERY_OWNER_PUBLIC_KEY?.trim() || ""
  const member = process.env.VIA_RECOVERY_MEMBER_PUBLIC_KEY?.trim() || ""
  const legacy = process.env.VIA_RECOVERY_MEMBER_LEGACY_PUBLIC_KEY?.trim() || ""
  // Only the configured primary member retains access to the linked archive.
  if (key !== member || !validKey(legacy) || legacy === owner || legacy === member) return [key]
  return [member, legacy]
}

export function recoveryTargetAllowed(actor: string, target: string): boolean {
  const targets = recoveryTargets(actor)
  return validKey(target) && (targets === null || (targets !== undefined && targets.includes(target)))
}
