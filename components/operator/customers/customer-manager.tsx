"use client"

// components/operator/customers/customer-manager.tsx
// Trang "Hồ sơ khách hàng": thẻ thống kê, bộ lọc, tab, bảng, phân trang và ngăn chi tiết.
import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Download, MapPin, Search, ShieldBan, ShieldCheck, Star, Users } from "lucide-react"
import { Avatar } from "../support/support-ui"
import { AccountBadge, ComplaintCount, VipBadge } from "./customer-ui"
import { CustomerDrawer } from "./customer-drawer"
import type { Customer, CustomerList, CustTab } from "@/lib/operator/customer-types"
import { maskPhone } from "@/lib/operator/support-types"

export type ListQuery = { tab: CustTab; q: string; city: string; tier: string; status: string; page: number; pageSize: number }
const field = "h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"
const nf = (n: number) => n.toLocaleString("vi-VN")

function pageList(cur: number, total: number): (number | "…")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1)
  const out: (number | "…")[] = [1]
  const s = Math.max(2, cur - 1), e = Math.min(total - 1, cur + 1)
  if (s > 2) out.push("…")
  for (let i = s; i <= e; i++) out.push(i)
  if (e < total - 1) out.push("…")
  out.push(total)
  return out
}

export function CustomerManager({ data, query, detail }: { data: CustomerList; query: ListQuery; detail: Customer | null }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, start] = useTransition()
  const [q, setQ] = useState(query.q)
  const first = useRef(true)
  useEffect(() => setQ(query.q), [query.q])

  function url(next: Partial<Record<keyof ListQuery | "view", string | number>>, base = query) {
    const m: Record<string, string | number> = { ...base, ...next }
    const sp = new URLSearchParams()
    if (m.tab !== "all") sp.set("tab", String(m.tab))
    for (const k of ["q", "city", "tier", "status", "view"] as const) if (m[k]) sp.set(k, String(m[k]))
    if (Number(m.page) > 1) sp.set("page", String(m.page))
    const qs = sp.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }
  const go = (next: Partial<Record<keyof ListQuery | "view", string | number>>) => start(() => router.replace(url(next)))
  const view = detail?.code ?? ""

  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (q.trim() === query.q) return
    const t = setTimeout(() => go({ q: q.trim(), page: 1, view: "" }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const s = data.stats
  const cards = [
    { label: "Tổng khách hàng", n: s.total, icon: Users, cls: "border-blue-100 bg-blue-50 text-blue-600" },
    { label: "Đang hoạt động", n: s.active, icon: ShieldCheck, cls: "border-emerald-100 bg-emerald-50 text-emerald-600" },
    { label: "Tạm khóa", n: s.suspended, icon: ShieldBan, cls: "border-amber-100 bg-amber-50 text-amber-600" },
    { label: "Đã khóa", n: s.banned, icon: ShieldBan, cls: "border-red-100 bg-red-50 text-red-600" },
  ]
  const TABS: { key: CustTab; label: string; n: number }[] = [
    { key: "all", label: "Tất cả", n: s.total }, { key: "active", label: "Đang hoạt động", n: s.active },
    { key: "locked", label: "Tạm khóa / Đã khóa", n: s.locked }, { key: "vip", label: "Khách VIP", n: s.vip },
  ]
  const exportHref = `/api/operator/customers/export?${new URLSearchParams(Object.entries({ tab: query.tab, q: query.q, city: query.city, tier: query.tier, status: query.status }).filter(([, v]) => v)).toString()}`
  const from = data.total === 0 ? 0 : (query.page - 1) * query.pageSize + 1
  const to = Math.min(query.page * query.pageSize, data.total)

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-ink">Hồ sơ khách hàng</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-xl border p-4 ${c.cls}`}>
            <c.icon className="size-5" />
            <p className="mt-3 text-2xl font-bold text-ink">{nf(c.n)}</p>
            <p className="text-xs text-muted">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-3 size-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, SĐT, email, mã khách…" className={`${field} w-full pl-9`} />
        </div>
        <select value={query.city} onChange={(e) => go({ city: e.target.value, page: 1, view: "" })} className={field} aria-label="Khu vực">
          <option value="">Tất cả khu vực</option>{data.cities.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={query.tier} onChange={(e) => go({ tier: e.target.value, page: 1, view: "" })} className={field} aria-label="Hạng">
          <option value="">VIP / Thường</option><option value="vip">VIP</option><option value="regular">Thường</option>
        </select>
        <select value={query.status} onChange={(e) => go({ status: e.target.value, page: 1, view: "" })} className={field} aria-label="Trạng thái tài khoản">
          <option value="">Trạng thái tài khoản</option><option value="active">Hoạt động</option><option value="suspended">Tạm khóa</option><option value="banned">Đã khóa</option>
        </select>
        <a href={exportHref} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"><Download className="size-4" />Xuất Excel</a>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => go({ tab: t.key, page: 1, view: "" })}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold ${query.tab === t.key ? "border-slate-900 bg-slate-900 text-white" : "border-line bg-white text-muted hover:text-ink"}`}>
            {t.label}<span className={`rounded-full px-1.5 text-xs ${query.tab === t.key ? "bg-white/20" : "bg-slate-100"}`}>{nf(t.n)}</span>
          </button>
        ))}
      </div>

      <section className={`overflow-hidden rounded-xl border border-line bg-white transition ${pending ? "opacity-60" : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 text-left font-semibold">Khách hàng</th><th className="px-3 text-left font-semibold">SĐT</th>
                <th className="px-3 text-left font-semibold">Khu vực</th><th className="px-3 text-left font-semibold">Số lần khiếu nại</th>
                <th className="px-5 text-right font-semibold">Tài khoản</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.length === 0 && <tr><td colSpan={5} className="py-14 text-center text-muted">Không có khách hàng nào phù hợp.</td></tr>}
              {data.items.map((c) => (
                <tr key={c.code} onClick={() => go({ view: c.code })} className={`cursor-pointer hover:bg-slate-50/70 ${view === c.code ? "bg-orange-50/50" : ""}`}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} />
                      <div>
                        <p className="flex items-center gap-2 font-semibold text-ink">{c.name}{c.vip && <VipBadge />}</p>
                        <p className="text-[11px] text-muted">{c.code}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-muted">{maskPhone(c.phone)}</td>
                  <td className="px-3 py-3 text-ink"><span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-muted" />{c.district}, {c.city}</span></td>
                  <td className="px-3 py-3"><ComplaintCount n={c.complaints} /></td>
                  <td className="px-5 py-3 text-right"><AccountBadge status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-xs text-muted">
          <span>Hiển thị {from} - {to} trên tổng số {nf(data.total)} khách hàng</span>
          <div className="flex items-center gap-1">
            <button disabled={query.page <= 1} onClick={() => go({ page: query.page - 1 })} className="inline-flex items-center px-2 py-1 disabled:opacity-40"><ChevronLeft className="size-3.5" />Trước</button>
            {pageList(query.page, data.totalPages).map((p, i) => p === "…"
              ? <span key={`d${i}`} className="px-1">…</span>
              : <button key={p} onClick={() => go({ page: p })} className={`size-7 rounded-lg text-xs font-semibold ${p === query.page ? "bg-slate-900 text-white" : "hover:bg-slate-100"}`}>{p}</button>)}
            <button disabled={query.page >= data.totalPages} onClick={() => go({ page: query.page + 1 })} className="inline-flex items-center px-2 py-1 disabled:opacity-40">Sau<ChevronRight className="size-3.5" /></button>
          </div>
        </div>
      </section>

      {detail && <CustomerDrawer key={detail.code} c={detail} onClose={() => go({ view: "" })} />}
    </div>
  )
}