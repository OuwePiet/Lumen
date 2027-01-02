import Link from "next/link"

export default function PaymentNavigationPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-5 py-10 text-zinc-100">
      <h1 className="text-2xl font-bold">Betalen met DESO</h1>
      <p>In MyWallet kun je DESO versturen en je transacties bekijken. Controleer het account, de ontvanger en het bedrag voordat je verstuurt.</p>
      <Link className="inline-block rounded-full bg-[#9adbb2] px-5 py-3 text-black" href="/wallet">Open MyWallet</Link>
      <p>Diamanten, beloningen en NFT-transacties lopen via DeSo. DeSo Identity controleert je machtiging en kan om toestemming vragen. Voor transacties kunnen netwerkkosten gelden.</p>
      <p>Geen bevestiging ontvangen? Controleer eerst je transactiegeschiedenis voordat je opnieuw betaalt.</p>
      <nav className="flex flex-wrap gap-5 text-[#9adbb2]">
        <Link href="/">Home</Link>
        <Link href="/public">Openbaar</Link>
        <Link href="/transparency">Transparantie</Link>
      </nav>
    </main>
  )
}
