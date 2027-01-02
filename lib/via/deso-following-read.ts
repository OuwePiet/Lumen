import { getPostsStateless } from "deso-protocol"
import type { ViaPublicPost } from "./deso-post-read"


type DeSoPost = {
  PostHashHex?: unknown
  PosterPublicKeyBase58Check?: unknown
  ProfileEntryResponse?: { Username?: unknown } | null
  RepostedPostEntryResponse?: ViaPublicPost["RepostedPostEntryResponse"]
  Body?: unknown
  ImageURLs?: unknown
  VideoURLs?: unknown
  TimestampNanos?: unknown
  LikeCount?: unknown
  PostEntryReaderState?: { LikedByReader?: unknown } | null
  DiamondCount?: unknown
  CommentCount?: unknown
  RepostCount?: unknown
  QuoteRepostCount?: unknown
  IsNFT?: unknown
  IsHidden?: unknown
  PostExtraData?: unknown
}

type DeSoPostsResponse = {
  PostsFound?: unknown
}

export type ViaFollowingPost = ViaPublicPost & {
  sourcePublicKey: string
}

function text(value: unknown) {
  return typeof value === "string" ? value : ""
}

function count(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0
}

function safeHttpsUrls(value: unknown) {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is string => typeof item === "string" && /^https:\/\//i.test(item))
}

function safePostExtraData(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([key, item]) => key.length > 0 && key.length <= 128 && typeof item === "string" && item.length <= (key === "BlogDeltaRtfFormat" ? 100_000 : 10_000))
    .slice(0, 64) as Array<[string, string]>
  return Object.fromEntries(entries)
}

function normalizeFollowingPost(post: DeSoPost): ViaFollowingPost {
  const publicKey = text(post.PosterPublicKeyBase58Check)
  return {
    postHash: text(post.PostHashHex),
    publicKey,
    username: text(post.ProfileEntryResponse?.Username),
    body: text(post.Body),
      RepostedPostEntryResponse: post.RepostedPostEntryResponse,
    imageUrls: safeHttpsUrls(post.ImageURLs),
    videoUrls: safeHttpsUrls(post.VideoURLs),
    timestampNanos: count(post.TimestampNanos),
    likeCount: count(post.LikeCount),
    isLikedByReader: post.PostEntryReaderState?.LikedByReader === true,
    diamondCount: count(post.DiamondCount),
    commentCount: count(post.CommentCount),
    repostCount: count(post.RepostCount),
    quoteRepostCount: count(post.QuoteRepostCount),
    isNft: post.IsNFT === true,
    postExtraData: safePostExtraData(post.PostExtraData),
    sourcePublicKey: publicKey,
  }
}

/**
 * Read DeSo's native following feed for the active identity.
 * This is read-only: no follow relationship is changed and no wallet/signing
 * authority is requested.
 */
export async function readFollowingPosts(
  usernameOrPublicKey: string,
  limit = 30,
): Promise<ViaFollowingPost[]> {
  const publicKey = usernameOrPublicKey


  const numToFetch = Math.max(1, Math.min(50, Math.trunc(limit) || 30))
  const data = await getPostsStateless({
    GetPostsForFollowFeed: true,
    ReaderPublicKeyBase58Check: publicKey,
    NumToFetch: numToFetch,
    FetchSubcomments: false,
    MediaRequired: false,
  }, { nodeURI: "https://node.deso.org" })
  if (data.PostsFound !== null && !Array.isArray(data.PostsFound)) throw new Error("INVALID_FOLLOWING_RESPONSE")
  const rawPosts = Array.isArray(data.PostsFound) ? (data.PostsFound as DeSoPost[]) : []

  return rawPosts
    .filter((post) => post && typeof post === "object" && post.IsHidden !== true)
    .slice(0, numToFetch)
    .map(normalizeFollowingPost)
    .filter((post) => Boolean(post.postHash && post.publicKey))
}
