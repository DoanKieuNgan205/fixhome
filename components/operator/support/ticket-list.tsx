"use client"

// components/operator/support/ticket-list.tsx
// Trang "Yêu cầu hỗ trợ": thẻ đếm, tab, bộ lọc, bảng yêu cầu, phân trang, tự làm mới 30 giây.
import Link from "next/link"
import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Package, RefreshCw, Search, Smartphone, Star, Wallet } from "lucide-react"
import { Avatar, IssueChip, SenderBadge, StatusBadge, TagChip, statusDot } from "./support-ui"
import {
  ISSUE_KEYS, ISSUE_LABEL, hm, dayLabel, relative, type Ticket, type TicketList, type TicketTab,
} from "@/lib/operator/support-types"

export type ListQuery = { tab: TicketTab; q: string; sender: string; issue: string; owner: string; page: number; pageSize: number }

const RELATED_ICON = { order: Package, device: Smartphone, finance: Wallet, review: Star, other: Package } as const
const field = "h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"

function pageList(current: number, total: number): (number | "…")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1)
  const out: (number | "…")[] = [1]
  const s = Math.max(2, current - 1), e = Math.min(total - 1, current + 1)
  if (s > 2) out.push("…")
  for (let i = s; i <= e; i++) out.push(i)
  if (e < total - 1) out.push("…")
  out.push(total)
  return out
}

