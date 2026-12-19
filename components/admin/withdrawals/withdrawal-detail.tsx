"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  ArrowLeft, Banknote, CalendarClock, Check, Hash, Info, Landmark, MessageCircle, QrCode, ShieldAlert, UserCheck,
} from "lucide-react"
import {
  QrError, confirmTransferred, createVietQr, fmtDateTime, fmtVnd, getWithdrawal,
  type Withdrawal,
} from "@/lib/admin/withdrawals"
import { KtvAvatar, StatusPill } from "./withdrawal-ui"
import { QrErrorDialog, VietQrDialog } from "./vietqr-dialog"
import { ConfirmTransferDialog } from "./confirm-transfer-dialog"

export function WithdrawalDetail({ code }: { code: string }) {
  const [w, setW] = useState<Withdrawal | null | undefined>(undefined) // undefined = đang tải, null = không tồn tại
  const [loadError, setLoadError] = useState("")
  const [busy, setBusy] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [qrUrl, setQrUrl] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [err, setErr] = useState<{ code: string; message: string } | null>(null)
  const [actionError, setActionError] = useState("")
  const [notice, setNotice] = useState("")
  const qrRef = useRef<string | null>(null)

  // Thay hoặc thu hồi URL ảnh QR để không rò bộ nhớ
  const replaceQr = useCallback((url: string | null) => {
    if (qrRef.current) URL.revokeObjectURL(qrRef.current)
    qrRef.current = url
    setQrUrl(url)
  }, [])
  useEffect(() => () => { if (qrRef.current) URL.revokeObjectURL(qrRef.current) }, [])

  const load = useCallback(async () => {
    try {
      setW(await getWithdrawal(code))
      setLoadError("")
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Không tải được chi tiết yêu cầu.")
    }
  }, [code])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(""), 4000)
    return () => clearTimeout(t)
  }, [notice])

  if (w === undefined) {
    return loadError ? (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-red-600">{loadError}</p>
        <button type="button" onClick={() => void load()} className="text-sm font-semibold text-orange-600">Tải lại</button>
        <div><Link href="/admin/withdrawals" className="text-sm font-semibold text-slate-600">← Về danh sách</Link></div>
      </div>
    ) : (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
        <div className="h-56 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    )
  }
  if (w === null) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Không tìm thấy yêu cầu {code}.</p>
        <Link href="/admin/withdrawals" className="text-sm font-semibold text-orange-600">← Về danh sách</Link>
      </div>
    )
  }

  const steps = [
    { label: "KTV gửi yêu cầu", done: true, at: w.createdAt },
    { label: "Admin xử lý", done: w.status === "awaiting_transfer" || w.status === "completed", at: w.reviewedAt },
    { label: "Chuyển khoản", done: w.status === "completed", at: null as string | null },
    { label: "Hoàn tất", done: w.status === "completed", at: w.completedAt },
  ]
  const doneCount = steps.filter((s) => s.done).length
  const canAct = w.status === "pending_admin" || w.status === "awaiting_transfer"

  // Gọi lần đầu: backend kiểm tra điều kiện và chuyển sang AWAITING_TRANSFER. Gọi lại: mở lại QR cho cùng admin.
  async function makeQr() {
    setBusy(true)
    setActionError("")
    try {
      const r = await createVietQr(code)
      setW(r.withdrawal)
      replaceQr(r.qrUrl)
      setQrOpen(true)
    } catch (e) {
      replaceQr(null)
      setQrOpen(false)
      setErr(e instanceof QrError ? { code: e.code, message: e.message } : { code: "UNKNOWN", message: "Có lỗi không xác định." })
      void load() // tải lại để biết trạng thái hiện tại, không hiện QR cũ
    } finally {
      setBusy(false)
    }
  }

  async function done() {
    setBusy(true)
    setActionError("")
    try {
      const next = await confirmTransferred(code)
      setW(next)
      setConfirmOpen(false)
      setQrOpen(false)
      replaceQr(null)
      setNotice("Đã xác nhận chuyển khoản")
    } catch (e) {
      setConfirmOpen(false)
      setActionError(e instanceof Error ? e.message : "Có lỗi xảy ra.")
      void load() // tải lại trước khi cho thử lại, không tự đoán trạng thái
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/withdrawals" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-slate-900">
          <ArrowLeft className="size-4" /> Rút tiền KTV
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Yêu cầu #{w.code}</h1>
          <StatusPill status={w.status} raw={w.rawStatus} />
          <span className="text-xs text-slate-400">Tạo lúc {fmtDateTime(w.createdAt)}</span>
        </div>
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          <Check className="size-4" /> {notice}
        </p>
      )}
      {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>}
      {loadError && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{loadError}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-br from-orange-50 via-white to-white p-6">
              <div className="flex items-center gap-3">
                <KtvAvatar id={w.ktvId} size={52} />
                <div>
                  <div className="font-semibold text-slate-900">KTV #{w.ktvId}</div>
                  <div className="text-xs text-slate-500">Yêu cầu rút ví</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Số tiền rút</div>
                <div className="text-3xl font-extrabold tracking-tight text-orange-600">{fmtVnd(w.amount)}</div>
              </div>
            </div>
            <dl className="grid gap-px border-t border-slate-100 bg-slate-100 sm:grid-cols-2">
              <Field icon={<Landmark className="size-4" />} k="Ngân hàng" v={w.bank} />
              <Field icon={<Hash className="size-4" />} k="Số tài khoản nhận" v={w.accountMasked} mono />
              <Field icon={<CalendarClock className="size-4" />} k="Thời gian tạo" v={fmtDateTime(w.createdAt)} />
              <Field icon={<UserCheck className="size-4" />} k="Admin xử lý lúc" v={fmtDateTime(w.reviewedAt)} />
              <Field icon={<Banknote className="size-4" />} k="Nội dung chuyển khoản" v={w.transferContent ?? "Chưa tạo"} mono wide />
            </dl>
            <p className="border-t border-slate-100 bg-slate-50/60 px-6 py-3 text-xs text-slate-500">
              Hệ thống chỉ hiển thị số tài khoản đã che theo quy chuẩn an toàn. Nếu thông tin không đủ để vận hành an toàn,
              hãy dừng xử lý và báo người phụ trách thay vì đoán người nhận.
            </p>
          </section>

          {canAct && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Kiểm tra trước khi chuyển</h2>
              <p className="mt-2 flex gap-2.5 text-sm text-slate-600">
                <Info className="mt-0.5 size-4 shrink-0 text-blue-500" />
                Khi bạn bấm “Tạo mã VietQR”, hệ thống sẽ kiểm tra lại tài khoản ngân hàng đã xác thực, hạn mức, bảo hành
                và các điều kiện khóa giao dịch. Nếu có mục không đạt, hệ thống sẽ báo lỗi và không tạo mã.
              </p>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Xử lý</h2>
            <div className="mt-4">
              {canAct && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void makeQr()}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition hover:from-orange-600 hover:to-orange-600 disabled:opacity-60"
                >
                  <QrCode className="size-4" />
                  {busy ? "Đang tạo…" : w.status === "pending_admin" ? "Tạo mã VietQR" : "Mở lại mã VietQR"}
                </button>
              )}
              {w.status === "completed" && (
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                  <Check className="size-4" /> Đã chuyển khoản thành công.
                </p>
              )}
              {w.status === "other" && (
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  Trạng thái “{w.rawStatus || "không rõ"}” không có thao tác giải ngân.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-bold text-slate-900">Tiến trình</h2>
              <span className="text-xs font-medium text-slate-500">{doneCount}/4 hoàn tất</span>
            </div>
            <ol className="mt-5">
              {steps.map((s, i) => {
                const last = i === steps.length - 1
                const prevDone = i === 0 || steps[i - 1].done
                const current = !s.done && prevDone && w.status !== "other"
                return (
                  <li key={s.label} className="relative flex gap-3 pb-6 last:pb-0">
                    {!last && (
                      <span className={`absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5 ${steps[i + 1].done ? "bg-emerald-400" : "bg-slate-200"}`} />
                    )}
                    <span
                      className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full text-white ${
                        s.done ? "bg-emerald-500" : current ? "bg-orange-500 ring-4 ring-orange-100" : "bg-slate-200"
                      }`}
                    >
                      {s.done && <Check className="size-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className={`text-sm ${s.done || current ? "font-semibold text-slate-900" : "text-slate-400"}`}>{s.label}</p>
                      {s.at && <p className="text-[11px] text-slate-500">{fmtDateTime(s.at)}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>

          <div className="flex gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-slate-400" />
            Chỉ chuyển khoản đúng số tài khoản, số tiền và nội dung hiển thị. Không chuyển theo yêu cầu qua tin nhắn bên ngoài hệ thống.
          </div>

          {/* TODO: nối chat khi có API */}
          <button type="button" disabled title="Chưa có API" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-400">
            <MessageCircle className="size-4" /> Chat Kiểm soát viên
          </button>
        </aside>
      </div>

      {qrOpen && qrUrl && w.status === "awaiting_transfer" && (
        <VietQrDialog w={w} qrUrl={qrUrl} busy={busy} onClose={() => { setQrOpen(false); replaceQr(null) }} onConfirm={() => setConfirmOpen(true)} />
      )}
      {confirmOpen && w.status === "awaiting_transfer" && (
        <ConfirmTransferDialog w={w} busy={busy} onClose={() => setConfirmOpen(false)} onConfirm={() => void done()} />
      )}
      {err && (
        <QrErrorDialog
          w={w}
          code={err.code}
          message={err.message}
          onClose={() => setErr(null)}
          onReload={() => { setErr(null); void load() }}
        />
      )}
    </div>
  )
}

function Field({
  icon, k, v, mono, wide,
}: { icon: React.ReactNode; k: string; v: string; mono?: boolean; wide?: boolean }) {
  return (
    <div className={`bg-white p-4 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {icon} {k}
      </dt>
      <dd className={`mt-1 break-all text-sm font-semibold text-slate-900 ${mono ? "font-mono" : ""}`}>{v}</dd>
    </div>
  )
}