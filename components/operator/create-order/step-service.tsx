"use client"

import { useEffect, useMemo, useState } from "react"
import { Check, Search, ShieldCheck, Wrench } from "lucide-react"
import { INSPECTION_FEE, money } from "@/lib/operator/mock-create-order"
import type { OrderDraft } from "@/lib/operator/create-order-payload"
import { listCategories, listDeviceTypes, type Category, type DeviceType } from "@/lib/api/catalog-client"

const TONES = [
  "bg-blue-50 text-blue-600", "bg-orange-50 text-orange-600", "bg-cyan-50 text-cyan-600", "bg-indigo-50 text-indigo-600",
  "bg-emerald-50 text-emerald-600", "bg-purple-50 text-purple-600", "bg-amber-50 text-amber-600", "bg-green-50 text-green-600",
]

type Props = { draft: OrderDraft; patch: (p: Partial<OrderDraft>) => void }

/** Bước 1: chọn danh mục (tab) và loại thiết bị (thẻ) từ API thật. */
export function StepService({ draft, patch }: Props) {
  const [categories, setCategories] = useState<Category[]>([])
  const [catLoading, setCatLoading] = useState(true)
  const [catError, setCatError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  const [picked, setPicked] = useState<number | null>(null)
  const [typesByCat, setTypesByCat] = useState<Record<number, DeviceType[]>>({})
  const [typesError, setTypesError] = useState<Record<number, string>>({})
  const [q, setQ] = useState("")

  // Danh mục đang xem: tab vừa bấm, nếu chưa có thì danh mục của lựa chọn hiện tại, rồi đến danh mục đầu tiên
  const activeId = picked ?? draft.categoryId ?? categories[0]?.id ?? null

  useEffect(() => {
    const ac = new AbortController()
    listCategories(ac.signal)
      .then((list) => {
        setCategories(list)
        setCatError("")
      })
      .catch((e) => {
        if (!ac.signal.aborted) setCatError(e instanceof Error && e.message === "NETWORK" ? "Không kết nối được máy chủ." : "Không tải được danh mục dịch vụ.")
      })
      .finally(() => {
        if (!ac.signal.aborted) setCatLoading(false)
      })
    return () => ac.abort()
  }, [reloadKey])

  useEffect(() => {
    if (activeId == null || typesByCat[activeId] || typesError[activeId]) return
    const ac = new AbortController()
    listDeviceTypes(activeId, ac.signal)
      .then((list) => setTypesByCat((m) => ({ ...m, [activeId]: list })))
      .catch(() => {
        if (!ac.signal.aborted) setTypesError((m) => ({ ...m, [activeId]: "Không tải được loại thiết bị." }))
      })
    return () => ac.abort()
  }, [activeId, typesByCat, typesError])

  const types = activeId != null ? typesByCat[activeId] : undefined
  const loadingTypes = activeId != null && !types && !typesError[activeId]

  const list = useMemo(() => {
    const k = q.trim().toLowerCase()
    return (types ?? []).filter((t) => !k || `${t.name} ${t.description ?? ""}`.toLowerCase().includes(k))
  }, [types, q])

  function retry() {
    setCatLoading(true)
    setCatError("")
    setReloadKey((k) => k + 1)
    setTypesError({})
  }

  function choose(t: DeviceType) {
    patch({
      categoryId: t.categoryId,
      deviceTypeId: t.id,
      serviceId: String(t.id),
      categoryName: categories.find((c) => c.id === t.categoryId)?.name,
      deviceTypeName: t.name,
    })
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">Danh mục dịch vụ khả dụng</h2>
            <p className="mt-0.5 text-xs text-muted">Chọn loại thiết bị cần sửa phù hợp với yêu cầu thực tế của khách hàng</p>
          </div>
          <div className="flex h-10 w-full max-w-[260px] items-center gap-2 rounded-lg bg-field px-3 focus-within:ring-2 focus-within:ring-cta/15">
            <Search className="size-4 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm trong danh mục này..."
              className="h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
          </div>
        </div>

        {catLoading && <p className="mt-4 text-sm text-muted">Đang tải danh mục…</p>}
        {catError && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {catError}{" "}
            <button type="button" onClick={retry} className="font-semibold underline">Thử lại</button>
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2" role="tablist">
          {categories.map((c) => {
            const active = activeId === c.id
            const count = typesByCat[c.id]?.length
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={active}
                onClick={() => { setPicked(c.id); setQ("") }}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold ${
                  active ? "bg-slate-900 text-white" : "bg-field text-body hover:bg-slate-200"
                }`}
              >
                {c.name}
                {count != null && (
                  <span className={`rounded-full px-1.5 text-[10px] ${active ? "bg-orange-500 text-white" : "bg-white text-muted"}`}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {loadingTypes && <p className="col-span-full py-6 text-center text-sm text-muted">Đang tải loại thiết bị…</p>}
          {activeId != null && typesError[activeId] && (
            <p role="alert" className="col-span-full py-6 text-center text-sm text-red-600">
              {typesError[activeId]}{" "}
              <button type="button" onClick={retry} className="font-semibold underline">Thử lại</button>
            </p>
          )}
          {types && list.length === 0 && (
            <p className="col-span-full py-6 text-center text-sm text-muted">Không có loại thiết bị phù hợp</p>
          )}
          {list.map((t, i) => {
            const active = draft.deviceTypeId === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => choose(t)}
                aria-pressed={active}
                className={`relative rounded-xl border p-4 text-left transition ${
                  active ? "border-cta bg-orange-50/50 ring-1 ring-cta" : "border-line bg-white hover:border-slate-300"
                }`}
              >
                {active && (
                  <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-cta text-white">
                    <Check className="size-3" />
                  </span>
                )}
                <span className={`flex size-9 items-center justify-center overflow-hidden rounded-lg ${TONES[i % TONES.length]}`}>
                  {t.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.iconUrl} alt="" className="size-9 object-cover" />
                  ) : (
                    <Wrench className="size-4" />
                  )}
                </span>
                <div className="mt-3 text-[13px] font-bold text-ink">{t.name}</div>
                {t.description && (
                  <p className={`mt-1 line-clamp-2 text-[11px] ${active ? "text-cta" : "text-muted"}`}>{t.description}</p>
                )}
                <p className="mt-3 rounded-md bg-field px-2 py-1.5 text-[10px] text-muted">Giá do KTV báo sau khi kiểm tra</p>
              </button>
            )
          })}
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-lg bg-field/70 p-3 text-xs text-body">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue-600" />
          <span>
            <b className="text-ink">Chính sách kiểm tra:</b> Phí kiểm tra tại nhà niêm yết {money(INSPECTION_FEE)}. KTV chỉ
            tiến hành sửa sau khi khách chốt báo giá chi tiết.
          </span>
        </p>
      </section>
    </div>
  )
}