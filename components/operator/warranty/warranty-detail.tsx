"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, Check, ExternalLink, MapPin, UserPlus, Wallet } from "lucide-react"
import { getPayout, getWarranty, warrantyErrorMessage, type Payout, type Warranty } from "@/lib/api/warranty-client"
import { loadOrderInfo, type OrderInfo } from "@/lib/operator/warranty-order-info"
import { Avatar, DaysPill, StagePill, fmtDate, fmtDateTime, money } from "./warranty-ui"
import { AssignDialog, PayoutConfirmDialog, ReasonDialog } from "./warranty-dialogs"

type Dlg = null | "assign" | "reject" | "cancel" | "payout"

export function WarrantyDetail({ id }: { id: string }) {
  const [w, setW] = useState<Warranty | null | undefined>(undefined) // undefined = đang tải, null = không có
  const [payout, setPayout] = useState<Payout | null | undefined>(undefined)
  const [info, setInfo] = useState<OrderInfo | null | undefined>(undefined) // undefined = đang tải
  const [error, setError] = useState("")
  const [dlg, setDlg] = useState<Dlg>(null)
  const [notice, setNotice] = useState("")

  const load = useCallback(async () => {
    try {
      setW(await getWarranty(id))
      setError("")
    } catch (e) {
      setError(warrantyErrorMessage(e))
    }
    try {
      setPayout(await getPayout(id))
    } catch {
      setPayout(null) // chưa có khoản thanh toán hoặc chưa tải được
    }
  }, [id])

  useEffect(() => { void load() }, [load])

  // Thông tin khách, KTV, tổng tiền lấy từ đơn gốc
  const orderId = w?.orderId ?? null
  useEffect(() => {
    if (!orderId) return
    let alive = true
    setInfo(undefined)
    void loadOrderInfo(orderId).then((i) => alive && setInfo(i))
    return () => { alive = false }
  }, [orderId])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(""), 4000)
    return () => clearTimeout(t)
  }, [notice])

  if (w === undefined) {
    return error ? (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-red-600">{error}</p>
        <button type="button" onClick={() => void load()} className="text-sm font-semibold text-orange-600">Tải lại</button>
      </div>
    ) : (
      <div className="space-y-4">
        <div className="h-8 w-72 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
        <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    )
  }
  if (w === null) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Không tìm thấy yêu cầu bảo hành {id}.</p>
        <Link href="/operator/warranty" className="text-sm font-semibold text-orange-600">← Về danh sách</Link>
      </div>
    )
  }

  const code = `#${w.code.replace(/^#/, "")}`
  const open = w.stage === "waiting" || w.stage === "processing" || w.stage === "other"
  const done = (msg: string) => { setDlg(null); setNotice(msg); void load() }

  const customerName = info?.customer ?? (w.customerName || null)
  const customerPhone = w.customerPhone || info?.phone || ""
  const techId = w.originalTechId
  const techName = w.originalTechName ?? info?.techName ?? null
  const workingTechId = w.replacementTechId ?? w.originalTechId
  const loadingInfo = !!w.orderId && info === undefined

  return (
    <div className="space-y-5">
      <div>
        <nav className="text-xs text-slate-500">Bảo hành / Yêu cầu bảo hành / {code}</nav>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Chi tiết yêu cầu bảo hành</h1>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/operator/warranty" aria-label="Về danh sách" className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><ArrowLeft className="size-4" /></Link>
          <h2 className="text-lg font-bold text-slate-900">{code}</h2>
          <StagePill stage={w.stage} raw={w.rawStatus} />
          {w.daysLeft !== null && <DaysPill days={w.daysLeft} />}
          <span className="text-xs text-slate-400">Tạo lúc {fmtDateTime(w.createdAt)}</span>
        </div>
        {open && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setDlg("reject")} className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Từ chối bảo hành</button>
            <button type="button" onClick={() => setDlg("cancel")} className="h-9 rounded-lg px-3 text-sm font-semibold text-red-600 hover:bg-red-50">Hủy yêu cầu</button>
          </div>
        )}
      </div>

      {notice && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"><Check className="size-4" /> {notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Nội dung yêu cầu</h3>
            <div className="flex items-center gap-3">
              {loadingInfo ? (
                <>
                  <div className="size-10 animate-pulse rounded-full bg-slate-100" />
                  <div className="space-y-1.5"><div className="h-4 w-32 animate-pulse rounded bg-slate-100" /><div className="h-3 w-24 animate-pulse rounded bg-slate-100" /></div>
                </>
              ) : (
                <>
                  <Avatar name={customerName} size={40} />
                  <div>
                    <div className="font-semibold text-slate-900">{customerName ?? "Khách hàng"}</div>
                    <div className="text-xs text-slate-500">{customerPhone || "Chưa có số điện thoại"}</div>
                  </div>
                </>
              )}
            </div>
            <p className="mt-4 rounded-xl bg-blue-50/70 p-3.5 text-sm text-slate-700">{w.issue}</p>
            {w.mediaUrls.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {w.mediaUrls.slice(0, 6).map((u) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="Ảnh minh họa lỗi" className="h-36 w-full rounded-xl border border-slate-200 object-cover" />
                  </a>
                ))}
              </div>
            )}
            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              {w.scheduledAt && <div><dt className="text-slate-500">Lịch hẹn bảo hành</dt><dd className="font-semibold text-slate-900">{fmtDateTime(w.scheduledAt)}</dd></div>}
              {w.preferredTime && <div><dt className="text-slate-500">Thời gian mong muốn</dt><dd className="font-semibold text-slate-900">{fmtDateTime(w.preferredTime)}</dd></div>}
            </dl>
            {w.address && (
              <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-600"><MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-400" /> {w.address}</p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Đơn gốc</h3>
              {w.orderId && (
                <Link href={`/operator/orders/${encodeURIComponent(w.orderId)}`} className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline">
                  {w.orderCode ? `#${w.orderCode}` : `#${w.orderId}`}{(w.deviceName ?? info?.service) ? ` · ${w.deviceName ?? info?.service}` : ""} <ExternalLink className="size-3" />
                </Link>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-xs text-slate-500">Hoàn thành đơn gốc</dt><dd className="font-semibold text-slate-900">{loadingInfo ? "…" : fmtDate(info?.completedAt ?? null)}</dd></div>
              <div><dt className="text-xs text-slate-500">Thời hạn bảo hành</dt><dd className="text-slate-400">{w.warrantyStart || w.warrantyEnd ? <span className="font-semibold text-slate-900">{fmtDate(w.warrantyStart)} đến {fmtDate(w.warrantyEnd)}</span> : "Chưa có dữ liệu"}</dd></div>
              {w.orderCompletedAt && <div><dt className="text-xs text-slate-500">Yêu cầu bảo hành hoàn tất lúc</dt><dd className="font-semibold text-slate-900">{fmtDateTime(w.orderCompletedAt)}</dd></div>}
            </dl>
            {techId && (
              <div className="mt-4 flex items-center justify-between rounded-xl bg-blue-50/60 p-3.5">
                <div className="flex items-center gap-3">
                  <Avatar name={techName ?? techId} size={40} />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {techName ?? `KTV #${techId}`}
                      {techName && <span className="ml-1.5 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] text-orange-700">KTV #{techId}</span>}
                    </div>
                    <div className="text-xs text-slate-500">KTV đơn gốc{info?.techPhone ? ` · ${info.techPhone}` : ""}</div>
                  </div>
                </div>
                {w.originalTechRating !== null && <span className="text-sm font-semibold text-slate-700">{w.originalTechRating.toFixed(1)} ★</span>}
              </div>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
              <span className="text-slate-500">Tổng thanh toán đơn gốc</span>
              <span className="text-lg font-bold text-slate-900">{loadingInfo ? "…" : money(info?.price ?? w.orderTotal)}</span>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Lịch sử phân công</h3>
            {w.history.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có lịch sử.</p>
            ) : (
              <ol>
                {w.history.map((e, i) => (
                  <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < w.history.length - 1 && <span className="absolute left-[5px] top-4 h-[calc(100%-0.5rem)] w-px bg-slate-200" />}
                    <span className={`relative z-10 mt-1 size-3 shrink-0 rounded-full ${e.tone === "danger" ? "bg-red-500" : "bg-slate-400"}`} />
                    <p className={`text-sm ${e.tone === "danger" ? "font-medium text-red-600" : "text-slate-700"}`}>
                      {e.text}{e.at ? <span className="text-slate-400"> · {fmtDateTime(e.at)}</span> : null}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Thao tác</h3>
            <div className="mt-4">
              {w.stage === "waiting" ? (
                <button type="button" onClick={() => setDlg("assign")} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition hover:from-orange-600 hover:to-orange-600">
                  <UserPlus className="size-4" /> Phân công KTV thay thế
                </button>
              ) : (
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  {w.stage === "processing" && workingTechId
                    ? `Đang do ${w.replacementTechName ?? `KTV #${workingTechId}`} xử lý (${w.replacementTechId ? "KTV thay thế" : "KTV đơn gốc"}).`
                    : "Yêu cầu này không còn ở bước phân công."}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Thanh toán KTV</h3>
            <div className="mt-4">
              {payout === undefined ? (
                <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              ) : payout === null ? (
                <div className="flex flex-col items-center gap-2 py-6 text-center text-slate-400">
                  <Wallet className="size-6" />
                  <span className="text-xs">{w.replacementTechId ? "Chưa có khoản thanh toán" : "Chưa có KTV thay thế xử lý"}</span>
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">Số tiền</span><b className="text-slate-900">{money(payout.amount)}</b></div>
                  <div className="flex justify-between"><span className="text-slate-500">Trạng thái</span><b className="text-slate-900">{payout.status || "—"}</b></div>
                  {payout.technicianId && <div className="flex justify-between"><span className="text-slate-500">KTV</span><b className="text-slate-900">KTV #{payout.technicianId}</b></div>}
{payout.reference && <div className="flex justify-between"><span className="text-slate-500">Mã giao dịch</span><b className="break-all text-right font-mono text-xs text-slate-900">{payout.reference}</b></div>}
                  {payout.canConfirm && (
                    <button type="button" onClick={() => setDlg("payout")} className="mt-2 h-10 w-full rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-700 hover:bg-emerald-100">
                      Ghi nhận đã chuyển khoản
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      {dlg === "assign" && <AssignDialog w={w} onClose={() => setDlg(null)} onDone={done} />}
      {dlg === "reject" && <ReasonDialog mode="reject" w={w} onClose={() => setDlg(null)} onDone={done} />}
      {dlg === "cancel" && <ReasonDialog mode="cancel" w={w} onClose={() => setDlg(null)} onDone={done} />}
      {dlg === "payout" && payout && <PayoutConfirmDialog id={w.id} payout={payout} onClose={() => setDlg(null)} onDone={done} />}
    </div>
  )
}