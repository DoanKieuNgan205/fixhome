"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, XCircle } from "lucide-react"
import { countByStatus, listRequests, type DeviceRequest, type DeviceStatus } from "@/lib/api/new-device-client"
import { Avatar, DeviceIcon, StatusPill, fmtDateTime, hm, timeAgo, timeTypeLabel, waitedHours } from "./device-ui"

const PAGE_SIZE = 10
const TABS: [DeviceStatus, string][] = [["pending", "Chờ duyệt"], ["approved", "Đã duyệt"], ["rejected", "Đã từ chối"]]

function Stat({ label, value, tone, icon }: { label: string; value: number | null; tone: string; icon: React.ReactNode }) {
  return (
    <div className={`flex items-start justify-between rounded-2xl border p-4 ${tone}`}>
      <div>
        <p className="text-3xl font-bold">{value ?? "–"}</p>
        <p className="mt-1 text-sm">{label}</p>
      </div>
      <span className="grid size-10 place-items-center rounded-xl bg-white/70">{icon}</span>
    </div>
  )
}

const scheduleLabel = (r: DeviceRequest) => (r.scheduledAt ? fmtDateTime(r.scheduledAt) : timeTypeLabel(r.timeType))

function TimeCell({ r }: { r: DeviceRequest }) {
  if (r.status !== "pending") {
    const t = r.reviewedAt ?? r.createdAt
    return (
      <div>
        <p className="text-slate-700">{timeAgo(t)} · {hm(t)}</p>
        {r.reviewedBy != null && <p className="mt-0.5 text-xs text-slate-500">Bởi tài khoản #{r.reviewedBy}</p>}
      </div>
    )
  }
  const hours = waitedHours(r.createdAt)
  return (
    <div>
      <p className="text-slate-700">{timeAgo(r.createdAt)} · {hm(r.createdAt)}</p>
      {hours >= 2 && <p className="mt-0.5 text-xs font-semibold text-red-600">Đã chờ {hours} giờ</p>}
    </div>
  )
}

export function DeviceRequestList() {
  const sp = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const [tab, setTab] = useState<DeviceStatus>(() => TABS.find(([k]) => k === sp.get("tab"))?.[0] ?? "pending")
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<DeviceRequest[] | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [counts, setCounts] = useState<Record<DeviceStatus, number> | null>(null)
  const [error, setError] = useState("")
  const [toast, setToast] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  // Thông báo sau khi duyệt/từ chối ở trang chi tiết (truyền qua ?done=&ref=)
  useEffect(() => {
    const done = sp.get("done")
    const ref = sp.get("ref")
    if (!done) return
    setToast(
      done === "approved"
        ? `Đã thêm thiết bị vào danh mục và bắt đầu tìm thợ${ref ? ` cho đơn #${ref}` : ""}`
        : `Đã từ chối yêu cầu thiết bị${ref ? ` #${ref}` : ""}`,
    )
    router.replace(pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(""), 5000)
    return () => clearTimeout(t)
  }, [toast])

  const load = useCallback(async () => {
    setError("")
    try {
      const r = await listRequests({ status: tab, page, size: PAGE_SIZE })
      setItems(r.items)
      setTotal(r.total)
      setTotalPages(r.totalPages)
    } catch (e) {
      setItems([])
      setError(e instanceof Error ? e.message : "Không tải được danh sách.")
    }
  }, [tab, page])

  useEffect(() => {
    setItems(null)
    void load()
  }, [load, reloadKey])

  useEffect(() => {
    countByStatus().then(setCounts).catch(() => setCounts(null))
  }, [reloadKey])

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">Duyệt thiết bị mới</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Chờ duyệt" value={counts?.pending ?? null} tone="border-orange-100 bg-orange-50 text-orange-700" icon={<Clock className="size-5 text-orange-500" />} />
        <Stat label="Đã duyệt" value={counts?.approved ?? null} tone="border-emerald-100 bg-emerald-50 text-emerald-700" icon={<CheckCircle2 className="size-5 text-emerald-500" />} />
        <Stat label="Đã từ chối" value={counts?.rejected ?? null} tone="border-red-100 bg-red-50 text-red-700" icon={<XCircle className="size-5 text-red-500" />} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => { setTab(k); setPage(1) }}
              className={`flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold ${tab === k ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
              {l}
              {k === "pending" && (counts?.pending ?? 0) > 0 && <span className="rounded-full bg-orange-500 px-1.5 text-[11px] text-white">{counts?.pending}</span>}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">Đơn của khách chỉ được tạo và bắt đầu tìm thợ sau khi thiết bị được duyệt</p>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="h-8 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600">Thử lại</button>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-slate-500">
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="px-4 py-3 text-left font-semibold">Thiết bị đề xuất</th>
                <th className="px-3 text-left font-semibold">Khách hàng</th>
                <th className="px-3 text-left font-semibold">Địa chỉ</th>
                <th className="px-3 text-left font-semibold">Lịch hẹn</th>
                <th className="px-3 text-left font-semibold">Thời gian gửi</th>
                <th className="px-3 text-left font-semibold">Trạng thái</th>
                <th className="px-4 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items === null && Array.from({ length: 3 }).map((_, i) => (
                <tr key={i}><td colSpan={7} className="px-4 py-5"><div className="h-8 animate-pulse rounded-lg bg-slate-100" /></td></tr>
              ))}
              {items?.length === 0 && !error && <tr><td colSpan={7} className="py-12 text-center text-slate-500">Không có yêu cầu nào.</td></tr>}
              {items?.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><DeviceIcon type={r.deviceName} /></span>
                      <div>
                        <p className="font-semibold text-slate-900">{r.deviceName || "(chưa có tên)"}</p>
                        <p className="text-xs text-slate-500">Yêu cầu #{r.id}{r.categoryId != null ? ` · Danh mục #${r.categoryId}` : ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex items-center gap-2">
                      <Avatar name={r.contactName || "?"} />
                      <div>
                        <p className="font-medium text-slate-900">{r.contactName || "—"}</p>
                        <p className="text-xs text-slate-500">{r.contactPhone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[220px] px-3 py-4">
                    <p className="line-clamp-2 text-slate-700">{r.address || "—"}</p>
                    {r.wardCode && <p className="mt-0.5 font-mono text-[11px] text-slate-400">{r.wardCode}</p>}
                  </td>
                  <td className="px-3 py-4 text-slate-700">{scheduleLabel(r)}</td>
                  <td className="px-3 py-4"><TimeCell r={r} /></td>
                  <td className="px-3 py-4">
                    <StatusPill status={r.status} />
                    {r.status === "approved" && r.orderId != null && <p className="mt-1 text-xs font-semibold text-orange-600">Đơn #{r.orderId}</p>}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Link href={`/operator/device-requests/${r.id}`}
                      className={`inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold ${r.status === "pending" ? "bg-orange-500 text-white hover:bg-orange-600" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                      {r.status === "pending" ? "Xem xét" : "Chi tiết"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>Hiển thị {from} - {to} trên tổng số {total} yêu cầu</span>
          <div className="flex items-center gap-1">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Trang trước" className="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft className="size-4" /></button>
            <span className="grid size-8 place-items-center rounded-lg bg-slate-900 text-xs font-semibold text-white">{page}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)} aria-label="Trang sau" className="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight className="size-4" /></button>
          </div>
        </div>
      </section>

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <CheckCircle2 className="size-4" /> {toast}
        </div>
      )}
    </div>
  )
}