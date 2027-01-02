"use client"
import Link from "next/link"
import {useUI} from "./via-ui"
import {ViaNewYearGreeting} from "./via-winter-detail"
export default function ViaHomeIntro(){
  const {ui}=useUI()
  return <>
      <section className="via-modern-hero via-hero-flex">
        <div className="via-hero-copy">
        <span className="via-modern-eyebrow">{ui("powered")}</span>
        <h1>{ui("world")}<span>{ui("green")}</span>{ui("end")}</h1>
        <p>{ui("intro")}</p>
        <div className="via-modern-cta"><a href="#via-shared-menu">{ui("start")}</a><a href="#via-modern-featured">{ui("look")}</a></div>
        </div><ViaNewYearGreeting />
      </section>
      <section id="via-modern-featured" aria-label="Uitgelicht in VIA">
        <div className="via-modern-mobile-quick"><Link href="/social">{ui("post")}</Link><Link href="/collection">VIA-deeds</Link><Link href="/wereldkalender">{ui("calendar")}</Link><Link href="/music">VIA Play</Link></div>
        <div className="via-modern-stories">
          <Link href="/communities"><small>{ui("global")}</small><strong>{ui("hub")}</strong></Link>
          <Link href="/collection"><small>{ui("collect")}</small><strong>{ui("gallery")}</strong></Link>
          <Link href="/wereldkalender"><small>{ui("agenda")}</small><strong>{ui("calendar")}</strong></Link>
        </div>
      </section>
  </>
}