export function TicketListView({ data, query, meId }: { data: TicketList; query: ListQuery; meId: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const [q, setQ] = useState(query.q)
  const [auto, setAuto] = useState(true)
  const first = useRef(true)

  useEffect(() => setQ(query.q), [query.q])

  // Tự làm mới mỗi 30 giây (tạm dừng khi tab trình duyệt bị ẩn)
  useEffect(() => {
    if (!auto) return
    const id = setInterval(() => {
      if (document.visibilityState === "visible") startTransition(() => router.refresh())
    }, 30_000)
    return () => clearInterval(id)
  }, [auto, router])

  function go(next: Partial<Record<keyof ListQuery, string | number>>) {
    const m = { ...query, ...next }
    const sp = new URLSearchParams()
    if (m.tab !== "new") sp.set("tab", String(m.tab))
    if (m.q) sp.set("q", String(m.q))
    if (m.sender) sp.set("sender", String(m.sender))
    if (m.issue) sp.set("issue", String(m.issue))
    if (m.owner) sp.set("owner", String(m.owner))
    if (Number(m.page) > 1) sp.set("page", String(m.page))
    const qs = sp.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname))
  }

  // Tìm kiếm tự động sau 0,4 giây ngừng gõ
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (q.trim() === query.q) return
    const t = setTimeout(() => go({ q: q.trim(), page: 1 }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const c = data.counts
  const TABS: { key: TicketTab; label: string; n: number }[] = [
    { key: "new", label: "Mới", n: c.new },
    { key: "mine", label: "Đang xử lý (của tôi)", n: c.mine },
    { key: "closed", label: "Đã xử lý", n: c.closed },
  ]
  const from = data.total === 0 ? 0 : (query.page - 1) * query.pageSize + 1
  const to = Math.min(query.page * query.pageSize, data.total)

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-ink">Yêu cầu hỗ trợ</h1>

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { l: "Mới", n: c.new, dot: "bg-blue-500", tab: "new" as const },
          { l: "Đang xử lý (của tôi)", n: c.mine, dot: "bg-orange-500", tab: "mine" as const },
          { l: "Chờ khách phản hồi", n: c.waiting, dot: "bg-violet-500", tab: "waiting" as const },
          { l: "Đã xử lý", n: c.closed, dot: "bg-emerald-500", tab: "closed" as const },
        ].map((p) => (
          <button key={p.tab} onClick={() => go({ tab: p.tab, page: 1 })}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 font-medium text-muted hover:bg-slate-50">
            <i className={`size-1.5 rounded-full ${p.dot}`} />{p.l}: <b className="text-ink">{p.n}</b>
          </button>
        ))}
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
          <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} />
          {auto ? "Tự động làm mới mỗi 30s" : "Đã tắt tự làm mới"}
        </button>
      </div>

      <div className="grid gap-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="absolute left-3 top-3 size-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã yêu cầu, họ tên, SĐT, mã chuyến…" className={`${field} w-full pl-9`} />
        </div>
        <select value={query.sender} onChange={(e) => go({ sender: e.target.value, page: 1 })} className={field} aria-label="Người gửi">
          <option value="">Tất cả người gửi (Khách &amp; KTV)</option>
          <option value="customer">Khách hàng</option><option value="technician">Kỹ thuật viên</option>
        </select>
        <select value={query.issue} onChange={(e) => go({ issue: e.target.value, page: 1 })} className={field} aria-label="Loại vấn đề">
          <option value="">Tất cả loại vấn đề</option>
          {ISSUE_KEYS.map((k) => <option key={k} value={k}>{ISSUE_LABEL[k]}</option>)}
        </select>
        <select value={query.owner} onChange={(e) => go({ owner: e.target.value, page: 1 })} className={field} aria-label="Phụ trách">
          <option value="">Trạng thái / Phụ trách</option>
          <option value="unassigned">Chưa ai nhận</option><option value="others">Người khác đang giữ</option><option value="mine">Của tôi</option>
        </select>
      </div>

      <section className={`overflow-hidden rounded-xl border border-line bg-white transition ${pending ? "opacity-60" : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 text-left font-semibold">Mã &amp; nội dung yêu cầu</th>
                <th className="px-3 text-left font-semibold">Người gửi</th>
                <th className="px-3 text-left font-semibold">Loại vấn đề</th>
                <th className="px-3 text-left font-semibold">Thời gian tạo</th>
                <th className="px-3 text-left font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.length === 0 && (
                <tr><td colSpan={5} className="py-14 text-center text-muted">Không có yêu cầu nào phù hợp.</td></tr>
              )}
              {data.items.map((t) => <Row key={t.code} t={t} now={data.now} meId={meId} onOpen={() => router.push(`/operator/support/${t.code}`)} />)}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-xs text-muted">
          <span>Hiển thị {from} - {to} trên tổng số {data.total} yêu cầu</span>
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

function Row({ t, now, meId, onOpen }: { t: Ticket; now: string; meId: string; onOpen: () => void }) {
  const Icon = t.relatedLine ? RELATED_ICON[t.relatedLine.kind] : Package
  return (
    <tr onClick={onOpen} className="cursor-pointer align-top hover:bg-slate-50/70">
      <td className="max-w-[420px] px-5 py-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <i className={`size-2 rounded-full ${statusDot(t, meId)}`} />
          <Link href={`/operator/support/${t.code}`} onClick={(e) => e.stopPropagation()} className="font-bold text-ink hover:underline">#{t.code}</Link>
          {t.tag && <TagChip tag={t.tag} />}
          {t.escalated && <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">Đã chuyển admin</span>}
        </div>
        <p className="mt-1 line-clamp-2 font-semibold text-ink">{t.subject}</p>
        {t.relatedLine && (
          <p className="mt-1 flex items-start gap-1.5 text-xs text-muted"><Icon className="mt-0.5 size-3.5 shrink-0" /><span className="line-clamp-2">{t.relatedLine.text}</span></p>
        )}
      </td>
      <td className="px-3 py-4">
        <div className="flex items-center gap-2.5">
          <Avatar name={t.sender.name} />
          <div className="min-w-0">
            <p className="font-semibold leading-tight text-ink">{t.sender.name}</p>
            <div className="mt-1"><SenderBadge role={t.sender.role} refId={t.sender.refId} /></div>
          </div>
        </div>
      </td>
      <td className="px-3 py-4"><IssueChip issue={t.issue} /></td>
      <td className="px-3 py-4">
        <p className="font-semibold text-ink">{relative(t.createdAt, now)}</p>
        <p className="text-xs text-muted">{hm(t.createdAt)} {dayLabel(t.createdAt, now)}</p>
      </td>
      <td className="px-3 py-4"><StatusBadge t={t} meId={meId} /></td>
    </tr>
  )
}