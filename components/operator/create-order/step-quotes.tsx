"use client"

import { useCallback, useEffect, useState } from "react"
import { getOrderQuotes, repairOrderErrorMessage } from "@/lib/api/repair-orders-client"
import { actionErrorMessage, confirmAssignment, declineProposal } from "@/lib/api/repair-order-actions-client"
import { listOf } from "@/lib/operator/repair-order-mappers"
import { fmtDateTime, fmtRange } from "@/lib/operator/order-types"

/**
 * Bước 5: Chọn thợ. Thợ gửi báo giá, khách chọn qua điện thoại, nhân viên xác nhận thay khách
 * (confirm-assignment) hoặc ghi nhận khách từ chối (decline-proposal).
 */

type Raw = Record<string, unknown>
type Q = {
  id: number
  techId: number | null
  techName: string | null
  status: string
  min: number | null
  max: number | null
  warrantyDays: number | null
  note: string | null
  invitedAt: string | null
  respondedAt: string | null
  expiresAt: string | null
  /** quoteVersion gửi kèm confirm/decline. TODO: đối chiếu tên field với response báo giá. */
  version: string | null
}

const pick = (o: Raw, ...keys: string[]) => {
  for (const k of keys) if (o[k] != null && o[k] !== "") return o[k]
  return undefined
}
const num = (v: unknown) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v))
const str = (v: unknown) => (v == null || v === "" ? null : String(v))

function toQ(r: unknown): Q | null {
  if (!r || typeof r !== "object") return null
  const o = r as Raw
  const id = num(pick(o, "id", "quoteId", "quote_id"))
  if (id == null) return null
  return {
    id,
    techId: num(pick(o, "technicianId", "technician_id")),
    techName: str(pick(o, "technicianName", "technician_name", "technicianFullName", "fullName", "full_name")),
    status: (str(pick(o, "status")) ?? "").toUpperCase(),
    min: num(pick(o, "estimatedMinAmount", "estimated_min_amount", "minAmount")),
    max: num(pick(o, "estimatedMaxAmount", "estimated_max_amount", "maxAmount")),
    warrantyDays: num(pick(o, "warrantyDays", "warranty_days")),
    note: str(pick(o, "note")),
    invitedAt: str(pick(o, "invitedAt", "invited_at")),
    respondedAt: str(pick(o, "respondedAt", "responded_at")),
    expiresAt: str(pick(o, "expiresAt", "expires_at")),
    version: str(pick(o, "quoteVersion", "quote_version", "version", "updatedAt", "updated_at")),
  }
}

type View = "waiting" | "open" | "chosen" | "rejected" | "expired"

function viewOf(q: Q): View {
  if (/ACCEPT|SELECT|CHOSEN/.test(q.status)) return "chosen"
  if (/REJECT|DECLIN/.test(q.status)) return "rejected"
  if (/EXPIRE/.test(q.status)) return "expired"
  const answered = q.respondedAt != null || q.min != null || q.max != null
  return answered ? "open" : "waiting"
}

/** Số báo giá đã có thợ trả lời (chờ khách chọn hoặc đã chọn), để wizard tự sang bước chọn thợ. */
export function countAnsweredQuotes(data: unknown): number {
  return listOf(data)
    .map(toQ)
    .filter((x): x is Q => x !== null && (viewOf(x) === "open" || viewOf(x) === "chosen")).length
}

const LABEL: Record<View, string> = {
  waiting: "Đã mời, chờ thợ báo giá",
  open: "Chờ khách chọn",
  chosen: "Khách đã chọn",
  rejected: "Khách đã từ chối",
  expired: "Hết hạn",
}
const TONE: Record<View, string> = {
  waiting: "bg-slate-100 text-slate-600",
  open: "bg-violet-50 text-violet-700",
  chosen: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
  expired: "bg-slate-100 text-slate-500",
}

