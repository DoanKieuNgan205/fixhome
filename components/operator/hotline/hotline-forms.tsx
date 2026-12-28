"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  CalendarCheck, CheckCircle2, Headset, Loader2, MessageSquareWarning, Search, ShieldPlus, X,
} from "lucide-react"

const input =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:bg-field"
const btnPrimary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-cta px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
const btnGhost =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink transition hover:bg-field disabled:opacity-60"

type Obj = Record<string, unknown>

async function call(url: string, body?: unknown) {
  const res = await fetch(url, body === undefined ? { cache: "no-store" } : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.message ?? data?.error ?? `Lỗi ${res.status}`)
  return data as Obj | null
}

const unwrap = (json: Obj | null): Obj => {
  const j = json ?? {}
  const inner = (j.data ?? j.request) as Obj | undefined
  return inner && typeof inner === "object" ? inner : j
}
const fmt = (v: unknown) => {
  if (typeof v !== "string" || !v) return "Chưa có"
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString("vi-VN")
}

// Báo cho danh sách yêu cầu bảo hành tự tải lại
const notifyChanged = () => window.dispatchEvent(new Event("warranty:changed"))

function Modal({ title, subtitle, icon, busy, onClose, children }: {
  title: string; subtitle: string; icon: React.ReactNode; busy: boolean
  onClose: () => void; children: React.ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [busy, onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose() }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-start gap-3 border-b border-line p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600">{icon}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
          </div>
          <button
            type="button" onClick={onClose} disabled={busy} aria-label="Đóng"
            className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-field disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  )
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </p>
  )
}

function Success({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="space-y-4 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 className="size-6" />
      </span>
      <p role="status" className="text-sm font-medium text-ink">{text}</p>
      <button type="button" onClick={onClose} className={`${btnPrimary} w-full`}>Đóng</button>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  )
}

/* ───────── Tạo yêu cầu bảo hành ───────── */

function CreateWarrantyDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [orderId, setOrderId] = useState("")
  const [issue, setIssue] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [doneText, setDoneText] = useState("")

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (issue.trim().length < 5) { setError("Mô tả lỗi cần ít nhất 5 ký tự."); return }
    setBusy(true); setError("")
    try {
      const res = await call(`/api/operator/warranty-requests/hotline/repair-orders/${encodeURIComponent(orderId)}`, {
        issue_description: issue.trim(),
        media_ids: [],
      })
      const id = unwrap(res).id
      setDoneText(typeof id === "number" ? `Đã tạo yêu cầu bảo hành #${id}.` : "Đã tạo yêu cầu bảo hành.")
      router.refresh()
      notifyChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không gửi được.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Tạo yêu cầu bảo hành" subtitle="Ghi nhận thay khách khi khách gọi hotline"
      icon={<ShieldPlus className="size-5" />} busy={busy} onClose={onClose}
    >
      {doneText ? <Success text={doneText} onClose={onClose} /> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="ID đơn sửa chữa gốc" hint="Đơn phải đã hoàn tất và còn hạn bảo hành.">
            <input
              value={orderId} onChange={(e) => setOrderId(e.target.value)}
              type="number" min={1} required placeholder="Ví dụ: 52" className={input} disabled={busy}
            />
          </Field>
          <Field label="Mô tả lỗi khách báo">
            <textarea
              value={issue} onChange={(e) => setIssue(e.target.value)}
              required rows={4} maxLength={1000} placeholder="Ví dụ: Máy giặt bị rò nước ở cạnh dưới sau khi sửa."
              className={input} disabled={busy}
            />
            <span className="block text-right text-xs text-muted">{issue.length}/1000</span>
          </Field>
          <ErrorBox message={error} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>Hủy</button>
            <button disabled={busy} className={btnPrimary}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              {busy ? "Đang gửi" : "Tạo yêu cầu"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

/* ───────── Xác nhận lịch bảo hành ───────── */

type Found = { id: string; issue: string; status: string; scheduledAt: unknown; confirmedAt: unknown; version: number | null }

export function ConfirmScheduleDialog({ onClose, initialId = "" }: { onClose: () => void; initialId?: string }) {
  const router = useRouter()
  const [id, setId] = useState(initialId)
  const [found, setFound] = useState<Found | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  async function doLookup(value: string) {
    setBusy(true); setError(""); setFound(null)
    try {
      const o = unwrap(await call(`/api/operator/warranty-requests/${encodeURIComponent(value)}`))
      const version = o.schedule_version ?? o.scheduleVersion
      setFound({
        id: value,
        issue: String(o.issue_description ?? o.issueDescription ?? ""),
        status: String(o.status ?? ""),
        scheduledAt: o.scheduled_at ?? o.scheduledAt,
        confirmedAt: o.customer_confirmed_at ?? o.customerConfirmedAt,
        version: typeof version === "number" ? version : null,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tra cứu được.")
    } finally {
      setBusy(false)
    }
  }

  function lookup(e: React.FormEvent) {
    e.preventDefault()
    void doLookup(id)
  }

  useEffect(() => {
    if (initialId) void doLookup(initialId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function confirm() {
    if (!found) return
    if (found.version === null) { setError("Không đọc được phiên bản lịch của yêu cầu này."); return }
    setBusy(true); setError("")
    try {
      await call(`/api/operator/warranty-requests/hotline/${encodeURIComponent(found.id)}/confirm-schedule`, {
        schedule_version: found.version,
      })
      setDone(true)
      router.refresh()
      notifyChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không xác nhận được.")
    } finally {
      setBusy(false)
    }
  }

  const alreadyConfirmed = Boolean(found?.confirmedAt)

  return (
    <Modal
      title="Xác nhận lịch bảo hành" subtitle="Khách đồng ý lịch hẹn qua hotline"
      icon={<CalendarCheck className="size-5" />} busy={busy} onClose={onClose}
    >
      {done ? <Success text={`Đã xác nhận lịch cho yêu cầu #${found?.id}.`} onClose={onClose} /> : (
        <div className="space-y-4">
          {!initialId && (
            <form onSubmit={lookup} className="flex items-end gap-2">
              <div className="flex-1">
                <Field label="ID yêu cầu bảo hành">
                  <input
                    value={id} onChange={(e) => { setId(e.target.value); setFound(null); setError("") }}
                    type="number" min={1} required placeholder="Ví dụ: 7" className={input} disabled={busy}
                  />
                </Field>
              </div>
              <button disabled={busy || !id} className={btnGhost}>
                {busy && !found ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                Tra cứu
              </button>
            </form>
          )}

          {busy && !found && initialId && (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" /> Đang tải thông tin yêu cầu
            </p>
          )}

          {found && (
            <div className="space-y-2 rounded-xl border border-line bg-field/60 p-4 text-sm">
              <Row label="Mã yêu cầu" value={`#${found.id}`} />
              <Row label="Mô tả lỗi" value={found.issue || "Chưa có"} />
              <Row label="Trạng thái" value={found.status || "Chưa có"} />
              <Row label="Giờ hẹn" value={fmt(found.scheduledAt)} />
              <Row label="Khách xác nhận lúc" value={fmt(found.confirmedAt)} />
            </div>
          )}

          {alreadyConfirmed && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              Khách đã xác nhận lịch này rồi, không cần xác nhận lại.
            </p>
          )}

          <ErrorBox message={error} />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>Hủy</button>
            <button type="button" onClick={confirm} disabled={busy || !found || alreadyConfirmed} className={btnPrimary}>
              {busy && found && <Loader2 className="size-4 animate-spin" />}
              Xác nhận lịch
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

/* ───────── Khiếu nại qua hotline ───────── */

function ComplaintDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [orderId, setOrderId] = useState("")
  const [type, setType] = useState("PRICE_TRANSPARENCY")
  const [content, setContent] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [doneText, setDoneText] = useState("")

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (content.trim().length < 5) { setError("Nội dung khiếu nại cần ít nhất 5 ký tự."); return }
    setBusy(true); setError("")
    try {
      const res = await call("/api/operator/complaints/hotline", {
        order_id: Number(orderId),
        complaint_type: type,
        content: content.trim(),
        media_ids: [],
      })
      const o = unwrap(res)
      setDoneText(typeof o.id === "number" ? `Đã ghi nhận khiếu nại #${o.id}.` : "Đã ghi nhận khiếu nại.")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không gửi được.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Ghi nhận khiếu nại" subtitle="Ghi nhận thay khách khi khách gọi hotline"
      icon={<MessageSquareWarning className="size-5" />} busy={busy} onClose={onClose}
    >
      {doneText ? <Success text={doneText} onClose={onClose} /> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="ID đơn sửa chữa">
            <input
              value={orderId} onChange={(e) => setOrderId(e.target.value)}
              type="number" min={1} required placeholder="Ví dụ: 52" className={input} disabled={busy}
            />
          </Field>
          <Field label="Loại khiếu nại">
            <select value={type} onChange={(e) => setType(e.target.value)} className={input} disabled={busy}>
              <option value="PRICE_TRANSPARENCY">Minh bạch giá</option>
            </select>
          </Field>
          <Field label="Nội dung khiếu nại">
            <textarea
              value={content} onChange={(e) => setContent(e.target.value)}
              required rows={4} maxLength={2000} placeholder="Mô tả sự việc khách phản ánh"
              className={input} disabled={busy}
            />
            <span className="block text-right text-xs text-muted">{content.length}/2000</span>
          </Field>
          <ErrorBox message={error} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>Hủy</button>
            <button disabled={busy} className={btnPrimary}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              {busy ? "Đang gửi" : "Ghi nhận"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

/* ───────── Thanh thao tác ───────── */

function Bar({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-orange-50 text-orange-600">
          <Headset className="size-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p className="text-xs text-muted">{desc}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  )
}

export function HotlineWarranty() {
  const [open, setOpen] = useState<"create" | "confirm" | null>(null)
  const close = () => setOpen(null)
  return (
    <>
      <Bar title="Thao tác qua hotline" desc="Ghi nhận thay khách khi khách gọi điện">
        <button type="button" onClick={() => setOpen("create")} className={btnPrimary}>
          <ShieldPlus className="size-4" /> Tạo yêu cầu bảo hành
        </button>
        <button type="button" onClick={() => setOpen("confirm")} className={btnGhost}>
          <CalendarCheck className="size-4" /> Xác nhận lịch
        </button>
      </Bar>
      {open === "create" && <CreateWarrantyDialog onClose={close} />}
      {open === "confirm" && <ConfirmScheduleDialog onClose={close} />}
    </>
  )
}

export function HotlineComplaint() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Bar title="Khiếu nại qua hotline" desc="Ghi nhận khiếu nại thay khách khi khách gọi điện">
        <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
          <MessageSquareWarning className="size-4" /> Ghi nhận khiếu nại
        </button>
      </Bar>
      {open && <ComplaintDialog onClose={() => setOpen(false)} />}
    </>
  )
}