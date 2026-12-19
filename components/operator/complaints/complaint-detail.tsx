"use client"

// components/operator/complaints/complaint-detail.tsx
// Trang chi tiết khiếu nại: tiêu đề, nhận xử lý / chuyển admin và bố cục hai cột.
import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import { ArrowLeft, ShieldCheck, TriangleAlert, X } from "lucide-react"
import { StatusBadge, TypeChip } from "./complaint-ui"
import { ContentCard, EvidenceCard, NotesCard, RespondentCard } from "./complaint-sections"
import { ConclusionCard, HistoryCard } from "./complaint-conclusion"
import { claimComplaint, transferToAdmin } from "@/app/(operator)/operator/complaints/actions"
import type { Complaint } from "@/lib/operator/complaint-types"
import { hm, stamp } from "@/lib/operator/support-types"

export function ComplaintDetail({ complaint: c, now, meId }: { complaint: Complaint; now: string; meId: string }) {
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
  const mine = c.assignee?.id === meId
  const resolved = c.status === "resolved"
  const canAct = mine && !resolved

  const owner = !c.assignee
    ? `Chưa có nhân viên nhận · Tiếp nhận lúc ${hm(c.createdAt)}`
    : `Đang do ${c.assignee.short} xử lý${mine ? " · Tôi" : ""}`

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>, after?: () => void) =>
    start(async () => { const r = await fn(); if (r.ok) { notify(r.message ?? "Thành công"); after?.() } else notify(r.error ?? "Có lỗi xảy ra", false) })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-white p-5">
        <div className="space-y-2">
          <Link href="/operator/complaints" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Quay lại danh sách khiếu nại</Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold text-ink">#{c.code}</h1>
            <StatusBadge c={c} meId={meId} />
            <TypeChip type={c.type} />
            {c.escalated && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">Đã chuyển admin</span>}
          </div>
          <p className="text-xs text-muted">({owner}){resolved && c.conclusion ? ` · Kết luận lúc ${stamp(c.conclusion.at, now)}` : ""}</p>
        </div>
        <div className="flex items-center gap-3">
          {canAct && !c.escalated && (
            <button disabled={pending} onClick={() => setModal(true)} className="text-sm font-semibold text-orange-600 hover:underline">Chuyển admin →</button>
          )}
          {c.status === "new" && (
            <button disabled={pending} onClick={() => run(() => claimComplaint(c.code))} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cta px-4 text-sm font-semibold text-white disabled:opacity-60">
              <ShieldCheck className="size-4" />Nhận xử lý khiếu nại
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <ContentCard c={c} now={now} />
          <RespondentCard c={c} />
          <EvidenceCard c={c} now={now} canAct={canAct} notify={notify} />
          <NotesCard c={c} now={now} canAct={canAct} notify={notify} />
        </div>
        <div className="space-y-4">
          <ConclusionCard c={c} now={now} canAct={canAct} notify={notify} />
          <HistoryCard c={c} now={now} />
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setModal(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-bold text-ink"><TriangleAlert className="size-5 text-amber-500" />Chuyển khiếu nại cho admin</h2><button onClick={() => setModal(false)} aria-label="Đóng"><X className="size-4" /></button></div>
            <p className="mt-2 text-sm text-muted">Dùng khi khiếu nại vượt quyền xử lý của vận hành (hoàn tiền lớn, khóa tài khoản KTV…). Nêu rõ lý do để admin nắm bắt.</p>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={500} placeholder="Lý do chuyển (tối thiểu 5 ký tự)…" className="mt-3 w-full resize-none rounded-lg border border-line p-3 text-sm outline-none focus:border-cta focus:ring-2 focus:ring-cta/20" />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setModal(false)} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold">Hủy</button>
              <button disabled={pending || reason.trim().length < 5} onClick={() => run(() => transferToAdmin(c.code, reason), () => { setModal(false); setReason("") })} className="h-10 rounded-lg bg-cta px-4 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Đang chuyển…" : "Chuyển admin"}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div role="status" className={`fixed bottom-6 right-6 z-50 rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.ok ? "bg-emerald-600" : "bg-red-600"}`}>{toast.m}</div>}
    </div>
  )
}