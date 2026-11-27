"use client"

// components/operator/complaints/complaint-conclusion.tsx
// Cột phải: kết luận xử lý khiếu nại và lịch sử xử lý.
import { useState, useTransition } from "react"
import { CheckCircle2, Gavel, History } from "lucide-react"
import { Card, TONE } from "./complaint-ui"
import { concludeComplaint, saveDraft } from "@/app/(operator)/operator/complaints/actions"
import { TEMPLATE_LABEL, TEMPLATE_TEXT, type Complaint } from "@/lib/operator/complaint-types"
import { stamp } from "@/lib/operator/support-types"

type Notify = (m: string, ok?: boolean) => void

export function ConclusionCard({ c, now, canAct, notify }: { c: Complaint; now: string; canAct: boolean; notify: Notify }) {
  const resolved = c.status === "resolved"
  const [text, setText] = useState(c.draft ?? "")
  const [sendNotice, setSendNotice] = useState(true)
  const [pending, start] = useTransition()

  function run(fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    start(async () => { const r = await fn(); r.ok ? notify(r.message ?? "Thành công") : notify(r.error ?? "Có lỗi xảy ra", false) })
  }

  return (
    <Card icon={<Gavel className="size-4" />} title="Kết luận xử lý khiếu nại"
      right={resolved
        ? <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">Đã giải quyết</span>
        : <span className="rounded bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">BẮT BUỘC</span>}>
      {resolved && c.conclusion ? (
        <div className="space-y-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Nội dung biên bản kết luận</p>
            <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-ink">{c.conclusion.text}</p>
          </div>
          {c.conclusion.notified && (
            <p className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />Đã gửi kết quả cho khách hàng và KTV qua App &amp; SMS.
            </p>
          )}
          <p className="text-xs text-muted">Kết luận bởi {c.conclusion.by} · {stamp(c.conclusion.at, now)}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">Mẫu chuẩn CSKH</label>
            <select disabled={!canAct} value="" onChange={(e) => e.target.value && setText(TEMPLATE_TEXT[e.target.value as keyof typeof TEMPLATE_TEXT])}
              className="h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-cta disabled:bg-slate-50">
              <option value="">Chọn mẫu để điền nhanh…</option>
              {(Object.keys(TEMPLATE_LABEL) as (keyof typeof TEMPLATE_LABEL)[]).map((k) => <option key={k} value={k}>{TEMPLATE_LABEL[k]}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">Nội dung xử lý &amp; biên bản kết luận <span className="text-red-500">*</span></label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={!canAct} rows={7} maxLength={3000}
              placeholder="Mô tả kết quả thẩm định, phương án xử lý (hoàn tiền, nhắc nhở KTV…)"
              className="w-full resize-none rounded-lg border border-line p-3 text-sm outline-none focus:border-cta focus:ring-2 focus:ring-cta/20 disabled:bg-slate-50" />
            <p className="mt-1 text-right text-[11px] text-muted">{text.length}/3000</p>
          </div>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" className="mt-1" checked={sendNotice} disabled={!canAct} onChange={(e) => setSendNotice(e.target.checked)} />
            Gửi kết quả giải quyết cho khách hàng và KTV qua thông báo App &amp; SMS
          </label>
          <button disabled={!canAct || pending || text.trim().length < 20} onClick={() => run(() => concludeComplaint({ code: c.code, text, notify: sendNotice }))}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-slate-700 text-sm font-semibold text-white disabled:opacity-50">
            <CheckCircle2 className="size-4" />{pending ? "Đang lưu…" : "Lưu kết luận & thông báo"}
          </button>
          <button disabled={!canAct || pending} onClick={() => run(() => saveDraft(c.code, text))} className="mx-auto block text-xs font-semibold text-muted underline disabled:opacity-50">Lưu nháp biên bản</button>
          {!canAct && <p className="text-center text-xs text-muted">{c.assignee ? `Khiếu nại đang do ${c.assignee.short} xử lý.` : "Hãy nhận xử lý để nhập kết luận."}</p>}
        </div>
      )}
    </Card>
  )
}

export function HistoryCard({ c, now }: { c: Complaint; now: string }) {
  return (
    <Card icon={<History className="size-4" />} title="Lịch sử xử lý khiếu nại" right={<span className="text-xs text-muted">{c.history.length} sự kiện</span>}>
      <ol className="space-y-4">
        {c.history.map((h, i) => (
          <li key={h.id} className="relative flex gap-3">
            {i < c.history.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-line" />}
            <i className={`relative mt-1 size-3 shrink-0 rounded-full ${TONE[h.tone].dot}`} />
            <div className="min-w-0"><p className="text-sm font-semibold text-ink">{h.label}</p><p className="text-xs text-muted">{h.actor} · {stamp(h.at, now)}</p></div>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded bg-slate-50 px-3 py-2 text-center text-[11px] italic text-muted">Lịch sử tự động, không thể chỉnh sửa.</p>
    </Card>
  )
}