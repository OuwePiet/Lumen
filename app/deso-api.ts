// Read-only transport compatibility while callers migrate to official SDK functions.
// Forward the original request and response without VIA rewriting or retry policy.
export async function fetchDeSo(endpoint: string, init: RequestInit): Promise<Response> {
  const path = endpoint.replace(/^\/+/, "")
  if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path)) throw new Error("INVALID_DESO_ENDPOINT")
  return fetch(`https://node.deso.org/api/v0/${path}`, {
    ...init,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  })
}
