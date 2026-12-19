import "server-only"
// lib/api/administrative-read.ts
// Danh mục đơn vị hành chính từ backend (administrative-division-controller).
import { backendGet } from "./backend-get"

export type Province = { code: string; name: string; full_name: string; unit_type: string }
export type Ward = Province & { province_code: string }

// Không để API danh mục chậm làm treo giao diện: quá hạn thì báo lỗi TIMEOUT.
function withTimeout<T>(p: Promise<T>, ms = 8000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("TIMEOUT")), ms)
    p.then((v) => { clearTimeout(t); resolve(v) }, (e) => { clearTimeout(t); reject(e) })
  })
}

// GET /provinces
export async function getProvinces(): Promise<Province[]> {
  return withTimeout(backendGet<Province[]>("/provinces"))
}

// GET /provinces/{provinceCode}/wards
export async function getWards(provinceCode: string): Promise<Ward[]> {
  return withTimeout(backendGet<Ward[]>(`/provinces/${encodeURIComponent(provinceCode)}/wards`))
}

// GET /wards/{wardCode}
export async function getWard(wardCode: string): Promise<Ward> {
  return backendGet<Ward>(`/wards/${encodeURIComponent(wardCode)}`)
}