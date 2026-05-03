import { supabase } from './supabaseClient'

type FoodPlace = {
  id: string
  name: string
  item_name: string
  price: number
  latitude: number
  longitude: number
  category: string
  rating: number
  cost_for_two: number
  price_per_person: number
}

type ScoredFoodPlace = FoodPlace & {
  distance: number
  score: number
  isBestPick: boolean
  timeToReach: number
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

async function getRecommendations(
  userLat: number,
  userLon: number,
  budget: number
): Promise<ScoredFoodPlace[]> {
  const { data, error } = await supabase.from('food_places').select('*')

  console.log('Fetched data:', data)
  console.log('Fetch error:', error)

  if (error) {
    console.error('Supabase error:', error)
    return []
  }

  if (!data || data.length === 0) {
    console.log('No data returned from food_places table.')
    return []
  }

  const filtered = (data as FoodPlace[]).filter(
    (item) => (item.price_per_person || item.price) <= budget
  )
  console.log('Filtered items:', filtered.length)

  const scored: ScoredFoodPlace[] = filtered.map((place) => {
    const distance = haversineDistance(userLat, userLon, place.latitude, place.longitude)
    const timeToReach = Math.round((distance / 5) * 60)
    const budgetScore = 1 - (place.price_per_person || place.price) / budget
    const distanceScore = 1 / (1 + distance)
    const ratingScore = (place.rating ?? 0) / 5
    const score = budgetScore * 0.4 + distanceScore * 0.3 + ratingScore * 0.3
    return { ...place, distance, score, isBestPick: false, timeToReach }
  })

  const sorted = scored.sort((a, b) => b.score - a.score)

  const results = sorted.slice(0, 3).map((item, index) => ({
    ...item,
    isBestPick: index === 0,
  }))

  console.log('Final sorted items:', results)

  return results
}

export { getRecommendations }
