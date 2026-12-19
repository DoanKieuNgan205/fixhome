"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle, ArrowLeft, CalendarClock, Clock, Hash, ImageIcon, MapPin, Phone, Tag, UserCheck,
} from "lucide-react"
import { getRequest, type DeviceRequest } from "@/lib/api/new-device-client"
import { ApproveDialog, RejectDialog } from "./device-dialogs"
import { Avatar, DeviceIcon, StatusPill, fmtDateTime, sentAtLabel, timeTypeLabel, waitedHours } from "./device-ui"

type Dlg = null | "approve" | "reject"

function Card({ title, aside, children }: { title?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold text-slate-900">{title}</h3>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

function Fact({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white text-slate-500 shadow-sm ring-1 ring-slate-100">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-slate-900">{children}</p>
      </div>
    </div>
  )
}

const STEPS = ["Thêm thiết bị vào danh mục", "Hệ thống tạo đơn sửa chữa cho khách", "Bắt đầu tìm thợ phù hợp"]

export function DeviceRequestDetail({ id }: { id: string }) {
  const router = useRouter()
  const [req, setReq] = useState<DeviceRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [conflict, setConflict] = useState(false)
  const [dlg, setDlg] = useState<Dlg>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    setConflict(false)
    try {
      setReq(await getRequest(id))
    } catch (e) {
      setReq(null)
      setError(e instanceof Error ? e.message : "Không tải được yêu cầu.")
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { void load() }, [load])

  if (loading && !req) return <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
  if (!req) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
        {error || "Không tìm thấy yêu cầu."}{" "}
        <button type="button" onClick={() => void load()} className="font-semibold underline">Thử lại</button>{" · "}
        <Link href="/operator/device-requests" className="font-semibold underline">Quay lại danh sách</Link>
      </div>
    )
  }

  const canAct = req.status === "pending" && !conflict
  const listUrl = (kind: "approved" | "rejected", ref?: string) =>
    `/operator/device-requests?tab=${kind}&done=${kind}&ref=${encodeURIComponent(ref ?? "")}`
  const hasCoords = req.lat != null && req.lng != null && (req.lat !== 0 || req.lng !== 0)
  const waited = req.status === "pending" ? waitedHours(req.createdAt) : 0

  const history = [
    { label: "Khách gửi yêu cầu", t: req.createdAt, by: "" },
    ...(req.reviewedAt
      ? [{ label: req.status === "approved" ? "Đã duyệt" : "Đã từ chối", t: req.reviewedAt, by: req.reviewedBy != null ? `Tài khoản #${req.reviewedBy}` : "" }]
      : []),
  ]

  return (
    <div className="space-y-4">
      <nav className="text-xs text-slate-500">
        <Link href="/operator/device-requests" className="hover:text-orange-600 hover:underline">Duyệt thiết bị mới</Link>
        <span className="mx-1.5">/</span>
        <span className="text-slate-700">{req.deviceName}</span>
      </nav>

      {/* ---------- Thẻ đầu trang ---------- */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/operator/device-requests" aria-label="Quay lại" className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50">
            <ArrowLeft className="size-4" />
          </Link>
          <span className="grid size-12 place-items-center rounded-xl bg-orange-50 text-orange-500"><DeviceIcon type={req.deviceName} className="size-6" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-bold text-slate-900">{req.deviceName || "(chưa có tên)"}</h1>
              <StatusPill status={req.status} />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1"><Hash className="size-3" /> Yêu cầu {req.id}</span>
              {req.categoryId != null && <span className="inline-flex items-center gap-1"><Tag className="size-3" /> Danh mục #{req.categoryId}</span>}
              <span className="inline-flex items-center gap-1"><Clock className="size-3" /> Gửi lúc {sentAtLabel(req.createdAt)}</span>
            </div>
          </div>
          {waited >= 2 && (
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 ring-1 ring-red-200">Đã chờ {waited} giờ</span>
          )}
        </div>
      </section>

      {conflict && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="size-4 shrink-0" />
          <span className="flex-1">Không thể duyệt: thiết bị đã được xử lý bởi nhân viên khác</span>
          <button type="button" onClick={() => void load()} className="h-8 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 hover:bg-red-50">Tải lại</button>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {/* ---------- Cột trái ---------- */}
        <div className="space-y-4">
          <Card title="Thông tin khách đề xuất" aside={<span className="text-xs text-slate-400">Dữ liệu gốc từ khách hàng</span>}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Fact icon={<Clock className="size-4" />} label="Kiểu thời gian hẹn">{timeTypeLabel(req.timeType)}</Fact>
              <Fact icon={<CalendarClock className="size-4" />} label="Lịch hẹn">{req.scheduledAt ? fmtDateTime(req.scheduledAt) : "Không đặt lịch cụ thể"}</Fact>
            </div>

            <div className="mt-4 rounded-xl border-l-4 border-orange-400 bg-orange-50/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-600">Mô tả sự cố</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-900">{req.issue || "—"}</p>
            </div>

            {req.note && (
              <div className="mt-3 rounded-xl bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Ghi chú của khách</p>
                <p className="mt-1 text-sm italic text-slate-700">&ldquo;{req.note}&rdquo;</p>
              </div>
            )}

            {req.mediaCount > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Hình ảnh đính kèm ({req.mediaCount})</p>
                <div className="flex flex-wrap gap-3">
                  {/* TODO: backend mới trả media_ids, chưa có API lấy URL ảnh. Khi có URL thì thay bằng <img src=...> */}
                  {Array.from({ length: Math.min(req.mediaCount, 6) }).map((_, i) => (
                    <div key={i} className="grid size-24 place-items-center rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 ring-1 ring-slate-200">
                      <ImageIcon className="size-6" />
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-400">Chưa xem được ảnh vì API chưa trả đường dẫn ảnh.</p>
              </div>
            )}
          </Card>

          <Card title="Liên hệ & địa điểm">
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
              <Avatar name={req.contactName || "?"} size="size-11" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{req.contactName || "—"}</p>
                <p className="text-sm text-slate-500">{req.contactPhone || "—"}</p>
              </div>
              {req.contactPhone && (
                <a href={`tel:${req.contactPhone}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
                  <Phone className="size-4 text-orange-500" /> Gọi khách
                </a>
              )}
            </div>

            <div className="mt-4 flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-orange-50 text-orange-500"><MapPin className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-relaxed text-slate-900">{req.address || "—"}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {req.wardCode && <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">Phường/xã {req.wardCode}</span>}
                  {hasCoords && (
                    <a href={`https://www.google.com/maps?q=${req.lat},${req.lng}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-orange-600 hover:underline">
                      Xem trên bản đồ →
                    </a>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* ---------- Cột phải (dính khi cuộn) ---------- */}
        <div className="space-y-4 lg:sticky lg:top-20">
          <Card title="Quyết định">
            {req.status === "pending" ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Khi duyệt, hệ thống sẽ</p>
                <ol className="mt-2 space-y-2">
                  {STEPS.map((s, i) => (
                    <li key={s} className="flex items-center gap-3 text-sm text-slate-700">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-orange-100 text-xs font-bold text-orange-600">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                <div className="mt-5 space-y-2">
                  <button type="button" onClick={() => setDlg("approve")} disabled={!canAct} className="h-12 w-full rounded-xl bg-orange-500 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition hover:bg-orange-600 disabled:opacity-50">
                    Duyệt & bắt đầu tìm thợ
                  </button>
                  <button type="button" onClick={() => setDlg("reject")} disabled={!canAct} className="h-11 w-full rounded-xl border border-red-200 bg-white text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50">
                    Từ chối thiết bị
                  </button>
                </div>
              </>
            ) : (
              <div className={`rounded-xl p-4 text-sm ${req.status === "approved" ? "bg-emerald-50" : "bg-red-50"}`}>
                <p className={`flex items-center gap-2 font-semibold ${req.status === "approved" ? "text-emerald-700" : "text-red-700"}`}>
                  <UserCheck className="size-4" />
                  {req.status === "approved" ? "Đã duyệt" : "Đã từ chối"}{req.reviewedBy != null ? ` bởi tài khoản #${req.reviewedBy}` : ""}
                </p>
                {req.status === "approved" && (
                  <p className="mt-2 text-slate-700">
                    {req.orderId != null && <>Đơn #{req.orderId}</>}
                    {req.approvedDeviceTypeId != null && <> · Loại thiết bị #{req.approvedDeviceTypeId}</>}
                  </p>
                )}
                {req.status === "rejected" && req.rejectionReason && <p className="mt-2 text-slate-700">Lý do: {req.rejectionReason}</p>}
              </div>
            )}
          </Card>

          <Card title="Lịch sử xử lý">
            <ol className="relative space-y-5 pl-6">
              <span className="absolute bottom-1 left-[7px] top-1 w-px bg-slate-200" aria-hidden />
              {history.map((h, i) => {
                const last = i === history.length - 1 && history.length > 1
                return (
                  <li key={h.label} className="relative">
                    <span className={`absolute -left-6 top-1 size-3.5 rounded-full ring-4 ring-white ${last ? (req.status === "approved" ? "bg-emerald-500" : "bg-red-500") : "bg-orange-400"}`} />
                    <p className="text-sm font-semibold text-slate-900">{h.label}</p>
                    <p className="text-xs text-slate-500">{fmtDateTime(h.t)}{h.by ? ` · ${h.by}` : ""}</p>
                  </li>
                )
              })}
            </ol>
          </Card>
        </div>
      </div>

      {dlg === "approve" && (
        <ApproveDialog req={req} onClose={() => setDlg(null)} onDone={(code) => router.push(listUrl("approved", code))} onConflict={() => { setDlg(null); setConflict(true) }} />
      )}
      {dlg === "reject" && (
        <RejectDialog req={req} onClose={() => setDlg(null)} onDone={() => router.push(listUrl("rejected", req.id))} onConflict={() => { setDlg(null); setConflict(true) }} />
      )}
    </div>
  )
}