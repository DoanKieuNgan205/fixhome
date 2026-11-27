"use client"

// components/operator/support/ticket-detail.tsx
// Trang chi tiết yêu cầu: tiêu đề, thao tác chính, hội thoại và cột thông tin xử lý.
import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import { ArrowLeft, CheckCircle2, Phone, RotateCcw, Send, TriangleAlert, X } from "lucide-react"
import { Avatar, SenderBadge, StatusBadge } from "./support-ui"
import { TicketThread } from "./ticket-thread"
import { TicketSidePanel } from "./ticket-side-panel"
import { claimTicket, reopenTicket, transferToAdmin } from "@/app/(operator)/operator/support/actions"
import { maskPhone, ownerText, stamp, type Ticket } from "@/lib/operator/support-types"

export function TicketDetail({ ticket, now, meId }: { ticket: Ticket; now: string; meId: string }) {
  const [toast, setToast] = useState<{ m: string; ok: boolean } | null>(null)
  const [modal, setModal] = useState(false)
  const [reason, setReason] = useState("")
  const [pending, start] = useTransition()

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const notify = (m: string, ok = true) => setToast({ m, ok })
  const mine = ticket.assignee?.id === meId
  const run = (fn: () => ReturnType<typeof claimTicket>, after?: () => void) =>
    start(async () => { const r = await fn(); if (r.ok) { notify(r.message); after?.() } else notify(r.error, false) })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/operator/support" className="grid size-8 place-items-center rounded-lg border border-line hover:bg-slate-50" aria-label="Quay lại"><ArrowLeft className="size-4" /></Link>
            <h1 className="text-xl font-bold text-ink">#{ticket.code}</h1>
            <StatusBadge t={ticket} meId={meId} />
            {ticket.escalated && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">Đã chuyển admin</span>}
          </div>
          <p className="text-sm text-muted">Tạo lúc {stamp(ticket.createdAt, now)} · {ownerText(ticket, meId)}</p>
          <div className="flex items-center gap-3">
            <Avatar name={ticket.sender.name} size="lg" />
            <div>
              <p className="flex items-center gap-2 font-semibold text-ink">{ticket.sender.name} <SenderBadge role={ticket.sender.role} refId={ticket.sender.refId} /></p>
              <p className="text-sm text-muted">{maskPhone(ticket.sender.phone)}</p>
            </div>
            <a href={`tel:${ticket.sender.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold hover:bg-slate-50"><Phone className="size-4" />Gọi</a>
          </div>
        </div>

        <div className="flex gap-2">
          {ticket.status === "new" && (
            <button disabled={pending} onClick={() => run(() => claimTicket(ticket.code))} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cta px-4 text-sm font-semibold text-white disabled:opacity-60"><CheckCircle2 className="size-4" />Nhận xử lý</button>
          )}
          {mine && ticket.status !== "closed" && !ticket.escalated && (
            <button disabled={pending} onClick={() => setModal(true)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold hover:bg-slate-50"><Send className="size-4" />Chuyển admin</button>
          )}
          {ticket.status === "closed" && (
            <button disabled={pending} onClick={() => run(() => reopenTicket(ticket.code))} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold hover:bg-slate-50"><RotateCcw className="size-4" />Mở lại yêu cầu</button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <TicketThread ticket={ticket} now={now} meId={meId} notify={notify} />
        <TicketSidePanel ticket={ticket} now={now} meId={meId} notify={notify} />
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setModal(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-bold text-ink"><TriangleAlert className="size-5 text-amber-500" />Chuyển yêu cầu cho admin</h2><button onClick={() => setModal(false)}><X className="size-4" /></button></div>
            <p className="mt-2 text-sm text-muted">Yêu cầu vượt quyền xử lý của vận hành (ví dụ lỗi cần hotfix). Nêu rõ lý do để admin nắm bắt.</p>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={500} placeholder="Lý do chuyển (tối thiểu 5 ký tự)…" className="mt-3 w-full resize-none rounded-lg border border-line p-3 text-sm outline-none focus:border-cta focus:ring-2 focus:ring-cta/20" />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setModal(false)} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold">Hủy</button>
              <button disabled={pending || reason.trim().length < 5} onClick={() => run(() => transferToAdmin(ticket.code, reason), () => { setModal(false); setReason("") })} className="h-10 rounded-lg bg-cta px-4 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Đang chuyển…" : "Chuyển admin"}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className={`fixed bottom-6 right-6 z-50 rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.ok ? "bg-emerald-600" : "bg-red-600"}`}>{toast.m}</div>
      )}
    </div>
  )
}