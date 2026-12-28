import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default async function AppleIcon() {
  const logo = await readFile(join(process.cwd(), "public", "via-icon-180.png"))
  return new Response(new Uint8Array(logo), {
    headers: { "Content-Type": contentType },
  })
}
