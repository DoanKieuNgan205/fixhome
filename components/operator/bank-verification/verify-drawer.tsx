"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { AlertCircle, X } from "lucide-react"
import { bankErrorMessage, verifyAccount, type PendingAccount } from "@/lib/api/bank-verification-client"
import { ActionError } from "@/lib/api/repair-order-actions-client"

type Props = {
  account: PendingAccount
  onClose: () => void
  onVerified: (maskedAccount: string | null) => void
  onReload: () => void
}

const DEFAULT_NOTE = "Đã đối chiếu theo quy trình vận hành"

export function VerifyDrawer({ account, onClose, onVerified, onReload }: Props) {
  // Số tài khoản và tên chủ tài khoản phải do nhân viên nhập lại, không điền sẵn
  const [bankCode, setBankCode] = useState(account.bankCode)
  const [source, setSource] = useState("MANUAL_REVIEW")
  const [accountNumber, setAccountNumber] = useState("")
  const [holder, setHolder] = useState("")
  const [evidence, setEvidence] = useState(DEFAULT_NOTE)
  const [okName, setOkName] = useState(false)
  const [okProof, setOkProof] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [detail, setDetail] = useState("")
  const [mismatch, setMismatch] = useState(false)

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && !pending && onClose()
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose, pending])

  const valid =
    !!bankCode.trim() && !!accountNumber.trim() && !!holder.trim() && !!source && okName && okProof && !pending

  async function submit() {
    if (!valid) return
    setPending(true)
    setError("")
    setDetail("")
    setMismatch(false)
    try {
      const r = await verifyAccount(account.technicianId, account.id, {
        bankCode: bankCode.trim(),
        accountNumber: accountNumber.trim(),
        accountHolder: holder.trim(),
        source,
        evidence: evidence.trim(),
      })
      if (r.verified) {
        onVerified(r.maskedAccount)
      } else {
        // Chỉ backend quyết định trạng thái: chưa verified thì không báo thành công
        setError("Backend chưa đánh dấu tài khoản này là đã xác thực. Hãy tải lại danh sách để kiểm tra.")
        onReload()
      }
    } catch (e) {
      if (e instanceof ActionError && [400, 409, 422].includes(e.status)) {
        setMismatch(true)
        setError("Thông tin không khớp bản ghi, chưa xác thực.")
        if (e.message && !/^(VALIDATION|CONFLICT|NOT_FOUND)$/.test(e.message)) setDetail(e.message)
      } else {
        setError(bankErrorMessage(e))
      }
    } finally {
      setPending(false)
    }
  }

  const field = (bad: boolean) =>
    `h-10 w-full rounded-lg border px-3 text-sm outline-none focus:border-orange-400 ${bad ? "border-red-400" : "border-slate-200"}`
  const label = "mb-1 block text-xs font-semibold text-slate-600"

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/30" onClick={() => !pending && onClose()} />
      <aside role="dialog" aria-label="Kiểm tra tài khoản ngân hàng" className="absolute right-0 top-0 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="font-bold text-slate-900">Kiểm tra tài khoản ngân hàng</h2>
          <button type="button" aria-label="Đóng" onClick={onClose} disabled={pending} className="rounded p-1 hover:bg-slate-100"><X className="size-4" /></button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {error && (
            <div role="alert" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>{error}{detail && <p className="mt-0.5 text-xs opacity-80">{detail}</p>}</div>
            </div>
          )}

          <section>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Kỹ thuật viên</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-sm font-semibold text-orange-600">KTV #{account.technicianId}</span>
              <Link href={`/operator/technicians/${encodeURIComponent(account.technicianId)}`} className="shrink-0 text-xs font-semibold text-orange-600 hover:underline">
                Xem hồ sơ KTV
              </Link>
            </div>
          </section>

          <section>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Thông tin tài khoản đã khai</p>
            <dl className="mt-2 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-slate-500">Ngân hàng</dt><dd className="font-semibold text-slate-900">{account.bankName || account.bankCode}</dd></div>
              <div><dt className="text-xs text-slate-500">Tên chủ tài khoản</dt><dd className="font-semibold text-slate-900">{account.declaredHolder || "—"}</dd></div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Số tài khoản</dt>
                <dd className="font-mono text-base font-bold text-slate-900">{account.fullAccountNumber || account.maskedAccount}</dd>
                <p className="mt-0.5 text-[11px] text-orange-600">Không sao chép số này vào nơi khác.</p>
              </div>
            </dl>
          </section>

          <section>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Nhập lại để đối chiếu</p>
            <div className="mt-2 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className={label} htmlFor="bv-bank">Mã ngân hàng</label><input id="bv-bank" value={bankCode} onChange={(e) => setBankCode(e.target.value)} className={field(false)} /></div>
                <div>
                  <label className={label} htmlFor="bv-source">Nguồn đối chiếu</label>
                  <select id="bv-source" value={source} onChange={(e) => setSource(e.target.value)} className={field(false)}>
                    <option value="MANUAL_REVIEW">Đối chiếu thủ công</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={label} htmlFor="bv-acc">Số tài khoản</label>
                <input id="bv-acc" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="Nhập lại số tài khoản…" className={field(mismatch)} />
              </div>
              <div>
                <label className={label} htmlFor="bv-holder">Tên chủ tài khoản</label>
                <input id="bv-holder" value={holder} onChange={(e) => setHolder(e.target.value)} autoComplete="off" placeholder="Nhập lại tên chủ tài khoản…" className={field(mismatch)} />
              </div>
              <div>
                <label className={label} htmlFor="bv-note">Ghi chú đối chiếu (tùy chọn)</label>
                <textarea id="bv-note" value={evidence} onChange={(e) => setEvidence(e.target.value)} rows={3} maxLength={500} className="w-full resize-none rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-orange-400" />
              </div>
              <p className="text-[11px] text-slate-500">Hệ thống chỉ so khớp với thông tin đã lưu, không tự kết nối ngân hàng.</p>
            </div>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
            <label className="flex items-start gap-2"><input type="checkbox" checked={okName} onChange={(e) => setOkName(e.target.checked)} className="mt-0.5" /> Tên chủ tài khoản khớp tên trên CCCD</label>
            <label className="flex items-start gap-2"><input type="checkbox" checked={okProof} onChange={(e) => setOkProof(e.target.checked)} className="mt-0.5" /> Đã đối chiếu số tài khoản với chứng từ KTV cung cấp</label>
          </section>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 p-4">
          <button type="button" onClick={onClose} disabled={pending} className="h-10 rounded-lg border border-slate-200 px-5 text-sm font-semibold text-slate-700">Đóng</button>
          <button type="button" onClick={() => void submit()} disabled={!valid} className="h-10 rounded-lg bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? "Đang xác thực…" : "Xác thực"}
          </button>
        </div>
      </aside>
    </div>
  )
}