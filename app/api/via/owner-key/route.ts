import { NextResponse } from "next/server"
import { getSingleProfile } from "deso-protocol"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const data = await getSingleProfile({ Username: "OuwePiet" }, { nodeURI: "https://node.deso.org" })
    const key = data.Profile?.PublicKeyBase58Check

    if (typeof key !== "string" || key.length < 20) {
      return NextResponse.json({ publicKey: null }, { status: 503 })
    }

    return NextResponse.json({ publicKey: key })
  } catch {
    return NextResponse.json({ publicKey: null }, { status: 503 })
  }
}
