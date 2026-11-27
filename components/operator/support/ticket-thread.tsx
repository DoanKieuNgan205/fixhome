"use client"

// components/operator/support/ticket-thread.tsx
// Khung hội thoại: tin nhắn khách / nhân viên / ghi chú nội bộ và ô soạn phản hồi.
import { useState, useTransition } from "react"
import { FileImage, Lock, Paperclip, Send, Smile, Zap } from "lucide-react"
import { Avatar, Warn } from "./support-ui"
import { sendMessage } from "@/app/(operator)/operator/support/actions"
import { RESULT_LABEL, stamp, hm, dayLabel, type Ticket } from "@/lib/operator/support-types"

const QUICK = [
  "Cảm ơn bạn đã liên hệ FixHome. Mình đã ghi nhận và đang kiểm tra giúp bạn.",
  "Bạn vui lòng gửi giúp mình ảnh chụp màn hình lỗi để hỗ trợ nhanh hơn nhé.",
  "Mình đã xử lý xong, bạn vui lòng kiểm tra lại giúp mình.",
]

export function TicketThread({ ticket, now, meId, notify }: { ticket: Ticket; now: string; meId: string; notify: (m: string, ok?: boolean) => void }) {
  const [mode, setMode] = useState<"reply" | "note">("reply")
  const [text, setText] = useState("")
  const [wait, setWait] = useState(false)
  const [attach, setAttach] = useState(false)
  const [quick, setQuick] = useState(false)
  const [pending, start] = useTransition()

  const closed = ticket.status === "closed"
  const mine = ticket.assignee?.id === meId
  const canWrite = !closed && mine

  function submit() {
    start(async () => {
      const r = await sendMessage({
        code: ticket.code, kind: mode, text,
        attachment: attach ? { name: "tai-lieu-dinh-kem.png", size: "1.2 MB", type: "PNG" } : undefined,
        waitCustomer: mode === "reply" ? wait : false,
      })
      if (r.ok) { setText(""); setAttach(false); setWait(false); notify(mode === "note" ? "Đã lưu ghi chú nội bộ." : "Đã gửi phản hồi.") }
      else notify(r.error, false)
    })
  }

  return (
    <section className="flex min-h-[520px] flex-col rounded-xl border border-line bg-white">
      <div className="flex-1 space-y-4 p-5">
        {ticket.messages.map((m) => {
          if (m.kind === "note") {
            return (
              <div key={m.id} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-700"><Lock className="size-3.5" />Ghi chú nội bộ · Chỉ nhân viên thấy</p>
                <p className="whitespace-pre-wrap text-ink">{m.text}</p>
                <p className="mt-1 text-xs text-muted">{m.author} · {stamp(m.at, now)}</p>
              </div>
            )
          }
          const staff = m.kind === "staff"
          return (
            <div key={m.id} className={`flex gap-3 ${staff ? "flex-row-reverse" : ""}`}>
              <Avatar name={m.author} />
              <div className={`max-w-[75%] ${staff ? "items-end text-right" : ""}`}>
                <p className="text-xs text-muted">
                  <b className="text-ink">{m.author}</b>{m.authorRole ? ` (${m.authorRole})` : ""} · {hm(m.at)} {dayLabel(m.at, now)}
                </p>
                <div className={`mt-1 inline-block whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-left text-sm ${staff ? "bg-slate-900 text-white" : "bg-slate-100 text-ink"}`}>{m.text}</div>
                {m.attachment && (
                  <div className="mt-2 flex items-center gap-3 rounded-lg border border-line bg-white p-2.5 text-left">
                    <span className="grid size-9 place-items-center rounded bg-blue-50 text-blue-600"><FileImage className="size-4" /></span>
                    <div><p className="text-sm font-semibold text-ink">{m.attachment.name}</p><p className="text-xs text-muted">{m.attachment.size} · {m.attachment.type}</p></div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {closed ? (
        <p className="border-t border-line bg-slate-50 px-5 py-3 text-sm text-muted">
          Yêu cầu đã đóng lúc {ticket.resolution ? stamp(ticket.resolution.at, now) : stamp(ticket.updatedAt, now)}
          {ticket.resolution && <> · Kết quả: <b className="text-ink">{RESULT_LABEL[ticket.resolution.result]}</b></>}
        </p>
      ) : (
        <div className="space-y-3 border-t border-line p-4">
          {!canWrite && <Warn>{ticket.assignee ? `Yêu cầu đang do ${ticket.assignee.short} xử lý, bạn chỉ có thể xem.` : "Hãy bấm “Nhận xử lý” để bắt đầu phản hồi khách."}</Warn>}
          <div className="flex gap-1 text-sm">
            {([["reply", "Phản hồi khách"], ["note", "Ghi chú nội bộ"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setMode(k)} disabled={!canWrite}
                className={`rounded-lg px-3 py-1.5 font-semibold disabled:opacity-50 ${mode === k ? (k === "note" ? "bg-amber-100 text-amber-800" : "bg-slate-900 text-white") : "text-muted hover:bg-slate-100"}`}>{l}</button>
            ))}
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={!canWrite} maxLength={2000} rows={3}
            placeholder={mode === "note" ? "Ghi chú nội bộ, khách sẽ không thấy…" : "Nhập nội dung phản hồi…"}
            className={`w-full resize-none rounded-lg border p-3 text-sm outline-none focus:ring-2 disabled:bg-slate-50 ${mode === "note" ? "border-amber-200 bg-amber-50/50 focus:ring-amber-200" : "border-line focus:border-cta focus:ring-cta/20"}`} />
          {attach && <p className="flex items-center gap-2 text-xs text-muted"><Paperclip className="size-3.5" />tai-lieu-dinh-kem.png (1.2 MB) <button className="text-red-600" onClick={() => setAttach(false)}>Gỡ</button></p>}
          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-muted">
              <button disabled={!canWrite} onClick={() => setAttach(true)} className="rounded p-2 hover:bg-slate-100 disabled:opacity-40" title="Đính kèm"><Paperclip className="size-4" /></button>
              <button disabled={!canWrite} onClick={() => setText((v) => v + " 🙂")} className="rounded p-2 hover:bg-slate-100 disabled:opacity-40" title="Biểu tượng"><Smile className="size-4" /></button>
              <button disabled={!canWrite || mode === "note"} onClick={() => setQuick((v) => !v)} className="rounded p-2 hover:bg-slate-100 disabled:opacity-40" title="Trả lời nhanh"><Zap className="size-4" /></button>
              {quick && (
                <div className="absolute bottom-11 left-0 z-10 w-80 rounded-lg border border-line bg-white p-1 shadow-lg">
                  {QUICK.map((q) => <button key={q} onClick={() => { setText(q); setQuick(false) }} className="block w-full rounded px-3 py-2 text-left text-xs text-ink hover:bg-slate-50">{q}</button>)}
                </div>
              )}
            </div>
            <div className="flex items-center gap-4">
              {mode === "reply" && (
                <label className="flex items-center gap-2 text-xs text-muted">
                  <input type="checkbox" checked={wait} disabled={!canWrite} onChange={(e) => setWait(e.target.checked)} />Chuyển sang “Chờ khách phản hồi”
                </label>
              )}
              <button onClick={submit} disabled={!canWrite || pending || (!text.trim() && !attach)}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-cta px-5 text-sm font-semibold text-white disabled:opacity-50">
                <Send className="size-4" />{pending ? "Đang gửi…" : "Gửi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}