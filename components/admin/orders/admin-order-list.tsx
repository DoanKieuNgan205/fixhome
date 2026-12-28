// components/admin/orders/admin-order-list.tsx
"use client"

import {
  Ban, ChevronRight, ClipboardList, Download, Eye, MapPin, RefreshCw, UserCheck, UserX, Wrench, Zap,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { OrderFilters } from "@/components/operator/orders/order-filters"
import { StatusPill } from "@/components/operator/orders/order-ui"
import { Pagination } from "@/components/operator/shared/pagination"
import { useAsync } from "@/components/operator/shared/use-async"
import { useToast } from "@/components/operator/shared/use-toast"
import { downloadCsv, ordersToCsv } from "@/lib/operator/order-export"
import { listOrders } from "@/lib/operator/order-read"
import { EMPTY_FILTER, scheduleLabel, techLabel, type OrderFilter } from "@/lib/operator/order-types"

const BASE = "/admin/orders"
const SIZES = [10, 20, 50]

const CARDS = [
  { label: "Tất cả đơn", value: "", icon: ClipboardList, tone: "bg-blue-50 text-blue-600", ring: "ring-blue-400" },
  { label: "Đã có thợ", value: "COMPLETED", icon: UserCheck, tone: "bg-emerald-50 text-emerald-600", ring: "ring-emerald-400" },
  { label: "Không tìm được thợ", value: "EXHAUSTED", icon: UserX, tone: "bg-amber-50 text-amber-600", ring: "ring-amber-400" },
  { label: "Đã hủy", value: "CANCELLED", icon: Ban, tone: "bg-rose-50 text-rose-600", ring: "ring-rose-400" },
]

const GRADIENTS = [
  "from-blue-500 to-indigo-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-violet-500 to-fuchsia-500",
  "from-rose-500 to-pink-500",
]

const th =
  "whitespace-nowrap px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400"
const td = "px-4 py-3.5 align-middle"

function Avatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const text = parts.length === 0 ? "?" : parts.slice(-2).map((w) => w[0]).join("").toUpperCase()
  const sum = [...name].reduce((s, c) => s + c.charCodeAt(0), 0)
  return (
    <span
      className={`grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br text-[12px] font-bold text-white shadow-sm ${GRADIENTS[sum % GRADIENTS.length]}`}
    >
      {text}
    </span>
  )
}

function OrderCode({ code }: { code: string }) {
  const i = code.lastIndexOf("-")
  if (i < 0) return <span className="font-bold text-slate-900">#{code}</span>
  return (
    <span className="text-[13px] tabular-nums">
      <span className="text-slate-300">#{code.slice(0, i + 1)}</span>
      <span className="font-bold text-slate-900">{code.slice(i + 1)}</span>
    </span>
  )
}

function shortAddress(a: string) {
  const seen = new Set<string>()
  return a
    .replace(/,?\s*Việt Nam/gi, "")
    .split(",")
    .map((s) => s.trim().replace(/\s\d{5,6}$/, ""))
    .filter((s) => {
      const k = s.toLowerCase()
      if (!s || seen.has(k)) return false
      seen.add(k)
      return true
    })
    .join(", ")
}

