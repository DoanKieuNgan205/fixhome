// app/(admin)/admin/page.tsx  -  Tổng quan hệ thống (chỉ hiển thị dữ liệu backend đang có)
import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { ArrowRight, Banknote, ClipboardList, Map, Trophy, Users, Wallet, Wrench } from "lucide-react"
import { initials } from "@/lib/admin/customer-utils"
import { buildPeriod, getCommissionSummary, getTopTechnicians } from "@/lib/api/revenue-read"
import { Notice, Progress, RankBadge, dmy, vnd } from "@/components/admin/revenue/revenue-ui"
import { AttentionPanel } from "@/components/admin/dashboard/attention-panel"
import { AutoRefresh } from "@/components/admin/dashboard/auto-refresh"
import { getAttention } from "@/lib/admin/attention-read"

const SHORTCUTS = [
  { title: "Quản lý đơn hàng", desc: "Theo dõi và xử lý đơn", href: "/admin/orders", icon: ClipboardList, tone: "bg-orange-50 text-orange-600" },
  { title: "Rút ví KTV", desc: "Duyệt yêu cầu rút tiền", href: "/admin/withdrawals", icon: Wallet, tone: "bg-emerald-50 text-emerald-600" },
  { title: "Công nợ KTV", desc: "Đối soát tiền mặt đã thu", href: "/admin/debts", icon: Banknote, tone: "bg-amber-50 text-amber-600" },
  { title: "Kỹ thuật viên", desc: "Hồ sơ và trạng thái thợ", href: "/admin/technicians", icon: Wrench, tone: "bg-blue-50 text-blue-600" },
  { title: "Khách hàng", desc: "Danh sách và tài khoản", href: "/admin/customers", icon: Users, tone: "bg-purple-50 text-purple-600" },
  { title: "Khu vực hoạt động", desc: "Bật/tắt nhận đơn theo phường", href: "/admin/areas", icon: Map, tone: "bg-rose-50 text-rose-600" },
]

function Donut({ percent }: { percent: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(100, percent))
  return (
    <div className="relative size-32 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={`Đã thu ${v.toFixed(0)}%`}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="10" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="#34d399" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-white">{v.toFixed(0)}%</span>
        <span className="text-[10px] text-slate-300">đã thu</span>
      </div>
    </div>
  )
}

async function Bottom() {
  await connection()
  const items = await getAttention()
  const badge: Record<string, number> = {}
  for (const i of items) if (i.count) badge[i.href] = (badge[i.href] ?? 0) + i.count
  return (
    <>
      <AttentionPanel items={items} />
      <Shortcuts badge={badge} />
    </>
  )
}

async function Overview() {
  await connection()
  const p = buildPeriod()
  const [cs, ts] = await Promise.allSettled([getCommissionSummary(p.qs), getTopTechnicians(p.qs)])
  const c = cs.status === "fulfilled" ? cs.value : null
  const items = ts.status === "fulfilled" ? ts.value.items : null
  const max = items ? Math.max(1, ...items.map((t) => t.gross_revenue)) : 1
  const issued = c ? c.collected_amount + c.outstanding_amount : 0
  const rate = issued > 0 ? (c!.collected_amount / issued) * 100 : 0

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Hoa hồng tháng này */}
        <section className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0f2744] to-[#1e3a5f] p-6 text-white shadow-sm">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Hoa hồng thu được</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-slate-200">{c ? `${dmy(c.from)} – ${dmy(c.to)}` : "Tháng này"}</span>
            </div>
            <div className="mt-6 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="truncate text-4xl font-bold">{c ? vnd(c.collected_amount) : "—"}</div>
                <div className="mt-2 text-sm text-slate-300">
                  {c ? (issued > 0 ? `trên tổng ${vnd(issued)} phát sinh trong kỳ` : "Chưa có hoa hồng phát sinh trong kỳ") : "Chưa tải được dữ liệu"}
                </div>
              </div>
              {c && <Donut percent={rate} />}
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-slate-400">Còn phải thu</div>
              <div className="mt-1 text-lg font-semibold text-orange-300">{c ? vnd(c.outstanding_amount) : "—"}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide text-slate-400">Chưa rõ ngày</div>
              <div className="mt-1 text-lg font-semibold text-slate-100">{c ? vnd(c.undated_outstanding_amount) : "—"}</div>
            </div>
          </div>
        </section>

        {/* Top thợ */}
        <section className="rounded-2xl border border-line bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2.5 text-sm font-bold text-ink">
              <span className="flex size-8 items-center justify-center rounded-lg bg-orange-50 text-cta"><Trophy className="size-4" /></span>
              Top thợ giá trị đơn cao nhất
            </h3>
            <Link href="/admin/revenue" className="inline-flex items-center gap-1 text-xs font-semibold text-cta hover:underline">
              Doanh thu & đối soát <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-5">
            {items === null && <Notice tone="error">Chưa tải được dữ liệu, vui lòng tải lại trang.</Notice>}
            {items && items.length === 0 && <Notice>Chưa có đơn hoàn thành trong tháng này.</Notice>}
            {items && items.length > 0 && (
              <ul className="space-y-4">
                {items.map((t, i) => (
                  <li key={t.technician_id} className="flex items-center gap-3.5">
                    <RankBadge rank={i + 1} />
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">{initials(t.full_name)}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-semibold text-ink">{t.full_name}</span>
                        <span className="shrink-0 text-sm font-bold text-ink">{vnd(t.gross_revenue)}</span>
                      </div>
                      <div className="mt-1.5"><Progress value={(t.gross_revenue / max) * 100} /></div>
                      <div className="mt-1 text-[11px] text-muted">{t.completed_orders} đơn hoàn thành · KTV #{t.technician_id}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </>
  )
}

function Shortcuts({ badge = {} }: { badge?: Record<string, number> }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-bold text-ink">Lối tắt quản trị</h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SHORTCUTS.map((s) => {
          const n = badge[s.href] ?? 0
          return (
            <Link key={s.href} href={s.href} className="group relative flex items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:border-cta/40 hover:shadow-md">
              {n > 0 && (
                <span
                  aria-label={`${n} việc cần xử lý`}
                  className="absolute -right-2 -top-2 grid min-w-6 place-items-center rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-bold text-white shadow ring-2 ring-white"
                >
                  {n > 99 ? "99+" : n}
                </span>
              )}
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${s.tone}`}><s.icon className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{s.title}</span>
                <span className="block truncate text-xs text-muted">{s.desc}</span>
              </span>
              <ArrowRight className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-cta" />
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      <AutoRefresh />

      <Suspense
        fallback={
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="h-72 animate-pulse rounded-2xl bg-field" />
            <div className="h-72 animate-pulse rounded-2xl bg-field" />
          </div>
        }
      >
        <Overview />
      </Suspense>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-field" />}>
        <Bottom />
      </Suspense>
    </div>
  )
}