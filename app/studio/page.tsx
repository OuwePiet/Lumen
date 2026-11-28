import type { Metadata } from "next"
import Link from "next/link"
import MintFlow from "./mint-flow"

export const metadata: Metadata = {
  title: "Mint · SUPER NFT",
  description: "Prepare and mint a native DeSo NFT on VIA.",
}

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams
  const selectedCategory = typeof category === "string" ? category.slice(0, 80) : ""
  return (
    <main className="min-h-screen bg-[#070908] px-4 py-5 text-zinc-100 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-5xl">
        <nav className="mb-7 flex items-center justify-between gap-3" aria-label="SUPER NFT mint navigation">
          <Link href="/collection" className="inline-flex min-h-10 items-center rounded-[11px] border border-zinc-700/80 px-3 py-2 text-sm font-semibold text-zinc-300 hover:border-[#8fd4a9]/50 hover:text-[#9adbb2]">← SUPER NFT</Link>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8fd4a9]">Mint</span>
        </nav>

        <header className="mb-6 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]">SUPER NFT</p>
          <img src="/via-logo-original.jpg?v=2" alt="VIA" className="h-14 w-28 object-contain" />
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.5rem]">Mint NFT</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-400">Prepare the NFT, review its terms and costs, then approve the native DeSo mint.</p>
        </header>

        <section id="mint-nft" aria-label="Mint NFT">
          {selectedCategory && <p className="mb-4 text-sm text-[#9adbb2]">Selected category: {selectedCategory}</p>}
          <MintFlow />
        </section>
      </div>
    </main>
  )
}
