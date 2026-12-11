"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, QrCode } from "lucide-react"
import { getWithdrawal, withdrawalErrorMessage, type AdminWithdrawal } from "@/lib/api/admin-withdrawals-client"
import { StatusPill, fmtDateTime, money } from "./withdrawal-ui"
import { VietQrDialog } from "./vietqr-dialog"

export function WithdrawalDetail({ id }: { id: string }) {
  const [data, setData] = useState<AdminWithdrawal | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [qrOpen, setQrOpen] = useState(false)
  const [toast, setToast] = useState("")

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const d = await getWithdrawal(id, signal)
      if (!signal?.aborted) { setData(d); setError("") }
    } catch (e) {
      if (!signal?.aborted) setError(withdrawalErrorMessage(e))
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [id])

  useEffect(() => {
    const ctrl = new AbortController()
    void load(ctrl.signal)
    return () => ctrl.abort()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(""), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const w = data?.withdrawal
  const status = w?.status ?? ""
  const canPrepare = status === "AWAITING_ADMIN"
  const canContinue = status === "AWAITING_TRANSFER"

  // Mốc tiến trình lấy từ các mốc thời gian backend trả về, không tự suy đoán thêm
  const reached = status === "SUCCEEDED" ? 4 : status === "AWAITING_TRANSFER" ? 2 : status === "AWAITING_ADMIN" ? 1 : 1
  const steps = [
    { label: "Tạo yêu cầu", at: w?.requestedAt ?? null },
    { label: "Admin xử lý", at: data?.reviewedAt ?? null },
    { label: "Chuyển khoản", at: null },
    { label: "Hoàn tất giải ngân", at: w?.completedAt ?? null },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/withdrawals" aria-label="Về danh sách" className="grid size-9 place-items-center rounded-lg border border-line bg-white hover:bg-slate-50"><ArrowLeft className="size-4" /></Link>
        <h1 className="text-xl font-bold text-ink">{id}</h1>
        {w && <StatusPill status={w.status} />}
        {w && <span className="text-xs text-muted">Tạo lúc {fmtDateTime(w.requestedAt)}</span>}
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>
          <button type="button" onClick={() => void load()} className="font-semibold underline">Tải lại</button>
        </div>
      )}
      {toast && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{toast}</div>}
      {loading && !data && <p className="text-sm text-muted">Đang tải chi tiết…</p>}

      {data && w && (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_360px]">
          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="mb-4 font-bold text-ink">Thông tin yêu cầu rút tiền</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Kỹ thuật viên" value={`KTV #${data.technicianId}`} />
              <Field label="Số tiền yêu cầu rút" value={money(w.amount)} big />
              <Field label="Ngân hàng thụ hưởng" value={w.bankCode} />
              <Field label="Tài khoản nhận" value={w.maskedAccount} mono />
              <Field label="Thời gian tạo" value={fmtDateTime(w.requestedAt)} />
              <Field label="Admin xử lý lúc" value={fmtDateTime(data.reviewedAt)} />
              <Field label="Nội dung chuyển khoản" value={data.memo ?? "Chưa tạo"} />
              <Field label="Hoàn tất lúc" value={fmtDateTime(w.completedAt)} />
            </dl>
            <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-muted">
              Hệ thống chỉ hiển thị số tài khoản đã che theo quy chuẩn an toàn. Nếu thông tin không đủ để vận hành an toàn,
              hãy dừng xử lý và báo người phụ trách thay vì đoán người nhận.
            </p>
          </section>

          <aside className="space-y-4">
            <section className="rounded-xl border border-line bg-white p-5">
              <h2 className="mb-3 font-bold text-ink">Thao tác giải ngân</h2>
              {(canPrepare || canContinue) ? (
                <button
                  type="button"
                  onClick={() => setQrOpen(true)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-cta text-sm font-semibold text-white hover:opacity-90"
                >
                  <QrCode className="size-4" /> {canPrepare ? "Tạo mã VietQR" : "Tiếp tục xử lý (mở lại mã VietQR)"}
                </button>
              ) : (
                <p className="rounded-lg bg-slate-50 p-3 text-sm text-muted">
                  {status === "SUCCEEDED" ? "Yêu cầu đã được thanh toán thành công." : "Yêu cầu ở trạng thái này không có thao tác giải ngân."}
                </p>
              )}
              <p className="mt-3 text-[11px] text-muted">
                Hệ thống sẽ kiểm tra lại tài khoản, hạn mức, bảo hành và điều kiện khóa giao dịch trước khi tạo mã.
              </p>
              <Link href="/admin/withdrawals" className="mt-3 inline-block text-xs font-semibold text-muted hover:underline">← Quay lại danh sách</Link>
            </section>

            <section className="rounded-xl border border-line bg-white p-5">
              <h2 className="mb-3 font-bold text-ink">Tiến trình xử lý</h2>
              <ol className="space-y-3">
                {steps.map((s, i) => {
                  const done = i < reached
                  const current = i === reached - 1 && status !== "SUCCEEDED"
                  return (
                    <li key={s.label} className="flex items-start gap-3 text-sm">
                      <span className={`mt-0.5 size-3 shrink-0 rounded-full ${done ? (current ? "bg-orange-400" : "bg-emerald-500") : "bg-slate-200"}`} />
                      <div className="flex-1">
                        <p className={done ? "font-semibold text-ink" : "text-muted"}>{s.label}</p>
                        {s.at && <p className="text-[11px] text-muted">{fmtDateTime(s.at)}</p>}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          </aside>
        </div>
      )}

      {qrOpen && w && (
        <VietQrDialog
          id={id}
          amount={w.amount}
          bankCode={w.bankCode}
          maskedAccount={w.maskedAccount}
          memo={data?.memo ?? null}
          onPrepared={() => void load()}
          onConfirmed={() => {
            setQrOpen(false)
            setToast("Đã xác nhận chuyển khoản")
            void load()
          }}
          onClose={() => setQrOpen(false)}
        />
      )}
    </div>
  )
}

function Field({ label, value, big, mono }: { label: string; value: string; big?: boolean; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase text-muted">{label}</dt>
      <dd className={`mt-0.5 ${big ? "text-xl font-bold text-orange-600" : "font-semibold text-ink"} ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  )
}