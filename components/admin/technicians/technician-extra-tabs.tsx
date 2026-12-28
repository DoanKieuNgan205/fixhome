"use client"

import { Star } from "lucide-react"
import { useParams } from "next/navigation"
import { useState } from "react"
import { useAsync } from "@/components/operator/shared/use-async"
import type { TechAudit, TechDebt, TechPerformance } from "@/lib/api/technician-extra-read"
import { dmyHm } from "./technician-tabs"

const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)}đ`

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, { signal, cache: "no-store" })
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e
    throw new Error("Không kết nối được máy chủ.")
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error((body as { message?: string } | null)?.message || `Không tải được dữ liệu (${res.status}).`)
  return body as T
}

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        {right}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function State({ loading, error, reload }: { loading: boolean; error: string | null; reload: () => void }) {
  if (error)
    return (
      <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-xs text-red-600">
        {error}{" "}
        <button type="button" onClick={reload} className="font-semibold underline">Thử lại</button>
      </div>
    )
  if (loading) return <p className="py-6 text-center text-xs text-muted">Đang tải dữ liệu…</p>
  return null
}

function Stat({ label, value, tone = "text-ink" }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="rounded-lg bg-field/60 px-4 py-3">
      <div className="text-[10px] font-semibold tracking-wider text-muted">{label}</div>
      <div className={`mt-1 text-lg font-bold tabular-nums ${tone}`}>{value}</div>
    </div>
  )
}

function Pager({ page, total, size, onChange }: { page: number; total: number; size: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size))
  if (pages <= 1) return null
  return (
    <div className="mt-4 flex items-center justify-between text-xs text-muted">
      <span>Trang {page} / {pages} ({total} dòng)</span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="h-8 rounded-md border border-line bg-white px-3 font-semibold text-body disabled:opacity-40"
        >
          Trước
        </button>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
          className="h-8 rounded-md border border-line bg-white px-3 font-semibold text-body disabled:opacity-40"
        >
          Sau
        </button>
      </div>
    </div>
  )
}

// ---------- Tab 2: Hiệu suất ----------
export function PerformanceTab() {
  const { id } = useParams<{ id: string }>()
  const [range, setRange] = useState({ from: "", to: "" })
  const [draft, setDraft] = useState({ from: "", to: "" })

  const { data, error, loading, reload } = useAsync(
    (signal) => {
      const qs = new URLSearchParams()
      if (range.from) qs.set("from", range.from)
      if (range.to) qs.set("to", range.to)
      const q = qs.toString()
      return fetchJson<TechPerformance>(`/api/admin/technicians/${id}/performance${q ? `?${q}` : ""}`, signal)
    },
    [id, range.from, range.to],
  )

  const maxStar = Math.max(1, ...(data?.ratings.map((r) => r.count) ?? [1]))

  return (
    <Section
      title="Hiệu suất vận hành"
      right={
        <form
          className="flex flex-wrap items-center gap-2 text-xs"
          onSubmit={(e) => {
            e.preventDefault()
            setRange(draft)
          }}
        >
          <input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="h-8 rounded-md border border-line px-2" />
          <span className="text-muted">đến</span>
          <input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="h-8 rounded-md border border-line px-2" />
          <button type="submit" className="h-8 rounded-md bg-cta px-3 font-semibold text-white">Áp dụng</button>
        </form>
      }
    >
      <State loading={loading && !data} error={error} reload={reload} />
      {data && (
        <div className="space-y-5">
          {data.from && data.to && (
            <p className="text-[11px] text-muted">Kỳ thống kê: {data.from} đến {data.to}{data.timezone ? ` (${data.timezone})` : ""}</p>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="TỔNG ĐƠN" value={data.totalOrders} />
            <Stat label="ĐƠN HOÀN THÀNH" value={data.completedOrders} tone="text-emerald-600" />
            <Stat label="ĐƠN HỦY" value={data.cancelledOrders} tone={data.cancelledOrders > 0 ? "text-red-500" : "text-ink"} />
            <Stat
              label="TỶ LỆ HOÀN THÀNH"
              value={data.totalOrders > 0 ? `${(data.completionRate * 100).toFixed(1)}%` : "Chưa có"}
              tone={data.totalOrders > 0 && data.completionRate < 0.9 ? "text-red-500" : "text-ink"}
            />
            <Stat label="DOANH THU GỘP" value={money(data.grossRevenue)} />
            <Stat
              label="ĐÁNH GIÁ TRUNG BÌNH"
              value={
                data.reviewCount > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-4 fill-amber-400 text-amber-400" /> {data.averageRating.toFixed(2)}
                    <span className="text-xs font-medium text-muted">({data.reviewCount})</span>
                  </span>
                ) : (
                  "Chưa có"
                )
              }
            />
          </div>

          <div>
            <h3 className="text-xs font-bold text-ink">Phân bố đánh giá</h3>
            <div className="mt-3 space-y-2">
              {data.ratings.map((r) => (
                <div key={r.star} className="flex items-center gap-3 text-xs">
                  <span className="flex w-10 items-center gap-1 text-body">
                    {r.star} <Star className="size-3 fill-amber-400 text-amber-400" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-field">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${(r.count / maxStar) * 100}%` }} />
                  </div>
                  <span className="w-8 text-right tabular-nums text-muted">{r.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Section>
  )
}

