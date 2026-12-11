"use client"

import { useEffect, useState } from "react"
import { Check, Copy, X } from "lucide-react"
import { confirmTransfer, createVietQr, withdrawalErrorMessage } from "@/lib/api/admin-withdrawals-client"
import { money } from "./withdrawal-ui"

type Props = {
  id: string
  amount: number
  bankCode: string
  maskedAccount: string
  memo: string | null
  onPrepared: () => void // gọi sau khi tạo QR để tải lại chi tiết (lấy memo + trạng thái mới)
  onConfirmed: () => void
  onClose: () => void
}

export function VietQrDialog({ id, amount, bankCode, maskedAccount, memo, onPrepared, onConfirmed, onClose }: Props) {
  const [imgUrl, setImgUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [confirming, setConfirming] = useState(false) // hộp thoại xác nhận cuối
  const [pending, setPending] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    let url: string | null = null
    setLoading(true)
    setError("")
    createVietQr(id, ctrl.signal)
      .then((blob) => {
        if (ctrl.signal.aborted) return
        url = URL.createObjectURL(blob)
        setImgUrl(url)
        onPrepared()
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return
        setImgUrl(null) // không hiện QR cũ khi backend báo lỗi
        setError(withdrawalErrorMessage(e))
        onPrepared() // tải lại chi tiết để biết trạng thái hiện tại
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false))
    return () => {
      ctrl.abort()
      if (url) URL.revokeObjectURL(url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && !confirming && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose, pending, confirming])

  async function copyMemo() {
    if (!memo) return
    try {
      await navigator.clipboard.writeText(memo)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* trình duyệt không cho sao chép */
    }
  }

  async function doConfirm() {
    if (pending) return
    setPending(true)
    setError("")
    try {
      await confirmTransfer(id)
      onConfirmed()
    } catch (e) {
      setConfirming(false)
      setError(withdrawalErrorMessage(e))
      onPrepared() // tải lại trước khi cho thử lại
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => !pending && !confirming && onClose()}>
      <div
        role="dialog"
        aria-label="Mã VietQR chuyển khoản"
        className="relative w-full max-w-[640px] rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="font-bold text-ink">Mã VietQR chuyển khoản</h2>
          <button type="button" aria-label="Đóng" onClick={onClose} disabled={pending} className="rounded p-1 hover:bg-slate-100"><X className="size-4" /></button>
        </div>

        <div className="grid gap-5 p-5 sm:grid-cols-[240px_1fr]">
          <div className="grid aspect-square place-items-center rounded-xl border border-line bg-white p-2">
            {loading && <span className="text-xs text-muted">Đang tạo mã…</span>}
            {!loading && imgUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imgUrl} alt="Mã VietQR chuyển khoản" className="size-full object-contain" />
            )}
            {!loading && !imgUrl && <span className="px-3 text-center text-xs text-red-600">Không tạo được mã VietQR</span>}
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <p className="text-[11px] uppercase text-muted">Số tiền chuyển</p>
              <p className="text-2xl font-bold text-orange-600">{money(amount)}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><p className="uppercase text-muted">Ngân hàng thụ hưởng</p><p className="font-semibold text-ink">{bankCode}</p></div>
              <div><p className="uppercase text-muted">Tài khoản nhận</p><p className="font-mono font-semibold text-ink">{maskedAccount}</p></div>
            </div>
            <div>
              <p className="text-[11px] uppercase text-muted">Nội dung chuyển khoản</p>
              <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-line bg-slate-50 px-3 py-2">
                <span className="break-all font-semibold text-orange-700">{memo ?? "Đang cập nhật…"}</span>
                <button type="button" onClick={() => void copyMemo()} disabled={!memo} className="inline-flex shrink-0 items-center gap-1 rounded border border-line bg-white px-2 py-1 text-[11px] font-semibold disabled:opacity-50">
                  {copied ? <><Check className="size-3" />Đã chép</> : <><Copy className="size-3" />Sao chép</>}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-muted">Mã yêu cầu: {id}</p>
          </div>
        </div>

        <div className="mx-5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900">
          Quét mã bằng ứng dụng ngân hàng, kiểm tra lại người nhận, số tiền, nội dung rồi mới chuyển.
          Chỉ xác nhận sau khi ứng dụng ngân hàng báo chuyển khoản thành công và bạn đã kiểm tra giao dịch thực tế.
        </div>

        {error && <p role="alert" className="mx-5 mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 p-5">
          <button type="button" onClick={onClose} disabled={pending} className="h-10 rounded-lg border border-line px-5 text-sm font-semibold hover:bg-slate-50">Đóng</button>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={loading || !imgUrl || pending}
            className="h-10 rounded-lg bg-cta px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            Tôi đã chuyển khoản
          </button>
        </div>

        {confirming && (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-black/40 p-4">
            <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
              <h3 className="font-bold text-ink">Xác nhận đã chuyển khoản</h3>
              <p className="mt-2 text-sm text-muted">
                Xác nhận bạn đã chuyển đúng số tiền cho đúng tài khoản của yêu cầu này.
                Sau khi xác nhận, yêu cầu sẽ được đánh dấu thanh toán thành công.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setConfirming(false)} disabled={pending} className="h-9 rounded-lg border border-line px-4 text-sm font-semibold">Quay lại</button>
                <button type="button" onClick={() => void doConfirm()} disabled={pending} className="h-9 rounded-lg bg-cta px-4 text-sm font-semibold text-white disabled:opacity-50">
                  {pending ? "Đang xác nhận…" : "Xác nhận"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}