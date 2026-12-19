"use client"

// components/operator/create-order/ward-picker.tsx
// Chọn Tỉnh/Thành rồi Phường/Xã. Backend dùng mã phường/xã (ward_code) khi tạo đơn.

import { useEffect, useState } from "react"
import { listProvinces, listWards, type Province, type Ward } from "@/lib/api/catalog-client"

const DEFAULT_PROVINCE = "48" // Đà Nẵng

export interface WardChange {
  provinceCode: string
  wardCode: string
  wardName: string
}

const selectCls =
  "h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-orange-400 disabled:cursor-not-allowed disabled:bg-field disabled:text-muted"

export function WardPicker({
  provinceCode,
  wardCode,
  onChange,
}: {
  provinceCode: string
  wardCode: string
  onChange: (v: WardChange) => void
}) {
  const province = provinceCode || DEFAULT_PROVINCE
  const [provinces, setProvinces] = useState<Province[]>([])
  const [wardsState, setWardsState] = useState<{ code: string; list: Ward[]; failed: boolean } | null>(null)

  useEffect(() => {
    const ac = new AbortController()
    listProvinces(ac.signal).then(setProvinces).catch(() => {})
    return () => ac.abort()
  }, [])

  useEffect(() => {
    const ac = new AbortController()
    listWards(province, ac.signal)
      .then((list) => setWardsState({ code: province, list, failed: false }))
      .catch((e) => {
        if (e instanceof DOMException && e.name === "AbortError") return
        setWardsState({ code: province, list: [], failed: true })
      })
    return () => ac.abort()
  }, [province])

  const loading = wardsState?.code !== province
  const wards = wardsState?.code === province ? wardsState.list : []

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-xs font-semibold text-ink">
        Tỉnh / Thành phố <span className="text-red-500">*</span>
        <select
          className={`${selectCls} mt-1.5`}
          value={province}
          onChange={(e) => onChange({ provinceCode: e.target.value, wardCode: "", wardName: "" })}
        >
          {provinces.length === 0 && <option value={province}>Đang tải…</option>}
          {provinces.map((p) => (
            <option key={p.code} value={p.code}>{p.fullName}</option>
          ))}
        </select>
      </label>

      <label className="block text-xs font-semibold text-ink">
        Phường / Xã <span className="text-red-500">*</span>
        <select
          className={`${selectCls} mt-1.5`}
          value={wardCode}
          disabled={loading || wards.length === 0}
          onChange={(e) => {
            const w = wards.find((x) => x.code === e.target.value)
            onChange({ provinceCode: province, wardCode: e.target.value, wardName: w?.fullName ?? "" })
          }}
        >
          <option value="">
            {loading ? "Đang tải…" : wardsState?.failed ? "Không tải được danh sách" : "Chọn phường / xã"}
          </option>
          {wards.map((w) => (
            <option key={w.code} value={w.code} disabled={!w.serviceAvailable}>
              {w.fullName}{w.serviceAvailable ? "" : " (chưa phục vụ)"}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}