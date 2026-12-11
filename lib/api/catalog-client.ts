// lib/api/catalog-client.ts
// Danh mục dịch vụ và loại thiết bị (chạy ở trình duyệt, đi qua /api/catalog/...).

export interface Category {
  id: number
  code: string
  name: string
  description: string | null
  iconUrl: string | null
}

export interface DeviceType extends Category {
  categoryId: number
}

type Raw = Record<string, unknown>
const s = (v: unknown) => (v == null || v === "" ? null : String(v))

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, { signal, cache: "no-store" })
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e
    throw new Error("NETWORK")
  }
  if (!res.ok) throw new Error(`HTTP_${res.status}`)
  return res.json()
}

function toCategory(r: unknown): Category | null {
  if (!r || typeof r !== "object") return null
  const o = r as Raw
  const id = Number(o.id)
  if (!Number.isInteger(id) || id <= 0) return null
  if (o.is_active === false) return null // chỉ hiện danh mục đang hoạt động
  return {
    id,
    code: s(o.code) ?? "",
    name: s(o.name) ?? `Danh mục #${id}`,
    description: s(o.description),
    iconUrl: s(o.icon_url),
  }
}

/** GET /service-categories */
export async function listCategories(signal?: AbortSignal): Promise<Category[]> {
  const raw = await getJson("/api/catalog/categories", signal)
  return (Array.isArray(raw) ? raw : []).map(toCategory).filter((x): x is Category => x !== null)
}

/** GET /service-categories/{categoryId}/device-types */
export async function listDeviceTypes(categoryId: number, signal?: AbortSignal): Promise<DeviceType[]> {
  const raw = await getJson(`/api/catalog/categories/${categoryId}/device-types`, signal)
  return (Array.isArray(raw) ? raw : [])
    .map((r) => {
      const c = toCategory(r)
      if (!c) return null
      const catId = Number((r as Raw).category_id ?? categoryId)
      return { ...c, categoryId: Number.isInteger(catId) ? catId : categoryId }
    })
    .filter((x): x is DeviceType => x !== null)
}

/* =========================================================
   Tỉnh/Thành và Phường/Xã
   ========================================================= */

export interface Province {
  code: string
  name: string
  fullName: string
}

export interface Ward extends Province {
  provinceCode: string
  unitType: string
  serviceAvailable: boolean
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "vi")

/** GET /provinces */
export async function listProvinces(signal?: AbortSignal): Promise<Province[]> {
  const raw = await getJson("/api/catalog/provinces", signal)
  return (Array.isArray(raw) ? raw : [])
    .map((r): Province | null => {
      const o = (r && typeof r === "object" ? r : {}) as Raw
      const code = s(o.code)
      if (!code) return null
      const name = s(o.name) ?? code
      return { code, name, fullName: s(o.full_name) ?? name }
    })
    .filter((x): x is Province => x !== null)
    .sort(byName)
}

/** GET /provinces/{provinceCode}/wards */
export async function listWards(provinceCode: string, signal?: AbortSignal): Promise<Ward[]> {
  const raw = await getJson(`/api/catalog/provinces/${encodeURIComponent(provinceCode)}/wards`, signal)
  return (Array.isArray(raw) ? raw : [])
    .map((r): Ward | null => {
      const o = (r && typeof r === "object" ? r : {}) as Raw
      const code = s(o.code)
      if (!code) return null
      const name = s(o.name) ?? code
      return {
        code,
        name,
        fullName: s(o.full_name) ?? name,
        provinceCode: s(o.province_code) ?? provinceCode,
        unitType: s(o.unit_type) ?? "",
        serviceAvailable: o.is_service_available !== false,
      }
    })
    .filter((x): x is Ward => x !== null)
    .sort(byName)
}