import { getFeaturedCities } from "../../../../lib/via/featured-cities"

export async function GET() {
  return Response.json(
    getFeaturedCities(),
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  )
}