// ---------- Tab 5: Công nợ ----------
export function DebtTab() {
  const { id } = useParams<{ id: string }>()
  const [page, setPage] = useState(1)
  const SIZE = 20
  const { data, error, loading, reload } = useAsync(
    (signal) => fetchJson<TechDebt>(`/api/admin/technicians/${id}/debt?page=${page}&page_size=${SIZE}`, signal),
    [id, page],
  )

  return (
    <Section title="Công nợ tiền mặt">
      <State loading={loading && !data} error={error} reload={reload} />
      {data && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat label="CÒN PHẢI THU" value={money(data.outstandingAmount)} tone={data.outstandingAmount > 0 ? "text-amber-600" : "text-ink"} />
            <Stat label="SỐ ĐƠN CÒN NỢ" value={data.outstandingOrders} />
          </div>

          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-field/60 text-[10px] font-semibold uppercase text-muted">
                <tr>
                  <th className="px-3 py-2.5">Đơn</th>
                  <th className="px-3 py-2.5 text-right">Phí phải thu</th>
                  <th className="px-3 py-2.5 text-right">Đã thu</th>
                  <th className="px-3 py-2.5 text-right">Còn nợ</th>
                  <th className="px-3 py-2.5">Ngày ghi nhận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.length === 0 && (
                  <tr><td colSpan={5} className="h-20 text-center text-muted">Không có khoản công nợ nào</td></tr>
                )}
                {data.items.map((r) => (
                  <tr key={`${r.orderId}-${r.assessedAt}`}>
                    <td className="px-3 py-2.5">
                      <a href={`/admin/orders/${r.orderId}`} className="font-semibold text-cta hover:underline">#{r.orderId}</a>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{money(r.feeAmount)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{money(r.collectedAmount)}</td>
                    <td className={`px-3 py-2.5 text-right font-semibold tabular-nums ${r.outstandingAmount > 0 ? "text-amber-600" : "text-body"}`}>
                      {money(r.outstandingAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-muted">{r.assessedAt ? dmyHm(r.assessedAt) : "Chưa có"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} total={data.total} size={SIZE} onChange={setPage} />
        </div>
      )}
    </Section>
  )
}

// ---------- Nhật ký đổi trạng thái (dùng trong tab 6) ----------
const statusLabel = (s: string) =>
  s === "active" ? "Hoạt động" : s === "suspended" ? "Đã khóa" : s || "Chưa có"

export function AuditLog() {
  const { id } = useParams<{ id: string }>()
  const [page, setPage] = useState(1)
  const SIZE = 20
  const { data, error, loading, reload } = useAsync(
    (signal) => fetchJson<TechAudit>(`/api/admin/technicians/${id}/audit?page=${page}&page_size=${SIZE}`, signal),
    [id, page],
  )

  return (
    <div>
      <State loading={loading && !data} error={error} reload={reload} />
      {data && (
        <>
          {data.items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-field/40 p-4 text-xs text-muted">
              Chưa có thay đổi trạng thái nào được ghi nhận.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.items.map((a) => (
                <li key={a.id} className="rounded-lg border border-line p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {statusLabel(a.previousStatus)} → {statusLabel(a.status)}
                    </span>
                    <span className="text-muted">{a.createdAt ? dmyHm(a.createdAt) : "Chưa có"}</span>
                  </div>
                  <div className="mt-1 text-body">Lý do: {a.reason || "Không ghi lý do"}</div>
                  <div className="mt-0.5 text-[11px] text-muted">Thực hiện bởi tài khoản #{a.actorAccountId}</div>
                </li>
              ))}
            </ul>
          )}
          <Pager page={page} total={data.total} size={SIZE} onChange={setPage} />
        </>
      )}
    </div>
  )
}