import { getNFTsForUser, getPostsForUser, getSingleProfile } from "deso-protocol"

// Recovery reads only. Preserve original SDK response metadata and serials.
export async function resolveRecoveryAccount(username: string) {
  const result = await getSingleProfile({ Username: username.trim().replace(/^@/, "") })
  const key = result.Profile?.PublicKeyBase58Check
  if (!key) throw new Error("Profile not found")
  return key
}

export async function readRecoveryOwned(publicKey: string, signal?: AbortSignal) {
  signal?.throwIfAborted()
  const result = await getNFTsForUser({ UserPublicKeyBase58Check: publicKey, ReaderPublicKeyBase58Check: "" })
  signal?.throwIfAborted()
  return result.NFTsMap
}

export async function readRecoveryCreated(publicKey: string, signal?: AbortSignal, ordinary = false) {
  const found = new Map<string, NonNullable<Awaited<ReturnType<typeof getPostsForUser>>["Posts"]>[number]>()
  const cursors = new Set<string>()
  let cursor = ""
  do {
    signal?.throwIfAborted()
    const result = await getPostsForUser({ PublicKeyBase58Check: publicKey, ReaderPublicKeyBase58Check: "", OnlyNFTs: !ordinary, OnlyPosts: ordinary, NumToFetch: 100, LastPostHashHex: cursor })
    signal?.throwIfAborted()
    for (const post of result.Posts ?? []) {
      if (post.PostHashHex && (!ordinary || !post.IsNFT)) found.set(post.PostHashHex, post)
    }
    cursor = result.LastPostHashHex
    if (cursor && cursors.has(cursor)) throw new Error("NFT pagination stalled")
    if (cursor) cursors.add(cursor)
  } while (cursor)
  return [...found.values()]
}