function shortDate(iso: string | null) {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const p = (n: number) => String(n).padStart(2, "0")
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${p(d.getHours())}:${p(d.getMinutes())}`
}

const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`

export function AdminOrderList() {
  const router = useRouter()
  const { show, node } = useToast()

  const [filter, setFilter] = useState<OrderFilter>(EMPTY_FILTER)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)

  const filterKey = JSON.stringify(filter)
  const { data, error, loading, reload } = useAsync(
    (signal) => listOrders({ page, size, filter }, signal),
    [page, size, filterKey],
  )
  // Số đơn cho 4 thẻ thống kê (mỗi thẻ một lần gọi nhẹ, size = 1)
  const counts = useAsync(
    (signal) =>
      Promise.all(
        CARDS.map((c) =>
          listOrders({ page: 1, size: 1, filter: { ...EMPTY_FILTER, matchingStatus: c.value } }, signal).then((r) => r.total),
        ),
      ),
    [],
  )

  const rows = data?.items ?? []
  const total = data?.total ?? 0
  const pages = data?.totalPages ?? 1
  const start = (page - 1) * size

  const apply = (f: OrderFilter) => {
    setFilter(f)
    setPage(1)
  }

  const exportCsv = () => {
    downloadCsv(`don-hang-trang-${page}.csv`, ordersToCsv(rows))
    show(`Đã xuất ${rows.length} đơn của trang này ra file CSV`)
  }

  return (
    <div className="grid content-start gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-slate-900">Quản lý đơn hàng</h1>
          <p className="mt-1 text-[13px] text-slate-500">Theo dõi toàn bộ đơn sửa chữa trên hệ thống.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-600 shadow-sm">
          <Eye className="size-3.5" aria-hidden /> Chế độ xem
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CARDS.map((c, i) => {
          const active = filter.matchingStatus === c.value
          const Icon = c.icon
          const n = counts.data?.[i]
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => apply({ ...filter, matchingStatus: c.value })}
              className={`flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                active ? `ring-2 ${c.ring}` : ""
              }`}
            >
              <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${c.tone}`}>
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-[26px] font-bold leading-none tabular-nums text-slate-900">
                  {n ?? "…"}
                </span>
                <span className="mt-1 block text-[12.5px] text-slate-500">{c.label}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <OrderFilters key={filterKey} value={filter} onApply={apply} />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <span className="text-[12.5px] text-slate-500">
            Tìm thấy <b className="text-slate-900">{total}</b> kết quả
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Tải lại"
              title="Tải lại"
              onClick={() => {
                reload()
                counts.reload()
                show("Đã tải lại danh sách")
              }}
              className="grid size-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={rows.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="size-4" /> Xuất CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border-t border-slate-100">
          <table className="w-full min-w-[1100px] border-collapse text-[13px]">
            <thead className="bg-slate-50/70">
              <tr>
                <th className={th}>Mã đơn</th>
                <th className={th}>Khách hàng</th>
                <th className={th}>Dịch vụ</th>
                <th className={th}>Địa chỉ</th>
                <th className={th}>KTV</th>
                <th className={th}>Giờ hẹn</th>
                <th className={`${th} text-right`}>Tổng tiền</th>
                <th className={th}>Trạng thái</th>
                <th className={`${th} w-8`} aria-hidden />
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-14 text-center text-slate-500">Đang tải danh sách đơn…</td></tr>
              )}
              {error && (
                <tr>
                  <td colSpan={9} className="px-4 py-14 text-center">
                    <b className="mb-1 block text-red-600">Không tải được danh sách đơn</b>
                    <span className="mb-3 block text-slate-500">{error}</span>
                    <button type="button" onClick={reload} className="rounded-lg border border-slate-200 px-4 py-1.5 text-[13px] font-semibold hover:bg-slate-50">
                      Thử lại
                    </button>
                  </td>
                </tr>
              )}
              {!loading && !error && rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-14 text-center text-slate-500">
                    <b className="mb-1 block text-slate-800">Không có đơn nào khớp</b>
                    Thử đổi từ khóa hoặc bỏ bớt bộ lọc.
                  </td>
                </tr>
              )}
              {rows.map((o) => {
                const techName = o.techName ?? techLabel(o)
                const go = () => router.push(`${BASE}/${o.id}`)
                return (
                  <tr
                    key={o.id}
                    tabIndex={0}
                    onClick={go}
                    onKeyDown={(e) => e.key === "Enter" && go()}
                    className="group cursor-pointer border-t border-slate-100 transition hover:bg-slate-50/70 focus:bg-slate-50/70 focus:outline-none"
                  >
                    <td className={`${td} whitespace-nowrap`}>
                      <OrderCode code={o.code} />
                      <div className="mt-0.5 text-[11.5px] text-slate-400">Tạo {shortDate(o.createdAt)}</div>
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <Avatar name={o.customer} />
                        <div className="min-w-0">
                          <div className="truncate text-[13.5px] font-semibold text-slate-900">{o.customer}</div>
                          <div className="text-[11.5px] text-slate-500">{o.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className={td}>
                      <span
                        title={o.service}
                        className="inline-block max-w-[140px] truncate rounded-full bg-slate-100 px-3 py-1 text-[12px] font-medium text-slate-700"
                      >
                        {o.service}
                      </span>
                    </td>
                    <td className={td}>
                      <div className="flex max-w-[240px] items-start gap-1.5 text-slate-600" title={o.address}>
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-300" aria-hidden />
                        <span className="line-clamp-2">{shortAddress(o.address)}</span>
                      </div>
                    </td>
                    <td className={td}>
                      {techName ? (
                        <div className="flex items-center gap-2">
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600">
                            <Wrench className="size-3.5" aria-hidden />
                          </span>
                          <span className="font-medium text-slate-800">{techName}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Chưa phân công</span>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {o.scheduledAt ? (
                        <span className="font-medium text-slate-800">{scheduleLabel(o)}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                          <Zap className="size-3.5" aria-hidden /> {scheduleLabel(o)}
                        </span>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap text-right`}>
                      {typeof o.price === "number" && o.price > 0 ? (
                        <span className="font-semibold tabular-nums text-slate-900">{money(o.price)}</span>
                      ) : (
                        <span className="text-xs text-slate-400">Chưa có</span>
                      )}
                    </td>
                    <td className={td} title={o.matchingStatus ?? undefined}>
                      <StatusPill status={o.status} raw={o.statusRaw} />
                    </td>
                    <td className="w-8 pr-3 text-right">
                      <ChevronRight
                        className="ml-auto size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500"
                        aria-hidden
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[12px] text-slate-500">
          <span className="flex flex-wrap items-center gap-3">
            Hiển thị {rows.length ? start + 1 : 0} - {start + rows.length} trên tổng số {total} đơn
            <label className="flex items-center gap-1.5">
              Số dòng / trang:
              <select
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value))
                  setPage(1)
                }}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5"
              >
                {SIZES.map((n) => <option key={n} value={n}>{n} dòng</option>)}
              </select>
            </label>
          </span>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </div>
      </div>
      {node}
    </div>
  )
}