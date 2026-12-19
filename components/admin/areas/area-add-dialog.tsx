/*"use client"

// components/admin/areas/area-add-dialog.tsx
// Thêm khu vực: chọn tỉnh/thành (GET /provinces) rồi chọn phường/xã (GET /provinces/{code}/wards).
import { useState, useTransition } from "react"
import { MapPin } from "lucide-react"
import { Modal } from "./area-toggle-dialog"
import { createArea, loadWards } from "@/app/(admin)/admin/areas/actions"
import type { Province, Ward } from "@/lib/api/administrative-read"

const input = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20 disabled:bg-slate-50"

export function AreaAddDialog({ provinces, onClose, onDone }: { provinces: Province[]; onClose: () => void; onDone: (m: string) => void }) {
  const [pending, start] = useTransition()
  const [loading, startLoad] = useTransition()
  const [province, setProvince] = useState("")
  const [wards, setWards] = useState<Ward[]>([])
  const [ward, setWard] = useState("")
  const [error, setError] = useState("")

  function pickProvince(code: string) {
    setProvince(code); setWard(""); setWards([]); setError("")
    if (!code) return
    startLoad(async () => {
      const r = await loadWards(code)
      r.ok ? setWards(r.wards) : setError(r.error)
    })
  }

  function submit() {
    const p = provinces.find((x) => x.code === province)
    const w = wards.find((x) => x.code === ward)
    if (!p) return setError("Vui lòng chọn tỉnh/thành phố.")
    if (!w) return setError("Vui lòng chọn phường/xã.")
    setError("")
    start(async () => {
      const r = await createArea({ name: w.name, city: p.name, provinceCode: p.code, wardCode: w.code })
      r.ok ? onDone(r.message) : setError(r.error)
    })
  }

  return (
    <Modal
      title="Thêm khu vực" sub="Khu vực mới được tạo ở trạng thái tắt, bật sau khi đã có KTV"
      icon={<MapPin className="size-5" />} tone="cta" onClose={onClose}
      footer={<>
        <button onClick={onClose} className="h-10 rounded-lg bg-slate-100 px-5 text-sm font-semibold text-ink hover:bg-slate-200">Hủy</button>
        <button onClick={submit} disabled={pending || loading} className="h-10 rounded-lg bg-cta px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
          {pending ? "Đang lưu…" : "Lưu khu vực"}
        </button>
      </>}
    >
      {provinces.length === 0 && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Không tải được danh mục tỉnh/thành từ hệ thống. Vui lòng đóng và thử lại sau.</p>
      )}
      <div>
        <label className="mb-1 block text-sm font-semibold text-ink">Tỉnh/Thành phố <span className="text-red-500">*</span></label>
        <select value={province} onChange={(e) => pickProvince(e.target.value)} disabled={provinces.length === 0} className={input}>
          <option value="">Chọn tỉnh/thành phố</option>
          {provinces.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-semibold text-ink">Phường/Xã <span className="text-red-500">*</span></label>
        <select value={ward} onChange={(e) => setWard(e.target.value)} disabled={!province || loading} className={input}>
          <option value="">{loading ? "Đang tải…" : "Chọn phường/xã"}</option>
          {wards.map((w) => <option key={w.code} value={w.code}>{w.full_name || w.name}</option>)}
        </select>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
    </Modal>
  )
}*/