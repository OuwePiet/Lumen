import "server-only"
import { recoveryRequestTargets, recoveryTargetAllowed } from "./recovery-access"

export async function recoveryPublicationAllows(actor: string, postHash: string, url: string, request?: Request): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/i.test(postHash)) return false
  try {
    const response = await fetch("https://node.deso.org/api/v0/get-single-post", {
      method: "POST",
      headers: {"content-type":"application/json"},
      body: JSON.stringify({PostHashHex:postHash,FetchParents:false,CommentLimit:0,ReaderPublicKeyBase58Check:""}),
      cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
    })
    if (!response.ok) return false
    const post = (await response.json()).PostFound
    if (!post || post.PostHashHex?.toLowerCase() !== postHash.toLowerCase() || post.IsHidden || !/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(post.PosterPublicKeyBase58Check)) return false
    const targets = request ? recoveryRequestTargets(request,actor) : undefined
    if (request ? !(targets === null || targets?.includes(post.PosterPublicKeyBase58Check)) : !recoveryTargetAllowed(actor,post.PosterPublicKeyBase58Check)) return false
    const links = new Set<string>()
    function collect(value: unknown, depth = 0) {
      if (depth > 8) return
      if (typeof value === "string") {
        const s = value.trim()
        if (s.startsWith("https://") || s.startsWith("ipfs://")) links.add(s)
        else if (s.startsWith("{") || s.startsWith("[")) { try { collect(JSON.parse(s),depth+1) } catch {} }
      } else if (value && typeof value === "object") {
        for (const v of Object.values(value)) collect(v,depth+1)
      }
    }
    collect([post.ImageURLs,post.VideoURLs,post.PostExtraData])
    if (links.has(url)) return true
    // Only equivalent IPFS content paths, never arbitrary gateway URLs.
    const ipfsPath = (raw: string): string | null => {
      try {
        const u = new URL(raw)
        if (u.username || u.password || u.search || u.hash) return null
        const path = u.protocol === "ipfs:" ? raw.slice(7).replace(/^ipfs\//, "") : u.protocol === "https:" ? u.pathname.replace(/^\/ipfs\//, "") : ""
        if (u.protocol === "https:" && !u.pathname.startsWith("/ipfs/")) return null
        return /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{20,})(\/[^?#]*)?$/.test(path) ? path.replace(/\/$/, "") : null
      } catch { return null }
    }
    const requested = ipfsPath(url)
    const matches = () => links.has(url) || (requested !== null && [...links].some(link => ipfsPath(link) === requested))
    if (matches()) return true
    // Read only metadata explicitly referenced by the original publication.
    const metadata = [...links].filter(link => /\.json$|\/metadata(?:\/|$)/i.test(link)).slice(0,3)
    for (const link of metadata) {
      const path = ipfsPath(link)
      if (!path || !/^[a-zA-Z0-9._~/-]+$/.test(path) || path.split("/").some(part => part === ".." || part === ".")) continue
      try {
        const r = await fetch("https://nftz.mypinata.cloud/ipfs/"+path,{cache:"no-store",redirect:"error",credentials:"omit",signal:AbortSignal.timeout(5000)})
        if (!r.ok || !r.body) continue
        const reader = r.body.getReader()
        const decoder = new TextDecoder()
        let size = 0, body = ""
        try {
          while (true) {
            const chunk = await reader.read()
            if (chunk.done) break
            size += chunk.value.byteLength
            if (size > 262144) { await reader.cancel(); break }
            body += decoder.decode(chunk.value,{stream:true})
          }
          if (size <= 262144) { collect(JSON.parse(body+decoder.decode())); if (matches()) return true }
        } finally { reader.releaseLock() }
      } catch { /* unavailable or invalid metadata is not proof */ }
    }
    return false
  } catch { return false }
}
