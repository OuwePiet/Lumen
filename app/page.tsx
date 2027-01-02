import ViaHomeIntro from "./via-home-intro"
import ViaFeatured from "./via-featured"
import ViaHomeCenterActions from "./via-home-center-actions"
import ViaSeasonal from "./via-seasonal"
import ViaNewYear from "./via-new-year"
import { ViaSnowbank } from "./via-winter-detail"
import ViaWorldClock from "./via-world-clock"
import { getFeaturedCities } from "../lib/via/featured-cities"

export default async function Home() {
  const featured = await getFeaturedCities()
  return (
    <main className="via-home-modern" aria-label="VIA homepage">
      <ViaSeasonal />
      <ViaNewYear />
      <ViaWorldClock />
      <ViaHomeIntro />
      <ViaHomeCenterActions />
      <ViaFeatured initialItems={featured.items} />
      <ViaSnowbank />
    </main>
  )
}
