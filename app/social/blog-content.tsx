import { Fragment, type ReactNode } from "react"

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password ? u.href : null } catch { return null }
}
export function parseBlog(extra?: Record<string, string>) {
  const raw = extra?.BlogDeltaRtfFormat
  if (!raw || raw.length > 100_000) return null
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data?.ops) || data.ops.length > 5000) return null
    if (!data.ops.every((op: any) => op && (typeof op.insert === "string" || (op.insert && typeof op.insert === "object" && safeUrl(op.insert.image))))) return null
    return data.ops as { insert: string | { image: string }; attributes?: Record<string, unknown> }[]
  } catch { return null }
}
export function BlogContent({extra, ops}: {extra?: Record<string,string>; ops: NonNullable<ReturnType<typeof parseBlog>>}) {
  const lines: ReactNode[] = []
  let current: ReactNode[] = []
  let media: ReactNode[] = []
  const flushMedia = () => { if (media.length) { lines.push(<div key={lines.length} className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{media}</div>); media = [] } }
  const flush = (attrs?: Record<string,unknown>) => {
    if (!current.length) return
    flushMedia()
    const content = current; current = []
    const key = lines.length
    if (attrs?.header === 1) lines.push(<h2 key={key} className="text-xl font-bold">{content}</h2>)
    else if (attrs?.header) lines.push(<h3 key={key} className="text-lg font-bold">{content}</h3>)
    else if (attrs?.blockquote) lines.push(<blockquote key={key} className="border-l-2 border-zinc-500 pl-3">{content}</blockquote>)
    else lines.push(<p key={key} className="whitespace-pre-wrap break-words">{attrs?.list ? (attrs.list === "ordered" ? "– " : "• ") : null}{content}</p>)
  }
  ops.forEach((op,i) => {
    if (typeof op.insert !== "string") {
      flush()
      const url = safeUrl(op.insert.image)
      if (url) media.push(<a key={i} href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt="Blog image" loading="lazy" className="w-full rounded-xl object-contain"/></a>)
      return
    }
    const a = op.attributes
    op.insert.split("\n").forEach((part,j) => {
      if (j) flush(a)
      if (!part) return
      flushMedia()
      let node: ReactNode = part
      if (a?.bold) node = <strong>{node}</strong>
      if (a?.italic) node = <em>{node}</em>
      if (a?.underline) node = <u>{node}</u>
      if (a?.strike) node = <s>{node}</s>
      const href = safeUrl(a?.link)
      if (href) node = <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#9adbb2] underline">{node}</a>
      current.push(<Fragment key={i + "-" + j}>{node}</Fragment>)
    })
  })
  flush(); flushMedia()
  const cover = safeUrl(extra?.CoverImage)
  const embedded = ops.some(op => typeof op.insert !== "string" && safeUrl(op.insert.image) === cover)
  return <section data-via-user-content className="mt-3 space-y-3 break-words text-sm leading-6 [overflow-wrap:anywhere]">
    {extra?.Title && <h2 className="text-xl font-bold">{extra.Title}</h2>}
    {extra?.Description && <p className="text-zinc-400">{extra.Description}</p>}
    {cover && !embedded && <img src={cover} alt="Blog cover" loading="lazy" className="w-full rounded-xl object-contain"/>}
    {lines}
  </section>
}
export function blogMediaUrls(ops: ReturnType<typeof parseBlog>, extra?: Record<string,string>) {
  return new Set(ops ? [safeUrl(extra?.CoverImage), ...ops.map(op => typeof op.insert === "string" ? null : safeUrl(op.insert.image))].filter(Boolean) : [])
}
