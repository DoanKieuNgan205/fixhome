// app/api/geocode/route.ts
// Đổi địa chỉ chữ thành tọa độ.
// - Nếu .env.local có GOONG_API_KEY: dùng Goong (bản đồ Việt Nam, chính xác hơn với hẻm/số nhà).
// - Nếu không: dùng OpenStreetMap Nominatim (miễn phí, không cần khóa).
// Lưu ý: Nominatim giới hạn 1 yêu cầu/giây và độ chính xác với hẻm/số nhà ở Việt Nam còn hạn chế.
// Khi cần chính xác hơn, thay phần gọi bên dưới bằng Goong / Google / Mapbox, giữ nguyên kết quả trả về.
import { NextResponse } from "next/server"

type Hit = { lat: string; lon: string; display_name: string }

function candidates(q: string, suffix: string): string[] {
  const out: string[] = []
  const add = (s: string) => {
    let t = s.replace(/\s+/g, " ").replace(/\s+,/g, ",").replace(/^[,\s]+|[,\s]+$/g, "")
    if (!t) return
    if (suffix && !t.toLowerCase().includes(suffix.toLowerCase())) t = `${t}, ${suffix}`
    if (!out.includes(t)) out.push(t)
  }
  // Chuẩn hóa: bỏ dấu phẩy thừa, thiếu; "K89/08, Đồng Kè" và "K89/08 Đồng Kè" đều được hiểu như nhau
  const clean = q.replace(/\s+/g, " ").trim()
  const parts = clean.split(",").map((p) => p.trim()).filter(Boolean)
  add(clean)
  // Bỏ phần số nhà / hẻm ở đầu: "K89/08 Đồng Kè" -> "Đồng Kè"
  const noHouse = clean.replace(/^\S*\d\S*[,\s]+/, "")
  add(noHouse)
  // Bỏ dần các phần đầu: "Đồng Kè, Liên Chiểu, Đà Nẵng" -> "Liên Chiểu, Đà Nẵng" -> "Đà Nẵng"
  const rest = noHouse.split(",").map((p) => p.trim()).filter(Boolean)
  for (let i = 1; i < rest.length; i++) add(rest.slice(i).join(", "))
  // Cuối cùng: lấy 2 phần cuối của địa chỉ gốc (quận/huyện, thành phố)
  if (parts.length >= 2) add(parts.slice(-2).join(", "))
  // Nếu có cấu hình thành phố thì lấy tâm thành phố làm phương án cuối
  if (suffix) add(suffix)
  return out.slice(0, 6)
}

async function search(q: string): Promise<Hit | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search")
  url.searchParams.set("format", "jsonv2")
  url.searchParams.set("limit", "1")
  url.searchParams.set("countrycodes", "vn")
  url.searchParams.set("accept-language", "vi")
  url.searchParams.set("q", q)
  const res = await fetch(url, {
    headers: { "User-Agent": "FixHome-Operator/1.0 (internal tool)" },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`HTTP_${res.status}`)
  const data = (await res.json()) as Hit[]
  return data[0] ?? null
}

async function searchGoong(q: string, key: string): Promise<Hit | null> {
  const url = new URL("https://rsapi.goong.io/geocode")
  url.searchParams.set("address", q)
  url.searchParams.set("api_key", key)
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`HTTP_${res.status}`)
  const data = (await res.json()) as {
    results?: { formatted_address?: string; geometry?: { location?: { lat: number; lng: number } } }[]
  }
  const r = data.results?.[0]
  const loc = r?.geometry?.location
  if (!loc) return null
  return { lat: String(loc.lat), lon: String(loc.lng), display_name: r?.formatted_address ?? q }
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim()
  if (!q) return NextResponse.json({ message: "MISSING_QUERY" }, { status: 400 })

  // Tùy chọn: đặt GEOCODE_CITY_SUFFIX="Đà Nẵng" trong .env.local để ưu tiên đúng thành phố
  const suffix = process.env.GEOCODE_CITY_SUFFIX?.trim() ?? ""
  const goongKey = process.env.GOONG_API_KEY?.trim()

  try {
    const list = candidates(q, suffix)
    const errors: string[] = []
    for (let i = 0; i < list.length; i++) {
      if (i > 0 && !goongKey) await new Promise((r) => setTimeout(r, 1100)) // Nominatim giới hạn 1 yêu cầu/giây
      let hit: Hit | null = null
      try {
        hit = goongKey ? await searchGoong(list[i], goongKey) : await search(list[i])
      } /*catch (e) {
        errors.push(`${list[i]} -> ${e instanceof Error ? e.message : "ERROR"}`)
        continue
      }*/catch (e) {
        const cause = (e as { cause?: { code?: string; message?: string } })?.cause
        const reason = cause?.code ?? cause?.message ?? (e instanceof Error ? e.message : "ERROR")
        errors.push(`${list[i]} -> ${reason}`)
        continue
      }
      if (hit) {
        return NextResponse.json({
          found: true,
          latitude: Number(hit.lat),
          longitude: Number(hit.lon),
          label: hit.display_name,
          approximate: i > 0,
        })
      }
    }
    // Nếu mọi lần gọi đều lỗi (bị chặn, hết giới hạn, mất mạng) thì báo lỗi thật thay vì "không tìm thấy"
    if (errors.length === list.length) {
      return NextResponse.json({ message: "GEOCODE_UPSTREAM_ERROR", tried: list, errors }, { status: 502 })
    }
    return NextResponse.json({ found: false, tried: list, errors })
  } catch {
    return NextResponse.json({ message: "GEOCODE_FAILED" }, { status: 502 })
  }
}