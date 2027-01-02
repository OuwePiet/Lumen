import photos from "./stadsfotos.json"

const CITY_POOL = [
  { city: "Tokyo", country: "Japan" },
  { city: "New York", country: "United States" },
  { city: "Lagos", country: "Nigeria" },
  { city: "São Paulo", country: "Brazil" },
  { city: "Seoul", country: "South Korea" },
  { city: "Mumbai", country: "India" },
  { city: "Sydney", country: "Australia" },
  { city: "Paris", country: "France" },
  { city: "Mexico City", country: "Mexico" },
  { city: "Cape Town", country: "South Africa" },
  { city: "Amsterdam", country: "Netherlands" },
  { city: "Singapore", country: "Singapore" },
] as const

const localDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit",
})

export function getFeaturedCities(date = new Date()) {
  const day = localDate.format(date)
  const offset = (Date.parse(day + "T00:00:00Z") - Date.UTC(2027, 0, 2)) / 86400000
  const items = [0, 3, 6, 9].map(step => {
    const place = CITY_POOL[((offset + step) % 12 + 12) % 12]
    return { ...place, ...photos[place.city], seasonal: false }
  })
  return { day, month: day.slice(0, 7), source: "Wikimedia Commons", items }
}
