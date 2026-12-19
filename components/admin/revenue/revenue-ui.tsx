// components/admin/revenue/revenue-ui.tsx
// Thành phần dùng chung cho trang Tổng quan và Doanh thu & đối soát (không dùng hook, chạy được ở server).
import type { ReactNode } from "react"

export const vnd = (n: number) => `${n.toLocaleString("vi-VN")} đ`
export const dmy = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "—")

export function StatCard({
  icon, label, value, hint, tone = "text-ink", iconBg = "bg-slate-100 text-slate-600", children,
}: { icon: ReactNode; label: string; value: string; hint?: ReactNode; tone?: string; iconBg?: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
          <div className={`mt-1 truncate text-[26px] font-bold leading-tight ${tone}`}>{value}</div>
          {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
        </div>
      </div>
      {children}
    </div>
  )
}

export function StatSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex gap-4">
        <div className="size-12 animate-pulse rounded-xl bg-field" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-28 animate-pulse rounded bg-field" />
          <div className="h-7 w-40 animate-pulse rounded bg-field" />
        </div>
      </div>
    </div>
  )
}

/** Thanh tiến độ đơn giản */
export function Progress({ value, color = "bg-cta" }: { value: number; color?: string }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div className="h-2 overflow-hidden rounded-full bg-field">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
    </div>
  )
}

const RANK_TONE = ["bg-amber-100 text-amber-700", "bg-slate-200 text-slate-600", "bg-orange-100 text-orange-700"]
export function RankBadge({ rank }: { rank: number }) {
  return (
    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${RANK_TONE[rank - 1] ?? "bg-field text-muted"}`}>
      {rank}
    </span>
  )
}

export function Notice({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "error" }) {
  return (
    <p className={`rounded-xl border border-dashed px-4 py-8 text-center text-sm ${tone === "error" ? "border-red-200 bg-red-50 text-red-600" : "border-line bg-field/40 text-muted"}`}>
      {children}
    </p>
  )
}

/** Bộ chọn kỳ: form GET, bấm "Xem" để tải lại trang với kỳ mới. Khoảng ngày được ưu tiên hơn tháng. */
export function PeriodFilter({ month, from, to }: { month: string; from: string; to: string }) {
  const inp = "h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"
  const lbl = "text-[11px] font-semibold uppercase tracking-wide text-muted"
  return (
    <form method="get" className="flex flex-wrap items-end gap-x-6 gap-y-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
      <label className="space-y-1">
        <span className={lbl}>Theo tháng</span>
        <input type="month" name="month" defaultValue={month} className={`${inp} block`} />
      </label>
      <div className="flex items-end gap-3 border-l border-line pl-6">
        <label className="space-y-1">
          <span className={lbl}>Từ ngày</span>
          <input type="date" name="from" defaultValue={from} className={`${inp} block`} />
        </label>
        <label className="space-y-1">
          <span className={lbl}>Đến ngày</span>
          <input type="date" name="to" defaultValue={to} className={`${inp} block`} />
        </label>
      </div>
      <div className="ml-auto flex gap-2">
        <a href="?" className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-semibold text-body hover:bg-field">Tháng này</a>
        <button type="submit" className="h-10 rounded-lg bg-cta px-6 text-sm font-semibold text-white hover:brightness-95">Xem</button>
      </div>
      <p className="basis-full text-[11px] text-muted">Nếu chọn cả tháng và khoảng ngày, hệ thống dùng khoảng ngày.</p>
    </form>
  )
}