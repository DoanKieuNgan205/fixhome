import "server-only"
import { proxy } from "@/lib/api/backend"

export type RawArea = {
  ward_code: string
  name: string
  full_name?: string
  province_code: string
  province_name: string
  is_active: boolean
}
export type RawAreaPage = {
  content: RawArea[]
  page: number
  page_size: number
  total_elements: number
  total_pages: number
  first: boolean
  last: boolean
}

export class AreaApiError extends Error {
  constructor(public code: string, public status: number, public detail?: string) {
    super(code)
  }
}

async function call<T>(path: string, method: "GET" | "PATCH", body?: unknown): Promise<T> {
  const res = await proxy(path, method, body)
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new AreaApiError(String(data?.error ?? "SERVER"), res.status, data?.message)
  return data as T
}

export const WARD_CODE = /^\d{5}$/

export function fetchAreaPage(qs: URLSearchParams) {
  return call<RawAreaPage>(`/admin/operating-areas?${qs}`, "GET")
}
export function fetchArea(wardCode: string) {
  return call<RawArea>(`/admin/operating-areas/${encodeURIComponent(wardCode)}`, "GET")
}
export function setAreaActive(wardCode: string, isActive: boolean) {
  return call<RawArea>(`/admin/operating-areas/${encodeURIComponent(wardCode)}/status`, "PATCH", { is_active: isActive })
}