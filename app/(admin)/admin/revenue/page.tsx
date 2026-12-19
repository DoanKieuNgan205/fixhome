// app/(admin)/admin/revenue/page.tsx  -  Doanh thu & đối soát
import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { CalendarClock, Clock, HandCoins } from "lucide-react"
import { buildPeriod, getCommissionSummary, getTopTechnicians } from "@/lib/api/revenue-read"
import { Notice, PeriodFilter, Progress, RankBadge, StatCard, StatSkeleton, dmy, vnd } from "@/components/admin/revenue/revenue-ui"

type SP = { month?: string; from?: string; to?: string }

async function RevenueData({ searchParams }: { searchParams: Promise<SP> }) {
  await connection()
  const sp = await searchParams
  const p = buildPeriod(sp)

  const [commission, top] = await Promise.allSettled([getCommissionSummary(p.qs), getTopTechnicians(p.qs)])
  const c = commission.status === "fulfilled" ? commission.value : null
  const t = top.status === "fulfilled" ? top.value : null
  const total = t ? t.items.reduce((s, x) => s + x.gross_revenue, 0) : 0
  const max = t ? Math.max(1, ...t.items.map((x) => x.gross_revenue)) : 1
  const issued = c ? c.collected_amount + c.outstanding_amount : 0
  const rate = issued > 0 ? (c!.collected_amount / issued) * 100 : 0

  return (
    <div className="space-y-5">
      <PeriodFilter month={p.month} from={p.from} to={p.to} />

      {(!c || !t) && <Notice tone="error">Một phần dữ liệu chưa tải được (máy chủ có thể đang khởi động). Hãy bấm “Xem” để thử lại.</Notice>}

      <p className="text-xs text-muted">
        Kỳ báo cáo: <b className="text-ink">{c ? `${dmy(c.from)} – ${dmy(c.to)}` : "—"}</b>
        {c?.timezone ? ` · Múi giờ ${c.timezone}` : ""}
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={<HandCoins className="size-6" />} iconBg="bg-emerald-50 text-emerald-600"
          label="Hoa hồng đã thu" tone="text-emerald-600" value={c ? vnd(c.collected_amount) : "—"} hint="Đã thu trong kỳ"
        />
        <StatCard
          icon={<Clock className="size-6" />} iconBg="bg-orange-50 text-orange-600"
          label="Còn phải thu" tone="text-orange-600" value={c ? vnd(c.outstanding_amount) : "—"} hint="Các khoản phát sinh trong kỳ"
        />
        <StatCard
          icon={<CalendarClock className="size-6" />} iconBg="bg-slate-100 text-slate-600"
          label="Còn phải thu chưa rõ ngày" value={c ? vnd(c.undated_outstanding_amount) : "—"} hint="Khoản chưa gắn được vào ngày phát sinh"
        />
      </div>

      {c && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">Tiến độ thu hoa hồng</h2>
            <span className="text-xs text-muted">{issued > 0 ? `Đã thu ${rate.toFixed(1)}% / ${vnd(issued)} phát sinh` : "Chưa có hoa hồng phát sinh trong kỳ"}</span>
          </div>
          <div className="mt-3"><Progress value={rate} color="bg-emerald-500" /></div>
        </section>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-ink">Biểu đồ giá trị đơn của top KTV</h2>
          {!t && <div className="mt-4"><Notice tone="error">Chưa tải được dữ liệu.</Notice></div>}
          {t && t.items.length === 0 && <div className="mt-4"><Notice>Chưa có đơn hoàn thành trong kỳ này.</Notice></div>}
          {t && t.items.length > 0 && (
            <div className="mt-5 flex h-52 items-end justify-around gap-3 border-b border-line px-2">
              {t.items.map((x) => (
                <div key={x.technician_id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[10px] font-semibold text-body">{(x.gross_revenue / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}tr</span>
                  <div className="w-full max-w-12 rounded-t-lg bg-[#1e3a5f]" style={{ height: `${Math.max(4, (x.gross_revenue / max) * 78)}%` }} />
                </div>
              ))}
            </div>
          )}
          {t && t.items.length > 0 && (
            <div className="mt-2 flex justify-around gap-3 px-2">
              {t.items.map((x) => <span key={x.technician_id} className="min-w-0 flex-1 truncate text-center text-[10px] text-muted">{x.full_name}</span>)}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-ink">Top kỹ thuật viên theo giá trị đơn hoàn thành</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-field/60 text-[11px] uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Hạng</th>
                  <th className="px-3 py-3 font-semibold">Kỹ thuật viên</th>
                  <th className="px-3 py-3 text-right font-semibold">Đơn</th>
                  <th className="px-3 py-3 text-right font-semibold">Tổng giá trị đơn</th>
                  <th className="px-5 py-3 font-semibold">Tỷ trọng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {!t && <tr><td colSpan={5} className="py-10 text-center text-muted">Chưa tải được dữ liệu.</td></tr>}
                {t && t.items.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-muted">Chưa có đơn hoàn thành trong kỳ này.</td></tr>}
                {t?.items.map((x, i) => {
                  const share = total > 0 ? (x.gross_revenue / total) * 100 : 0
                  return (
                    <tr key={x.technician_id}>
                      <td className="px-5 py-3"><RankBadge rank={i + 1} /></td>
                      <td className="px-3 py-3">
                        <div className="text-[13px] font-semibold text-ink">{x.full_name}</div>
                        <div className="text-[11px] text-muted">Mã KTV #{x.technician_id}</div>
                      </td>
                      <td className="px-3 py-3 text-right text-xs">{x.completed_orders}</td>
                      <td className="px-3 py-3 text-right text-xs font-semibold text-ink">{vnd(x.gross_revenue)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20"><Progress value={share} /></div>
                          <span className="w-12 text-xs text-body">{share.toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line px-5 py-3 text-xs text-muted">
            Tổng giá trị đơn là tổng tiền đơn đã hoàn thành, không phải hoa hồng. <Link href="/admin/technicians" className="font-semibold text-cta hover:underline">Xem danh sách KTV</Link>
          </div>
        </section>
      </div>
    </div>
  )
}

export default function RevenuePage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-ink">Doanh thu &amp; đối soát</h1>
      <Suspense fallback={<div className="grid gap-4 md:grid-cols-3"><StatSkeleton /><StatSkeleton /><StatSkeleton /></div>}>
        <RevenueData searchParams={searchParams} />
      </Suspense>
    </div>
  )
}