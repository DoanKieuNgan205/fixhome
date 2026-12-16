"use client"

import Link from "next/link"
import { useState } from "react"
import { ChevronLeft, ChevronRight, MessageSquareQuote, RefreshCw, Search, Smile, Star, TriangleAlert } from "lucide-react"
import { listReviews, type ReviewFilter } from "@/lib/operator/review-read"
import { useAsync } from "@/components/operator/shared/use-async"
import { PersonChip, RatingBadge, StatCard, Stars, StatusChip, fmtTime, reviewError } from "./review-ui"

const PAGE_SIZE = 20
const input =
  "h-10 w-full rounded-lg border border-line bg-field/50 px-3 text-sm text-ink outline-none placeholder:text-muted focus:border-cta focus:bg-white focus:ring-2 focus:ring-cta/15"

type Draft = { orderId: string; technicianId: string; customerId: string }
const toNum = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : undefined)

export function ReviewList() {
  const [draft, setDraft] = useState<Draft>({ orderId: "", technicianId: "", customerId: "" })
  const [applied, setApplied] = useState<ReviewFilter>({})
  const [page, setPage] = useState(1)
  const [stars, setStars] = useState<number | null>(null) // lọc sao: chỉ áp dụng trên trang đang xem

  const key = JSON.stringify([applied, page])
  const { data, error, reload } = useAsync((s) => listReviews({ ...applied, page, pageSize: PAGE_SIZE }, s), [key])

  function apply(e: React.FormEvent) {
    e.preventDefault()
    setPage(1)
    setApplied({ orderId: toNum(draft.orderId), technicianId: toNum(draft.technicianId), customerId: toNum(draft.customerId) })
  }

  function clear() {
    setDraft({ orderId: "", technicianId: "", customerId: "" })
    setApplied({})
    setPage(1)
    setStars(null)
  }

  const all = data?.items ?? []
  const items = all.filter((r) => stars === null || r.rating === stars)
  const totalPages = Math.max(1, data?.totalPages ?? 1)
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0
  const good = all.filter((r) => r.rating >= 4).length
  const bad = all.filter((r) => r.rating <= 2).length
  const count = (n: number) => all.filter((r) => r.rating === n).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Đánh giá của khách hàng</h1>
          <p className="mt-1 text-sm text-muted">Tra cứu đánh giá khách để lại sau khi hoàn tất đơn, mới nhất trước.</p>
        </div>
        <button type="button" onClick={reload} aria-label="Tải lại" className="flex size-10 items-center justify-center rounded-lg border border-line bg-white text-body shadow-sm hover:bg-field">
          <RefreshCw className="size-4" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<MessageSquareQuote className="size-5" />} tone="bg-blue-50 text-blue-600" label="Tổng đánh giá" value={String(data?.totalElements ?? "—")} hint="Theo bộ lọc hiện tại" />
        <StatCard icon={<Star className="size-5" />} tone="bg-amber-50 text-amber-600" label="Điểm trung bình" value={all.length ? avg.toFixed(1) : "—"} hint="Tính trên trang đang xem" />
        <StatCard icon={<Smile className="size-5" />} tone="bg-emerald-50 text-emerald-600" label="Hài lòng (4-5 sao)" value={all.length ? `${Math.round((good / all.length) * 100)}%` : "—"} hint={`${good}/${all.length} đánh giá trên trang`} />
        <StatCard icon={<TriangleAlert className="size-5" />} tone="bg-red-50 text-red-500" label="Cần chú ý (1-2 sao)" value={all.length ? String(bad) : "—"} hint="Trên trang đang xem" />
      </div>

      <section className="rounded-xl border border-line bg-white shadow-sm">
        <form onSubmit={apply} className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
          <input inputMode="numeric" value={draft.orderId} onChange={(e) => setDraft({ ...draft, orderId: e.target.value })} placeholder="ID đơn hàng" aria-label="ID đơn hàng" className={input} />
          <input inputMode="numeric" value={draft.technicianId} onChange={(e) => setDraft({ ...draft, technicianId: e.target.value })} placeholder="ID kỹ thuật viên" aria-label="ID kỹ thuật viên" className={input} />
          <input inputMode="numeric" value={draft.customerId} onChange={(e) => setDraft({ ...draft, customerId: e.target.value })} placeholder="ID khách hàng" aria-label="ID khách hàng" className={input} />
          <div className="flex gap-2">
            <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-lg bg-cta px-4 text-sm font-semibold text-white hover:brightness-95">
              <Search className="size-4" /> Lọc
            </button>
            <button type="button" onClick={clear} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold text-body hover:bg-field">Xóa lọc</button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-4 py-3 text-xs">
          <span className="mr-1 text-muted">Số sao (trên trang này):</span>
          {[null, 5, 4, 3, 2, 1].map((n) => {
            const on = stars === n
            return (
              <button
                key={String(n)}
                type="button"
                onClick={() => setStars(n)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold ${on ? "bg-ink text-white" : "border border-line text-body hover:bg-field"}`}
              >
                {n === null ? "Tất cả" : <>{n} <Star className={`size-3 ${on ? "fill-white" : "fill-amber-400 text-amber-400"}`} /></>}
                <span className={`rounded-full px-1.5 text-[10px] ${on ? "bg-white/20" : "bg-field text-muted"}`}>{n === null ? all.length : count(n)}</span>
              </button>
            )
          })}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="border-y border-line bg-field/60 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3">Đánh giá</th>
                <th className="px-4 py-3">Nội dung</th>
                <th className="px-4 py-3">Đơn hàng</th>
                <th className="px-4 py-3">Người liên quan</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!data && !error && <tr><td colSpan={6} className="h-32 text-center text-sm text-muted">Đang tải…</td></tr>}
              {error && !data && (
                <tr>
                  <td colSpan={6} className="h-32 text-center text-sm text-red-600">
                    {reviewError(error)}{" "}
                    <button type="button" onClick={reload} className="font-semibold underline">Thử lại</button>
                  </td>
                </tr>
              )}
              {data && items.length === 0 && <tr><td colSpan={6} className="h-32 text-center text-sm text-muted">Không có đánh giá nào</td></tr>}
              {items.map((r) => (
                <tr key={r.id} className="group align-middle transition-colors hover:bg-orange-50/30">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <RatingBadge value={r.rating} />
                      <div>
                        <Stars value={r.rating} />
                        <div className="mt-1 text-[11px] text-muted">#{r.id} · {fmtTime(r.createdAt)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[300px] px-4 py-4">
                    {r.comment
                      ? <p className="line-clamp-2 text-[13px] leading-relaxed text-ink">&ldquo;{r.comment}&rdquo;</p>
                      : <span className="text-xs italic text-muted">Khách không để lại nhận xét</span>}
                  </td>
                  <td className="px-4 py-4">
                    <Link href={`/operator/orders/${r.orderId}`} className="inline-flex rounded-md bg-orange-50 px-2 py-1 text-xs font-bold text-cta hover:bg-orange-100">
                      Đơn #{r.orderId}
                    </Link>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-1.5">
                      <PersonChip kind="customer" id={r.customerId} />
                      <PersonChip kind="technician" id={r.technicianId} />
                    </div>
                  </td>
                  <td className="px-4 py-4"><StatusChip raw={r.statusRaw} /></td>
                  <td className="px-4 py-4 text-right">
                    <Link href={`/operator/reviews/${r.id}`} className="inline-flex h-8 items-center rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink group-hover:border-cta group-hover:text-cta">
                      Xem chi tiết
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs text-muted">
          <span>Tổng <b className="text-ink">{data?.totalElements ?? 0}</b> đánh giá</span>
          <div className="flex items-center gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Trang trước" className="flex size-8 items-center justify-center rounded-md border border-line bg-white disabled:opacity-40">
              <ChevronLeft className="size-4" />
            </button>
            <span className="px-2 font-semibold text-ink">{page} / {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} aria-label="Trang sau" className="flex size-8 items-center justify-center rounded-md border border-line bg-white disabled:opacity-40">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}