import { NextRequest, NextResponse } from "next/server"
import { getNFTEntriesForPost } from "deso-protocol"
import { verifyOwnershipFromEntries } from "../../../lib/via/ownership-proof"

const HASH = /^[0-9a-fA-F]{64}$/
const PUBLIC_KEY = /^[123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]{40,128}$/

export async function GET(request: NextRequest) {
  const postHash = request.nextUrl.searchParams.get("postHash") ?? ""
  const publicKey = request.nextUrl.searchParams.get("publicKey") ?? ""

  if (!HASH.test(postHash) || !PUBLIC_KEY.test(publicKey)) {
    return NextResponse.json({ ok: false, error: "Invalid verification input." }, { status: 400 })
  }

  try {
    const data = await getNFTEntriesForPost({ PostHashHex: postHash, ReaderPublicKeyBase58Check: "" }, { nodeURI: "https://node.deso.org" })
    const entries = data.NFTEntryResponses ?? []
    const proof = verifyOwnershipFromEntries(publicKey, Array.isArray(entries) ? entries : [])

    return NextResponse.json({
      ok: true,
      postHash: postHash.toLowerCase(),
      publicKey,
      ownsAnyEdition: proof.ownsAnyEdition,
      serialNumbers: proof.serialNumbers,
      checkedAt: new Date().toISOString(),
      note: "Read-only ownership check. This does not prove control of the public key.",
    })
  } catch {
    return NextResponse.json({ ok: false, error: "Ownership verification failed." }, { status: 502 })
  }
}
