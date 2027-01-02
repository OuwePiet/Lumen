"use client"
import {useUI} from "../via-ui"
import Link from "next/link"

export default function PaymentNavigationPage() {
  const {ui}=useUI()
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-5 py-10 text-zinc-100">
      <h1 className="text-2xl font-bold">{ui("pay")}</h1>
      <p>{ui("payIntro")}</p>
      <Link className="inline-block rounded-full bg-[#9adbb2] px-5 py-3 text-black" href="/wallet">MyWallet</Link>
      <p>{ui("payInfo")}</p>
      <p>{ui("uncertain")}</p>
      <nav className="flex flex-wrap gap-5 text-[#9adbb2]">
        <Link href="/">{ui("home")}</Link>
        <Link href="/public">{ui("public")}</Link>
        <Link href="/transparency">{ui("transparency")}</Link>
      </nav>
    </main>
  )
}
