import Link from "next/link"
import ViaFeatured from "./via-featured"
import ViaHomeCenterActions from "./via-home-center-actions"
import ViaSeasonal from "./via-seasonal"
import ViaNewYear from "./via-new-year"
import { ViaNewYearGreeting, ViaSnowbank } from "./via-winter-detail"
import ViaWorldClock from "./via-world-clock"
import { getFeaturedCities } from "../lib/via/featured-cities"

export default async function Home() {
  const featured = await getFeaturedCities()
  return (
    <main className="via-home-modern" aria-label="VIA homepage">
      <ViaSeasonal />
      <ViaNewYear />
      <ViaWorldClock />
      <section className="via-modern-hero via-hero-flex">
        <div className="via-hero-copy">
        <span className="via-modern-eyebrow">POWERED BY DESO BLOCKCHAIN</span>
        <h1>Jouw wereld, <span>decentraal</span> en verbonden.</h1>
        <p>Ontdek sociale posts, NFT's en wereldwijde communities op één platform.</p>
        <div className="via-modern-cta"><a href="#via-shared-menu">Start met VIA</a><a href="#via-modern-featured">Eerst rondkijken</a></div>
        </div><ViaNewYearGreeting />
      </section>
      <section id="via-modern-featured" aria-label="Uitgelicht in VIA">
        <div className="via-modern-mobile-quick"><Link href="/social">Postkantoor</Link><Link href="/collection">VIA-deeds</Link><Link href="/wereldkalender">Wereldkalender</Link><Link href="/music">VIA Play</Link></div>
        <div className="via-modern-stories">
          <Link href="/communities"><small>WERELDWIJD</small><strong>VIA World Hubs</strong></Link>
          <Link href="/collection"><small>COLLECTIBLES</small><strong>VIA-deeds Galerij</strong></Link>
          <Link href="/wereldkalender"><small>AGENDA</small><strong>World Calendar</strong></Link>
        </div>
      </section>
      <ViaHomeCenterActions />
      <ViaFeatured initialItems={featured.items} />
      <ViaSnowbank />
    </main>
  )
}
