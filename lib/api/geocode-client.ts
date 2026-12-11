// lib/api/geocode-client.ts
// Đổi địa chỉ chữ thành tọa độ (chạy ở trình duyệt, đi qua /api/geocode).

export interface GeocodeResult {
  latitude: number
  longitude: number
  label: string
  /** true nếu chỉ tìm được vị trí gần đúng (đã bỏ bớt số nhà / hẻm) */
  approximate: boolean
}

export async function geocodeAddress(address: string, signal?: AbortSignal): Promise<GeocodeResult | null> {
  const q = address.trim()
  if (!q) return null
  const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, { signal, cache: "no-store" })
  if (!res.ok) throw new Error(`HTTP_${res.status}`)
  const j = (await res.json()) as {
    found?: boolean
    latitude?: number
    longitude?: number
    label?: string
    approximate?: boolean
  }
  if (!j.found || typeof j.latitude !== "number" || typeof j.longitude !== "number") return null
  return { latitude: j.latitude, longitude: j.longitude, label: j.label ?? "", approximate: !!j.approximate }
}