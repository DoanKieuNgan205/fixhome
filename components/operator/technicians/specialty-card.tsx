"use client"

import { useEffect, useState } from "react"
import { verificationLabel, verificationTone } from "@/lib/admin/technician-detail-utils"
import { listCategories } from "@/lib/api/catalog-client"
import type { ApiTechnicianSpecialty } from "@/lib/api/types"

export function SpecialtyCard({ technicianId }: { technicianId: number }) {
  const [items, setItems] = useState<ApiTechnicianSpecialty[] | null>(null)
  const [names, setNames] = useState<Record<number, string>>({})
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    fetch("/api/operator/technician-specialties", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json() as Promise<ApiTechnicianSpecialty[]>
      })
      .then((all) => { if (!cancelled) setItems(all.filter((s) => s.technician_id === technicianId)) })
      .catch(() => { if (!cancelled) setFailed(true) })

    listCategories()
      .then((list) => {
        if (!cancelled) setNames(Object.fromEntries(list.map((c) => [c.id, c.name])))
      })
      .catch(() => {})

    return () => { cancelled = true }
  }, [technicianId])

  return (
    <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
      <h2 className="text-sm font-bold text-ink">Chuyên môn</h2>
      <div className="mt-4 space-y-2 text-sm">
        {failed && <p className="text-red-600">Không tải được chuyên môn.</p>}
        {!failed && items === null && <p className="text-muted">Đang tải…</p>}
        {items?.length === 0 && <p className="text-muted">Chưa đăng ký chuyên môn nào.</p>}
        {items?.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3 rounded-lg bg-field/60 px-3 py-2.5">
            <div>
              <div className="font-medium text-ink">{names[s.category_id] ?? `Nhóm #${s.category_id}`}</div>
              <div className="text-xs text-muted">
                {s.accept_all_devices ? "Nhận mọi thiết bị" : `${s.device_type_ids.length} loại thiết bị`}
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${verificationTone(s.status)}`}>
              {verificationLabel(s.status)}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}