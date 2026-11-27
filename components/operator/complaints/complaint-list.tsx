"use client"

// components/operator/complaints/complaint-list.tsx
// Trang "Khiếu nại": tab, bộ lọc, bảng khiếu nại, phân trang, tự làm mới 30 giây.
import Link from "next/link"
import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react"
import { Avatar, RoleBadge, StatusBadge, TypeChip } from "./complaint-ui"
import { TYPE_KEYS, TYPE_LABEL, waitInfo, type Complaint, type ComplaintList, type ComplaintTab } from "@/lib/operator/complaint-types"
import { dayLabel, hm } from "@/lib/operator/support-types"

export type ListQuery = { tab: ComplaintTab; q: string; party: string; type: string; owner: string; page: number; pageSize: number }
const field = "h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"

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

export function ComplaintListView({ data, query, meId }: { data: ComplaintList; query: ListQuery; meId: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, start] = useTransition()
  const [q, setQ] = useState(query.q)
  const [auto, setAuto] = useState(true)
  const first = useRef(true)

  useEffect(() => setQ(query.q), [query.q])
  useEffect(() => {
    if (!auto) return
    const id = setInterval(() => { if (document.visibilityState === "visible") start(() => router.refresh()) }, 30_000)
    return () => clearInterval(id)
  }, [auto, router])

  function go(next: Partial<Record<keyof ListQuery, string | number>>) {
    const m = { ...query, ...next }
    const sp = new URLSearchParams()
    if (m.tab !== "new") sp.set("tab", String(m.tab))
    if (m.q) sp.set("q", String(m.q))
    if (m.party) sp.set("party", String(m.party))
    if (m.type) sp.set("type", String(m.type))
    if (m.owner) sp.set("owner", String(m.owner))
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

  const c = data.counts
  const TABS: { key: ComplaintTab; label: string; n: number }[] = [
    { key: "new", label: "Chưa xử lý", n: c.new },
    { key: "mine", label: "Đang xử lý (của tôi)", n: c.mine },
    { key: "resolved", label: "Đã kết luận", n: c.resolved },
  ]
  const from = data.total === 0 ? 0 : (query.page - 1) * query.pageSize + 1
  const to = Math.min(query.page * query.pageSize, data.total)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-ink">Khiếu nại</h1>
        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-700">{c.new} cần xử lý</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full bg-slate-100 p-1">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => go({ tab: t.key, page: 1 })}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${query.tab === t.key ? "bg-slate-900 text-white" : "text-muted hover:text-ink"}`}>
              {t.label} <span className={`ml-1 rounded-full px-1.5 text-xs ${query.tab === t.key ? "bg-white/20" : "bg-white"}`}>{t.n}</span>
            </button>
          ))}
        </div>
        <button onClick={() => setAuto((v) => !v)} aria-pressed={auto}
          className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${auto ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-line bg-white text-muted"}`}>
          <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} />{auto ? "Tự động làm mới mỗi 30s" : "Đã tắt tự làm mới"}
        </button>
      </div>

      <div className="grid gap-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="absolute left-3 top-3 size-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã khiếu nại, họ tên, SĐT, mã đơn…" className={`${field} w-full pl-9`} />
        </div>
        <select value={query.party} onChange={(e) => go({ party: e.target.value, page: 1 })} className={field} aria-label="Người khiếu nại">
          <option value="">Người khiếu nại (Khách &amp; KTV)</option>
          <option value="customer">Khách hàng</option><option value="technician">Kỹ thuật viên</option>
        </select>
        <select value={query.type} onChange={(e) => go({ type: e.target.value, page: 1 })} className={field} aria-label="Loại khiếu nại">
          <option value="">Loại khiếu nại</option>
          {TYPE_KEYS.map((k) => <option key={k} value={k}>{TYPE_LABEL[k]}</option>)}
        </select>
        <select value={query.owner} onChange={(e) => go({ owner: e.target.value, page: 1 })} className={field} aria-label="Phụ trách">
          <option value="">Trạng thái / Phụ trách</option>
          <option value="unassigned">Chưa ai nhận</option><option value="others">Người khác đang giữ</option><option value="mine">Của tôi</option>
        </select>
      </div>

      <section className={`overflow-hidden rounded-xl border border-line bg-white transition ${pending ? "opacity-60" : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 text-left font-semibold">Mã &amp; nội dung</th>
                <th className="px-3 text-left font-semibold">Người khiếu nại</th>
                <th className="px-3 text-left font-semibold">Bên bị khiếu nại</th>
                <th className="px-3 text-left font-semibold">Loại khiếu nại</th>
                <th className="px-3 text-left font-semibold">Thời gian tạo</th>
                <th className="px-3 text-left font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.length === 0 && <tr><td colSpan={6} className="py-14 text-center text-muted">Không có khiếu nại nào phù hợp.</td></tr>}
              {data.items.map((x) => <Row key={x.code} c={x} now={data.now} meId={meId} onOpen={() => router.push(`/operator/complaints/${x.code}`)} />)}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-xs text-muted">
          <span>Hiển thị {from} - {to} trên tổng số {data.total} khiếu nại</span>
          <div className="flex items-center gap-1">
            <button disabled={query.page <= 1} onClick={() => go({ page: query.page - 1 })} className="inline-flex items-center px-2 py-1 disabled:opacity-40"><ChevronLeft className="size-3.5" />Trước</button>
            {pageList(query.page, data.totalPages).map((p, i) => p === "…"
              ? <span key={`d${i}`} className="px-1">…</span>
              : <button key={p} onClick={() => go({ page: p })} className={`size-7 rounded-lg text-xs font-semibold ${p === query.page ? "bg-slate-900 text-white" : "hover:bg-slate-100"}`}>{p}</button>)}
            <button disabled={query.page >= data.totalPages} onClick={() => go({ page: query.page + 1 })} className="inline-flex items-center px-2 py-1 disabled:opacity-40">Sau<ChevronRight className="size-3.5" /></button>
          </div>
        </div>
      </section>
    </div>
  )
}

function Row({ c, now, meId, onOpen }: { c: Complaint; now: string; meId: string; onOpen: () => void }) {
  const open = c.status !== "resolved"
  const w = waitInfo(c.createdAt, now)
  const overdue = open && w.overdue
  return (
    <tr onClick={onOpen} className={`cursor-pointer align-top hover:bg-slate-50/70 ${overdue ? "shadow-[inset_3px_0_0_0_#ef4444]" : ""}`}>
      <td className="max-w-[360px] px-5 py-4">
        <div className="flex items-center gap-2 text-xs">
          {c.status === "new" && <i className="size-2 rounded-full bg-red-500" />}
          <Link href={`/operator/complaints/${c.code}`} onClick={(e) => e.stopPropagation()} className="font-bold text-ink hover:underline">#{c.code}</Link>
          {c.escalated && <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">Đã chuyển admin</span>}
        </div>
        <p className="mt-1 line-clamp-2 font-semibold text-ink">{c.subject}</p>
        <p className="mt-1 text-xs text-muted">Đơn: <b className="text-ink">#{c.order.code}</b> · {c.order.title}</p>
      </td>
      <td className="px-3 py-4"><Person p={c.complainant} /></td>
      <td className="px-3 py-4"><Person p={c.respondent} /></td>
      <td className="px-3 py-4"><TypeChip type={c.type} /></td>
      <td className="px-3 py-4">
        <p className={`font-semibold ${overdue ? "text-red-600" : "text-ink"}`}>{w.text}</p>
        <p className="text-xs text-muted">{hm(c.createdAt)} {dayLabel(c.createdAt, now)}</p>
      </td>
      <td className="px-3 py-4"><StatusBadge c={c} meId={meId} /></td>
    </tr>
  )
}

function Person({ p }: { p: Complaint["complainant"] }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={p.name} />
      <div className="min-w-0">
        <p className="font-semibold leading-tight text-ink">{p.name}</p>
        <div className="mt-1"><RoleBadge p={p} /></div>
      </div>
    </div>
  )
}