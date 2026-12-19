"use client"

// components/operator/support/ticket-side-panel.tsx
// Cột phải: thông tin xử lý (đơn liên quan, loại vấn đề, kết quả) và lịch sử xử lý.
import { useState, useTransition } from "react"
import Link from "next/link"
import { Package } from "lucide-react"
import { TONE } from "./support-ui"
import { closeTicket } from "@/app/(operator)/operator/support/actions"
import {
  ISSUE_KEYS, ISSUE_LABEL, RESULT_KEYS, RESULT_LABEL, money, stamp, type IssueKey, type ResultKey, type Ticket,
} from "@/lib/operator/support-types"

const field = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-cta focus:ring-2 focus:ring-cta/20 disabled:bg-slate-50"

export function TicketSidePanel({ ticket, now, meId, notify }: { ticket: Ticket; now: string; meId: string; notify: (m: string, ok?: boolean) => void }) {
  const closed = ticket.status === "closed"
  const canEdit = !closed && ticket.assignee?.id === meId
  const [issue, setIssue] = useState<IssueKey>(ticket.issue)
  const [result, setResult] = useState<ResultKey | "">("")
  const [note, setNote] = useState("")
  const [pending, start] = useTransition()
  const o = ticket.relatedOrder

  function submit() {
    start(async () => {
      const r = await closeTicket({ code: ticket.code, issue, result, note })
      if (r.ok) notify(r.message); else notify(r.error, false)
    })
  }

  return (
    <aside className="space-y-4">
      <section className="space-y-4 rounded-xl border border-line bg-white p-5">
        <h2 className="font-bold text-ink">Thông tin xử lý</h2>

        {o && (
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Đơn hàng liên quan</p>
            <div className="rounded-lg border border-line p-3">
              <div className="flex items-start gap-3">
                <span className="grid size-9 place-items-center rounded bg-slate-100 text-muted"><Package className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <Link href="/operator/orders" className="text-sm font-bold text-cta hover:underline">#{o.code}</Link>
                  <p className="text-sm text-ink">{o.title}</p>
                  <p className="mt-1 text-xs text-muted">{o.status} · {money(o.price)}</p>
                </div>
              </div>
            </div>
            <button type="button" className="mt-2 text-xs font-semibold text-cta hover:underline">+ Liên kết đơn / khiếu nại / bảo hành khác</button>
          </div>
        )}

        {closed && ticket.resolution ? (
          <div className="space-y-3 text-sm">
            <div><p className="text-xs font-semibold uppercase text-muted">Loại vấn đề</p><p className="font-semibold text-ink">{ISSUE_LABEL[ticket.issue]}</p></div>
            <div className="rounded-lg bg-emerald-50 p-3">
              <p className="text-xs font-semibold uppercase text-emerald-700">Kết quả xử lý</p>
              <p className="font-semibold text-ink">{RESULT_LABEL[ticket.resolution.result]}</p>
              <p className="mt-1 whitespace-pre-wrap text-ink">{ticket.resolution.note}</p>
            </div>
            <div><p className="text-xs font-semibold uppercase text-muted">Người xử lý</p><p className="font-semibold text-ink">{ticket.resolution.by}</p></div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted">Loại vấn đề</label>
              <select value={issue} disabled={!canEdit} onChange={(e) => setIssue(e.target.value as IssueKey)} className={field}>
                {ISSUE_KEYS.map((k) => <option key={k} value={k}>{ISSUE_LABEL[k]}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted">Kết quả xử lý</label>
              <select value={result} disabled={!canEdit} onChange={(e) => setResult(e.target.value as ResultKey | "")} className={field}>
                <option value="">Chọn kết quả…</option>
                {RESULT_KEYS.map((k) => <option key={k} value={k}>{RESULT_LABEL[k]}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted">Nội dung xử lý</label>
              <textarea value={note} disabled={!canEdit} onChange={(e) => setNote(e.target.value)} rows={4} maxLength={1000}
                placeholder="Mô tả cách đã xử lý…" className="w-full resize-none rounded-lg border border-line p-3 text-sm outline-none focus:border-cta focus:ring-2 focus:ring-cta/20 disabled:bg-slate-50" />
            </div>
            <button onClick={submit} disabled={!canEdit || pending || !result || note.trim().length < 5}
              className="h-10 w-full rounded-lg bg-cta text-sm font-semibold text-white disabled:opacity-50">
              {pending ? "Đang đóng…" : "Đóng yêu cầu"}
            </button>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="mb-4 font-bold text-ink">Lịch sử xử lý</h2>
        <ol className="space-y-4">
          {ticket.history.map((h, i) => (
            <li key={h.id} className="relative flex gap-3">
              {i < ticket.history.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-line" />}
              <i className={`relative mt-1 size-3 shrink-0 rounded-full ${TONE[h.tone].dot}`} />
              <div><p className="text-sm font-semibold text-ink">{h.label}</p><p className="text-xs text-muted">{h.actor} · {stamp(h.at, now)}</p></div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[11px] italic text-muted">Lịch sử hệ thống không thể chỉnh sửa.</p>
      </section>
    </aside>
  )
}