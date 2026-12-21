import "server-only"

const validKey = (key: string) => /^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(key)

export function recoveryRequestAllowed(request: Request, key: string): boolean {
  const role = recoveryRole(key)
  if (role === "owner") return true
  if (role !== "member") return false
  const url = new URL(request.url)
  return ["https://viadeso.online","https://www.viadeso.online"].includes(url.origin) && request.headers.get("host") === url.host && request.headers.get("origin") === url.origin
}

export function recoveryRole(key: string): "owner" | "member" | null {
  const owner = process.env.VIA_RECOVERY_OWNER_PUBLIC_KEY?.trim() || ""
  const member = process.env.VIA_RECOVERY_MEMBER_PUBLIC_KEY?.trim() || ""
  if (!validKey(key) || !validKey(owner) || !validKey(member) || owner === member) return null
  if (key === owner) return "owner"
  if (key === member && process.env.VERCEL_ENV === "production") return "member"
  return null
}

export function recoveryTargets(key: string): string[] | null | undefined {
  const role = recoveryRole(key)
  if (!role) return undefined
  if (process.env.VERCEL_ENV !== "production") return role === "owner" ? null : undefined
  const owner = process.env.VIA_RECOVERY_OWNER_PUBLIC_KEY?.trim() || ""
  const member = process.env.VIA_RECOVERY_MEMBER_PUBLIC_KEY?.trim() || ""
  const legacy = process.env.VIA_RECOVERY_MEMBER_LEGACY_PUBLIC_KEY?.trim() || ""
  if (!validKey(legacy) || legacy === owner || legacy === member) return undefined
  return role === "owner" ? [owner, member, legacy] : [member, legacy]
}

export function recoveryTargetAllowed(actor: string, target: string): boolean {
  const targets = recoveryTargets(actor)
  return validKey(target) && (targets === null || (targets !== undefined && targets.includes(target)))
}