export function StepQuotes({ orderId, onDone }: { orderId: number; onDone: () => void }) {
  const [quotes, setQuotes] = useState<Q[]>([])
  const [raw, setRaw] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [busyId, setBusyId] = useState<number | null>(null)
  const [actionError, setActionError] = useState("")

  const load = useCallback(async () => {
    try {
      const data = await getOrderQuotes(orderId)
      setRaw(data)
      setQuotes(listOf(data).map(toQ).filter((q): q is Q => q !== null))
      setLoadError("")
    } catch (e) {
      setLoadError(repairOrderErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    void load()
    const t = setInterval(() => void load(), 5000)
    return () => clearInterval(t)
  }, [load])

  async function choose(q: Q) {
    if (!q.version) return setActionError("Báo giá thiếu phiên bản (quoteVersion), chưa thể xác nhận. Xem dữ liệu thô bên dưới để đối chiếu tên field.")
    const name = q.techName ?? (q.techId ? `KTV #${q.techId}` : `báo giá #${q.id}`)
    if (!window.confirm(`Khách đã đồng ý chọn ${name} qua điện thoại? Xác nhận gán thợ này cho đơn.`)) return
    setBusyId(q.id)
    setActionError("")
    try {
      await confirmAssignment(orderId, { proposalId: q.id, quoteVersion: q.version })
      onDone()
    } catch (e) {
      setActionError(actionErrorMessage(e))
      void load()
    } finally {
      setBusyId(null)
    }
  }

  async function decline(q: Q) {
    if (!q.version) return setActionError("Báo giá thiếu phiên bản (quoteVersion), chưa thể ghi nhận từ chối.")
    if (!window.confirm("Ghi nhận khách từ chối báo giá này?")) return
    setBusyId(q.id)
    setActionError("")
    try {
      await declineProposal(orderId, { proposalId: q.id, quoteVersion: q.version })
      await load()
    } catch (e) {
      setActionError(actionErrorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-ink">Báo giá của thợ</h2>
          <p className="mt-0.5 text-xs text-muted">
            Gọi điện cho khách để khách chọn báo giá phù hợp, rồi xác nhận chọn thợ thay khách.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="text-xs font-semibold text-cta hover:underline">
          Làm mới
        </button>
      </div>

      {loadError && <p role="alert" className="text-xs font-medium text-red-600">{loadError}</p>}
      {actionError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-600">{actionError}</p>}

      {loading && quotes.length === 0 && <p className="py-6 text-center text-sm text-muted">Đang tải báo giá…</p>}
      {!loading && !loadError && quotes.length === 0 && (
        <p className="rounded-lg bg-field/60 p-6 text-center text-sm text-muted">
          Chưa có thợ nào gửi báo giá. Trang tự làm mới mỗi 5 giây. Bạn có thể bấm “Thoát, theo dõi sau” và xem lại đơn khi có thợ.
        </p>
      )}

      <ul className="space-y-3">
        {quotes.map((q) => {
          const v = viewOf(q)
          const busy = busyId === q.id
          return (
            <li key={q.id} className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-ink">{q.techName ?? (q.techId ? `KTV #${q.techId}` : `Báo giá #${q.id}`)}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TONE[v]}`}>{LABEL[v]}</span>
                  </div>
                  {v !== "waiting" && (
                    <div className="mt-1.5 text-sm font-bold text-cta">{fmtRange(q.min, q.max)}</div>
                  )}
                  <div className="mt-1 text-[11px] text-muted">
                    {q.warrantyDays != null ? `Bảo hành ${q.warrantyDays} ngày · ` : ""}
                    {q.respondedAt ? `Báo giá lúc ${fmtDateTime(q.respondedAt)}` : q.invitedAt ? `Mời lúc ${fmtDateTime(q.invitedAt)}` : ""}
                    {q.expiresAt ? ` · Hết hạn ${fmtDateTime(q.expiresAt)}` : ""}
                  </div>
                  {q.note && <p className="mt-2 rounded-lg bg-field/60 px-3 py-2 text-xs text-body">{q.note}</p>}
                </div>

                {v === "open" && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => void decline(q)}
                      disabled={busy}
                      className="h-10 rounded-lg border border-line bg-white px-4 text-xs font-semibold text-ink hover:bg-field disabled:opacity-50"
                    >
                      Khách từ chối
                    </button>
                    <button
                      type="button"
                      onClick={() => void choose(q)}
                      disabled={busy}
                      className="h-10 rounded-lg bg-cta px-4 text-xs font-semibold text-white hover:brightness-95 disabled:opacity-50"
                    >
                      {busy ? "Đang xử lý…" : "Khách chọn thợ này"}
                    </button>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {process.env.NODE_ENV !== "production" && (
        <details className="text-[11px] text-muted">
          <summary className="cursor-pointer font-semibold">Dữ liệu thô báo giá (để đối chiếu tên field)</summary>
          <pre className="mt-1 max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 text-[10px] text-slate-100">
            {JSON.stringify(raw, null, 2)}
          </pre>
        </details>
      )}
    </section>
  )
}