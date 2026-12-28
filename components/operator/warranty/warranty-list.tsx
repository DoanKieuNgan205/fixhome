"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Clock, Inbox, RefreshCcw, RefreshCw, Search } from "lucide-react"
import { listWarranty, warrantyErrorMessage, type Stage, type WarrantyPage } from "@/lib/api/warranty-client"
import { useOrderInfos } from "@/lib/operator/warranty-order-info"
import { ConfirmScheduleDialog } from "@/components/operator/hotline/hotline-forms"
import { Avatar, StagePill, fmtDateTime, waitLabel } from "./warranty-ui"

const PAGE_SIZE = 20
type Tab = Exclude<Stage, "other">
const TABS: { key: Tab; label: string }[] = [
  { key: "waiting", label: "Chờ phân công" },
  { key: "processing", label: "Đang xử lý" },
  { key: "done", label: "Hoàn tất" },
  { key: "cancelled", label: "Đã hủy" },
]
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

export function WarrantyList() {
  const [page, setPage] = useState(0) // chỉ số trang của giao diện (bắt đầu từ 0)
  const [data, setData] = useState<WarrantyPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [tick, setTick] = useState(0)
  const [tab, setTab] = useState<Tab>("waiting")
  const [tabChosen, setTabChosen] = useState(false)
  const [q, setQ] = useState("")
  const [service, setService] = useState("")
  const [confirmId, setConfirmId] = useState<string | null>(null)

  // Tải lại danh sách khi có thao tác hotline thành công
  useEffect(() => {
    const reload = () => setTick((t) => t + 1)
    window.addEventListener("warranty:changed", reload)
    return () => window.removeEventListener("warranty:changed", reload)
  }, [])

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError("")
    listWarranty(page, PAGE_SIZE, ctrl.signal)
      .then((d) => !ctrl.signal.aborted && setData(d))
      .catch((e) => !ctrl.signal.aborted && setError(warrantyErrorMessage(e)))
      .finally(() => !ctrl.signal.aborted && setLoading(false))
    return () => ctrl.abort()
  }, [page, tick])

  // Lần tải đầu: nếu "Chờ phân công" trống thì mở tab đầu tiên có dữ liệu
  useEffect(() => {
    if (tabChosen || !data || data.items.length === 0) return
    if (data.items.some((w) => w.stage === tab)) return
    const first = TABS.find((t) => data.items.some((w) => w.stage === t.key))
    if (first) setTab(first.key)
  }, [data, tab, tabChosen])

  const list = useMemo(() => data?.items ?? [], [data])
  const count = (s: Stage) => list.filter((w) => w.stage === s).length
  const services = useMemo(
    () => Array.from(new Set(list.map((w) => w.deviceName).filter((x): x is string => !!x))).sort(),
    [list],
  )

  // Tên khách, KTV lấy từ đơn gốc cho các dòng đang hiển thị
  const tabItems = useMemo(() => list.filter((w) => w.stage === tab), [list, tab])
  const orderIds = useMemo(
    () => Array.from(new Set(tabItems.map((w) => w.orderId).filter((x): x is string => !!x))),
    [tabItems],
  )
  const infoOf = useOrderInfos(orderIds)

  const rows = useMemo(() => {
    const k = norm(q.trim())
    return tabItems.filter((w) => {
      if (service && w.deviceName !== service) return false
      if (!k) return true
      const info = infoOf(w.orderId)
      return norm(
        `${w.code} ${w.orderCode ?? ""} ${w.deviceName ?? ""} ${w.address ?? ""} ${w.issue} ${info?.customer ?? ""} ${info?.phone ?? ""}`,
      ).includes(k)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabItems, q, service, infoOf])

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Yêu cầu bảo hành</h1>
        <button type="button" aria-label="Tải lại" onClick={() => setTick((t) => t + 1)} className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50">
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={<ClipboardList className="size-5" />} tone="bg-orange-50 text-orange-600" value={String(count("waiting"))} label="Chờ phân công" />
        <Stat icon={<RefreshCcw className="size-5" />} tone="bg-blue-50 text-blue-600" value={String(count("processing"))} label="Đang xử lý" />
        <Stat icon={<Clock className="size-5" />} tone="bg-slate-100 text-slate-400" value="—" label="Sắp hết hạn bảo hành" muted />
        <Stat icon={<CheckCircle2 className="size-5" />} tone="bg-emerald-50 text-emerald-600" value={String(count("done"))} label="Hoàn tất" />
      </div>
      <p className="-mt-3 text-[11px] text-slate-400">Số liệu, tab và bộ lọc áp dụng trên trang đang tải ({list.length} dòng).</p>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setTick((t) => t + 1)} className="font-semibold underline">Thử lại</button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const on = tab === t.key
          return (
            <button key={t.key} type="button" onClick={() => { setTab(t.key); setTabChosen(true) }} className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
              {t.label}
              <span className={`rounded-full px-1.5 text-[11px] ${on ? "bg-orange-500 text-white" : "bg-slate-100 text-slate-500"}`}>{count(t.key)}</span>
            </button>
          )
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <label className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã yêu cầu, đơn gốc, khách, thiết bị, địa chỉ…" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100" />
          </label>
          <select value={service} onChange={(e) => setService(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm">
            <option value="">Tất cả thiết bị</option>
            {services.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1300px] table-fixed text-left text-sm">
            <colgroup>
              <col className="w-[110px]" />
              <col className="w-[210px]" />
              <col className="w-[180px]" />
              <col className="w-[230px]" />
              <col />
              <col className="w-[150px]" />
              <col className="w-[150px]" />
              <col className="w-[140px]" />
            </colgroup>
            <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã yêu cầu</th>
                <th className="px-4 py-3">Đơn gốc</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Thiết bị & địa chỉ</th>
                <th className="px-4 py-3">Vấn đề</th>
                <th className="px-4 py-3">Lịch hẹn</th>
                <th className="px-4 py-3">KTV</th>
                <th className="px-4 py-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 ${loading && data ? "opacity-60" : ""}`}>
              {loading && !data && Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 8 }).map((__, j) => <td key={j} className="px-4 py-4"><div className="h-4 animate-pulse rounded bg-slate-100" /></td>)}</tr>
              ))}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-16 text-center">
                  <div className="mx-auto grid size-12 place-items-center rounded-full bg-slate-100 text-slate-400"><Inbox className="size-6" /></div>
                  <p className="mt-3 font-semibold text-slate-700">Không có yêu cầu nào</p>
                  <p className="text-xs text-slate-500">Thử đổi tab hoặc từ khóa tìm kiếm.</p>
                </td></tr>
              )}
              {rows.map((w) => {
                const wait = waitLabel(w.createdAt)
                const info = infoOf(w.orderId)
                const techId = w.replacementTechId ?? w.originalTechId
                const techName = info?.techName ?? null
                const canConfirm = Boolean(w.scheduledAt) && (w.stage === "waiting" || w.stage === "processing")
                return (
                  <tr key={w.id} className="transition hover:bg-orange-50/40">
                    <td className="px-4 py-4">
                      <div className="flex items-start gap-2">
                        {w.stage === "waiting" && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange-500" />}
                        <div>
                          <div className="font-semibold text-slate-900">#{w.code.replace(/^#/, "")}</div>
                          <div className={`text-[11px] ${w.stage === "waiting" && wait.late ? "font-semibold text-red-600" : "text-slate-500"}`}>
                            {w.stage === "waiting" && wait.late ? `Đã chờ ${wait.text.replace(" trước", "")}` : wait.text}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="whitespace-nowrap font-semibold text-orange-600">{w.orderCode ? `#${w.orderCode}` : "—"}</div>
                      <div className="mt-1"><StagePill stage={w.stage} raw={w.rawStatus} /></div>
                    </td>
                    <td className="px-4 py-4">
                      {info === undefined && w.orderId ? (
                        <div className="space-y-1.5"><div className="h-3.5 w-24 animate-pulse rounded bg-slate-100" /><div className="h-3 w-20 animate-pulse rounded bg-slate-100" /></div>
                      ) : info?.customer || info?.phone ? (
                        <div className="flex items-center gap-2.5">
                          <Avatar name={info?.customer ?? null} />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-800">{info?.customer ?? "Khách hàng"}</div>
                            <div className="text-[11px] text-slate-500">{info?.phone ?? ""}</div>
                          </div>
                        </div>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-4">
                      <div className="truncate font-semibold text-slate-800">{w.deviceName ?? "—"}</div>
                      <div className="truncate text-[11px] text-slate-500" title={w.address ?? ""}>{w.address ?? ""}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        {w.mediaUrls[0] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={w.mediaUrls[0]} alt="" className="size-10 shrink-0 rounded-lg border border-slate-200 object-cover" />
                        )}
                        <span className="line-clamp-2 text-slate-700">{w.issue}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">{fmtDateTime(w.scheduledAt)}</td>
                    <td className="px-4 py-4">
                      {techId ? (
                        <div className="flex items-center gap-2.5">
                          <Avatar name={techName ?? techId} />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-slate-800">{techName ?? `KTV #${techId}`}</div>
                            <div className="text-[11px] text-slate-500">{w.replacementTechId ? "KTV thay thế" : `KTV đơn gốc · #${techId}`}</div>
                          </div>
                        </div>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-center gap-1.5">
                        <Link href={`/operator/warranty/${encodeURIComponent(w.id)}`} className={`inline-flex h-9 w-full max-w-[120px] items-center justify-center rounded-lg text-xs font-semibold transition ${w.stage === "waiting" ? "bg-orange-500 text-white shadow-sm shadow-orange-500/20 hover:bg-orange-600" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
                          {w.stage === "waiting" ? "Xử lý" : "Xem"}
                        </Link>
                        {canConfirm && (
                          <button type="button" onClick={() => setConfirmId(String(w.id))} className="inline-flex h-8 w-full max-w-[120px] items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100">
                            <CalendarCheck className="size-3.5" /> Xác nhận lịch
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {data && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
            <span>Hiển thị {rows.length} trên tổng số {data.totalElements} yêu cầu</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page === 0 || loading} onClick={() => setPage((p) => Math.max(0, p - 1))} aria-label="Trang trước" className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="size-4" /></button>
              <span className="min-w-12 text-center text-xs font-medium">{page + 1} / {data.totalPages}</span>
              <button type="button" disabled={data.last || loading} onClick={() => setPage((p) => p + 1)} aria-label="Trang sau" className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40"><ChevronRight className="size-4" /></button>
            </div>
          </div>
        )}
      </div>

      {confirmId && <ConfirmScheduleDialog initialId={confirmId} onClose={() => setConfirmId(null)} />}
    </div>
  )
}

function Stat({ icon, tone, value, label, muted }: { icon: React.ReactNode; tone: string; value: string; label: string; muted?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" title={muted ? "Chờ backend bổ sung API" : undefined}>
      <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <div className="min-w-0">
        <div className={`text-2xl font-bold ${muted ? "text-slate-300" : "text-slate-900"}`}>{value}</div>
        <div className="text-xs font-medium text-slate-500">{label}</div>
      </div>
    </div>
  )
}