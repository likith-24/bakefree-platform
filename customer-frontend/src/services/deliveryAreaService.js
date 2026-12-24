import { API_BASE_URL } from './productService.js'

export async function fetchDeliveryAreas({ signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/delivery-areas`, { signal })
  if (!response.ok) {
    throw new Error(`Delivery areas request returned HTTP ${response.status}`)
  }
  const payload = await response.json()
  if (!Array.isArray(payload?.cities)) {
    throw new Error('Expected the delivery areas API to return a cities array.')
  }
  return payload.cities.filter((city) => typeof city === 'string' && city.trim())
}
