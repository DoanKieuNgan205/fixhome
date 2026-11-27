"use client"

// components/operator/customer-violations/customer-violation-list.tsx
// Trang "Tài khoản khách vi phạm": thẻ thống kê, bộ lọc, tab, bảng hồ sơ, phân trang.
import Link from "next/link"
import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, Download, ExternalLink, Lock, Search, ShieldBan, UserX } from "lucide-react"
import { Avatar } from "../support/support-ui"
import { CustStatusBadge, SourceChip, TypeChip } from "./customer-violation-ui"
import { SOURCE_LABEL, V_KEYS, V_SHORT, actionText, type CaseList } from "@/lib/operator/customer-violation-types"
import { relative } from "@/lib/operator/support-types"

export type ListQuery = { tab: "pending" | "resolved"; q: string; type: string; source: string; page: number; pageSize: number }
const field = "h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"

export function CustomerViolationList({ data, query }: { data: CaseList; query: ListQuery }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, start] = useTransition()
  const [q, setQ] = useState(query.q)
  const first = useRef(true)
  useEffect(() => setQ(query.q), [query.q])

  function go(next: Partial<Record<keyof ListQuery, string | number>>) {
    const m = { ...query, ...next }
    const sp = new URLSearchParams()
    if (m.tab !== "pending") sp.set("tab", String(m.tab))
    for (const k of ["q", "type", "source"] as const) if (m[k]) sp.set(k, String(m[k]))
    if (Number(m.page) > 1) sp.set("page", String(m.page))
    const qs = sp.toString()
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname))
  }
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (q.trim() === query.q) return
    const t = setTimeout(() => go({ q: q.trim(), page: 1 }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const s = data.stats
  const cards = [
    { n: s.pending, label: "Chờ xử lý", icon: Clock, cls: "border-orange-100 bg-orange-50", ic: "text-orange-500" },
    { n: s.suspended, label: "Đang tạm khóa", icon: UserX, cls: "border-amber-100 bg-amber-50", ic: "text-amber-500" },
    { n: s.banned, label: "Đã khóa", icon: ShieldBan, cls: "border-red-100 bg-red-50", ic: "text-red-500" },
    { n: s.resolvedMonth, label: "Đã xử lý tháng này", icon: CheckCircle2, cls: "border-emerald-100 bg-emerald-50", ic: "text-emerald-500" },
  ]
  const exportHref = `/api/operator/customer-violations/export?${new URLSearchParams(Object.entries({ tab: query.tab, q: query.q, type: query.type, source: query.source }).filter(([, v]) => v)).toString()}`
  const from = data.total === 0 ? 0 : (query.page - 1) * query.pageSize + 1
  const to = Math.min(query.page * query.pageSize, data.total)
  const resolvedTab = query.tab === "resolved"

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-bold text-ink">Tài khoản khách vi phạm</h1>
        <span className="text-xs text-muted">Quản lý và thẩm định chế tài người dùng</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-xl border p-4 ${c.cls}`}>
            <c.icon className={`size-5 ${c.ic}`} />
            <p className="mt-3 text-3xl font-bold text-ink">{c.n}</p>
            <p className="text-xs text-muted">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-3 size-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, SĐT, mã khách…" className={`${field} w-full pl-9`} />
        </div>
        <select value={query.type} onChange={(e) => go({ type: e.target.value, page: 1 })} className={field} aria-label="Loại vi phạm">
          <option value="">Tất cả loại vi phạm</option>{V_KEYS.map((k) => <option key={k} value={k}>{V_SHORT[k]}</option>)}
        </select>
        <select value={query.source} onChange={(e) => go({ source: e.target.value, page: 1 })} className={field} aria-label="Nguồn">
          <option value="">Tất cả nguồn</option>{(Object.keys(SOURCE_LABEL) as (keyof typeof SOURCE_LABEL)[]).map((k) => <option key={k} value={k}>{SOURCE_LABEL[k]}</option>)}
        </select>
        <a href={exportHref} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"><Download className="size-4" />Xuất Excel</a>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full bg-slate-100 p-1">
          {([["pending", "Chờ xử lý", s.pending], ["resolved", "Đã xử lý", data.resolved]] as const).map(([k, l, n]) => (
            <button key={k} onClick={() => go({ tab: k, page: 1 })} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${query.tab === k ? "bg-slate-900 text-white" : "text-muted hover:text-ink"}`}>
              {l} <span className={`ml-1 rounded-full px-1.5 text-xs ${query.tab === k ? "bg-white/20" : "bg-white"}`}>{n}</span>
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted"><Clock className="size-3.5" />Hồ sơ vi phạm cần được thẩm định trước 18:00 hàng ngày</p>
      </div>

      <section className={`overflow-hidden rounded-xl border border-line bg-white transition ${pending ? "opacity-60" : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 text-left font-semibold">Khách hàng</th><th className="px-3 text-left font-semibold">Hành vi vi phạm</th>
                <th className="px-3 text-left font-semibold">Đơn liên quan</th><th className="px-3 text-left font-semibold">Nguồn</th>
                <th className="px-5 text-right font-semibold">{resolvedTab ? "Kết quả xử lý" : "Thao tác"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.length === 0 && <tr><td colSpan={5} className="py-14 text-center text-muted">Không có hồ sơ nào phù hợp.</td></tr>}
              {data.items.map((c) => {
                const detail = `/operator/customer-violations/${c.code}`
                return (
                  <tr key={c.code} onClick={() => router.push(detail)} className="cursor-pointer align-middle hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={c.customer.name} />
                        <div>
                          <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">{c.customer.name}<CustStatusBadge status={c.customer.status} /></p>
                          <p className="text-[11px] text-muted">{c.customer.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[300px] px-3 py-3.5">
                      <TypeChip type={c.type} />
                      <p className="mt-1 line-clamp-1 text-xs text-muted">{c.description}</p>
                    </td>
                    <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <Link href="/operator/orders" className="inline-flex items-center gap-1 font-semibold text-cta hover:underline">#{c.order.code}<ExternalLink className="size-3" /></Link>
                    </td>
                    <td className="px-3 py-3.5"><SourceChip kind={c.source.kind} /><p className="mt-1 text-[11px] text-muted">{relative(c.createdAt, data.now)}</p></td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      {resolvedTab ? (
                        <span className="text-xs font-semibold text-ink">{c.action ? actionText(c.action) : "—"}</span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          {c.customer.status === "suspended"
                            ? <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-center text-xs font-semibold leading-tight text-amber-700">Đã tạm<br />khóa</span>
                            : <Link href={`${detail}?action=suspend`} className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50">Tạm khóa</Link>}
                          <Link href={`${detail}?action=ban`} className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"><Lock className="size-3" />Khóa</Link>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-xs text-muted">
          <span>Hiển thị {from} - {to} trên tổng số {data.total} tài khoản</span>
          <div className="flex items-center gap-1">
            <button disabled={query.page <= 1} onClick={() => go({ page: query.page - 1 })} className="p-1 disabled:opacity-40" aria-label="Trang trước"><ChevronLeft className="size-4" /></button>
            {Array.from({ length: data.totalPages }, (_, i) => i + 1).slice(0, 7).map((p) => (
              <button key={p} onClick={() => go({ page: p })} className={`size-7 rounded-lg text-xs font-semibold ${p === query.page ? "bg-slate-900 text-white" : "hover:bg-slate-100"}`}>{p}</button>
            ))}
            <button disabled={query.page >= data.totalPages} onClick={() => go({ page: query.page + 1 })} className="p-1 disabled:opacity-40" aria-label="Trang sau"><ChevronRight className="size-4" /></button>
          </div>
        </div>
      </section>
    </div>
  )
}