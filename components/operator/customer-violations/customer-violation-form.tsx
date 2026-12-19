"use client"

// components/operator/violations/violation-form.tsx
// Trang "Xử lý tài khoản vi phạm": hành vi vi phạm, minh chứng, hình thức xử lý đề xuất.
import Link from "next/link"
import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, CalendarClock, Eye, FileAudio, FileImage, FileVideo, Info, Lock, ShieldCheck, Trash2, TriangleAlert, UploadCloud, UserX } from "lucide-react"
import { Avatar } from "../support/support-ui"
import { CustStatusBadge } from "./customer-violation-ui"
import { addEvidence, dismissCase, removeEvidence, resolveCase } from "@/app/(operator)/operator/customer-violations/actions"
import {
  DEFAULT_REASON, EVIDENCE_LABEL, REASONS, SEVERITY, SEVERITY_LABEL, SOURCE_LABEL, SUSPEND_DAYS, V_KEYS, V_LONG, actionText,
  type Evidence, type ViolationCase, type VType,
} from "@/lib/operator/customer-violation-types"
import { fmtDate, fmtDateTime } from "@/lib/operator/customer-types"
import { maskPhone } from "@/lib/operator/support-types"

const field = "w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20 disabled:bg-slate-50"

function Step({ n, title, right, children }: { n: number; title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="flex items-center gap-2.5 text-sm font-bold text-ink"><span className="grid size-5 place-items-center rounded bg-orange-500 text-[11px] text-white">{n}</span>{title}</h2>{right}
      </div>
      <div className="space-y-4 p-5">{children}</div>
    </section>
  )
}

function fileIcon(ext: string) {
  if (["mp3", "m4a"].includes(ext)) return <FileAudio className="size-4" />
  if (ext === "mp4") return <FileVideo className="size-4" />
  return <FileImage className="size-4" />
}

export function CustomerViolationForm({ vcase: c, now, initialAction }: { vcase: ViolationCase; now: string; initialAction: "suspend" | "ban" }) {
  const router = useRouter()
  const locked = c.status !== "pending"
  const [type, setType] = useState<VType>(c.type)
  const [desc, setDesc] = useState(c.description)
  const [kind, setKind] = useState<"suspend" | "ban">(initialAction)
  const [days, setDays] = useState<number>(30)
  const [auto, setAuto] = useState(true)
  const [reason, setReason] = useState<string>(DEFAULT_REASON[c.type])
  const [note, setNote] = useState("")
  const [dismissOpen, setDismissOpen] = useState(false)
  const [dismissReason, setDismissReason] = useState("")
  const [drag, setDrag] = useState(false)
  const [toast, setToast] = useState<{ m: string; ok: boolean } | null>(null)
  const [pending, start] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])
  const say = (m: string, ok = true) => setToast({ m, ok })

  const until = new Date(new Date(now).getTime() + days * 86400000).toISOString()
  const sev = SEVERITY[type]

  function upload(list: FileList | null) {
    if (!list || locked) return
    const files = Array.from(list)
    start(async () => {
      for (const f of files) {
        const r = await addEvidence(c.code, f.name, f.size)
        if (!r.ok) { say(`${f.name}: ${r.error}`, false); return }
      }
      say(`Đã đính kèm ${files.length} tệp.`)
    })
  }
  function remove(f: Evidence) {
    start(async () => { const r = await removeEvidence(c.code, f.id); r.ok ? say(r.message) : say(r.error, false) })
  }
  function submit() {
    start(async () => {
      const r = await resolveCase({ code: c.code, type, description: desc, kind, days, autoUnlock: auto, reason, note })
      if (r.ok) { say(r.message); setTimeout(() => router.push("/operator/customer-violations"), 1200) } else say(r.error, false)
    })
  }
  function dismiss() {
    start(async () => {
      const r = await dismissCase(c.code, dismissReason)
      if (r.ok) { say(r.message); setTimeout(() => router.push("/operator/customer-violations"), 1000) } else say(r.error, false)
    })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/operator/customer-violations" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Quay lại danh sách vi phạm</Link>
        <span className="text-xs text-muted">Mã hồ sơ <b className="ml-1 rounded bg-slate-100 px-2 py-1 text-ink">{c.code}</b></span>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-5">
        <div className="flex items-center gap-3">
          <Avatar name={c.customer.name} size="lg" className="!size-12 !text-base" />
          <div>
            <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-ink">{c.customer.name}<CustStatusBadge status={c.customer.status} /></p>
            <p className="text-xs text-muted">{c.customer.code} · {maskPhone(c.customer.phone)}</p>
            <p className="text-xs text-muted">{c.customer.district}, {c.customer.city}</p>
          </div>
        </div>
        <div className="text-right text-xs">
          {c.priorCount > 0 && <p className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 font-semibold text-red-600"><TriangleAlert className="size-3.5" />Có {c.priorCount} lần vi phạm trước đây</p>}
          <p className="mt-1.5 text-muted">Đăng ký: {fmtDate(c.customer.registeredAt)}</p>
        </div>
      </section>

      {locked && c.action && (
        <p className="flex items-start gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />Hồ sơ đã xử lý: <b>{actionText(c.action)}</b> bởi {c.action.by} lúc {fmtDateTime(c.action.at)}. Lý do: {c.action.reason}.
        </p>
      )}

      <Step n={1} title="Hành vi vi phạm" right={<span className="text-[10px] font-bold text-red-500">BẮT BUỘC</span>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-semibold text-ink">Loại vi phạm <span className="font-normal text-muted">Mức độ: {SEVERITY_LABEL[sev]}</span></label>
            <select value={type} disabled={locked} onChange={(e) => { setType(e.target.value as VType); setReason(DEFAULT_REASON[e.target.value as VType]) }} className={`${field} h-10`}>
              {V_KEYS.map((k) => <option key={k} value={k}>{V_LONG[k]}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-semibold text-ink">Đơn hàng liên quan <Link href="/operator/orders" className="font-normal text-cta hover:underline">Chi tiết đơn</Link></label>
            <div className={`${field} flex h-10 items-center bg-slate-50`}>#{c.order.code} · {c.order.title} ({fmtDate(c.order.at)})</div>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Mô tả chi tiết &amp; Bối cảnh phát sinh <span className="text-red-500">*</span></label>
          <textarea value={desc} disabled={locked} onChange={(e) => setDesc(e.target.value)} rows={4} maxLength={1000} className={`${field} resize-none p-3`} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span>Được ghi nhận bởi {SOURCE_LABEL[c.source.kind]}{c.source.name ? `: ${c.source.name}${c.source.ref ? ` (${c.source.ref})` : ""}` : ""}</span>
          <span>{desc.length}/1000</span>
        </div>
      </Step>

      <Step n={2} title="Minh chứng xác thực" right={<span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{c.files.length} tệp đính kèm</span>}>
        <div
          onDragOver={(e) => { e.preventDefault(); if (!locked) setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files) }}
          onClick={() => !locked && fileRef.current?.click()}
          className={`grid cursor-pointer place-items-center rounded-xl border-2 border-dashed px-4 py-8 text-center ${drag ? "border-cta bg-orange-50" : "border-line bg-slate-50"} ${locked ? "cursor-not-allowed opacity-60" : ""}`}>
          <span className="mb-2 grid size-10 place-items-center rounded-full bg-orange-100 text-orange-500"><UploadCloud className="size-5" /></span>
          <p className="text-sm font-semibold text-ink">Kéo thả hoặc bấm để tải lên ảnh, ghi âm, ảnh chụp màn hình</p>
          <p className="mt-1 text-xs text-muted">Hỗ trợ PNG, JPG, MP3, M4A, MP4 (tối đa 25MB/tệp)</p>
          <input ref={fileRef} type="file" multiple hidden accept=".png,.jpg,.jpeg,.mp3,.m4a,.mp4" onChange={(e) => { upload(e.target.files); e.target.value = "" }} />
        </div>

        <ul className="space-y-2">
          {c.files.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="grid size-8 place-items-center rounded bg-blue-100 text-blue-600">{fileIcon(f.ext)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{f.name}</p>
                <p className="text-[11px] text-muted">{f.size} · <span className="text-orange-600">{EVIDENCE_LABEL[f.kind]}</span> · {fmtDateTime(f.at)}</p>
              </div>
              <button type="button" onClick={() => say("Bản xem trước chưa khả dụng với dữ liệu mẫu.", false)} className="rounded p-1.5 text-muted hover:bg-white" aria-label="Xem"><Eye className="size-4" /></button>
              <button type="button" disabled={locked || f.kind !== "operator" || pending} onClick={() => remove(f)} className="rounded p-1.5 text-muted hover:bg-white disabled:opacity-30" aria-label="Xóa" title={f.kind === "operator" ? "Gỡ tệp" : "Chỉ gỡ được tệp do vận hành tải lên"}><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
        <p className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-muted"><Info className="mt-0.5 size-3.5 shrink-0" />Nên đính kèm biên bản, ghi âm cuộc gọi, ảnh chụp màn hình để đảm bảo khách quan và làm cơ sở giải quyết tranh chấp sau này.</p>
      </Step>

      <Step n={3} title="Hình thức xử lý đề xuất" right={<span className="text-[10px] font-bold text-red-500">CẦN PHÊ DUYỆT</span>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" disabled={locked} onClick={() => setKind("suspend")}
            className={`rounded-xl border-2 p-4 text-left ${kind === "suspend" ? "border-orange-400 bg-orange-50/60" : "border-line bg-white"}`}>
            <div className="flex items-start justify-between"><span className="grid size-8 place-items-center rounded bg-orange-100 text-orange-500"><UserX className="size-4" /></span><i className={`size-4 rounded-full border-2 ${kind === "suspend" ? "border-orange-500 bg-orange-500 ring-2 ring-white ring-inset" : "border-slate-300"}`} /></div>
            <p className="mt-2 font-bold text-ink">Tạm khóa tài khoản</p>
            <p className="mt-1 text-xs text-muted">Khách không thể đăng nhập hoặc đặt đơn mới. Tự động phục hồi trạng thái sau khi hết hạn đã chọn.</p>
            {kind === "suspend" && (
              <div className="mt-3 space-y-2 border-t border-orange-100 pt-3 text-xs" onClick={(e) => e.stopPropagation()}>
                <label className="flex items-center justify-between gap-2 text-ink"><span className="inline-flex items-center gap-1.5"><CalendarClock className="size-3.5 text-orange-500" />Mở khóa lúc</span>
                  <b>{fmtDate(until)} ({days} ngày)</b></label>
                <select value={days} disabled={locked} onChange={(e) => setDays(Number(e.target.value))} className={`${field} h-8 text-xs`} aria-label="Thời hạn tạm khóa">
                  {SUSPEND_DAYS.map((d) => <option key={d} value={d}>Tạm khóa {d} ngày</option>)}
                </select>
                <label className="flex items-center gap-2 text-ink"><input type="checkbox" checked={auto} disabled={locked} onChange={(e) => setAuto(e.target.checked)} />Tự động mở khóa khi hết hạn</label>
              </div>
            )}
          </button>

          <button type="button" disabled={locked} onClick={() => setKind("ban")}
            className={`rounded-xl border-2 p-4 text-left ${kind === "ban" ? "border-red-400 bg-red-50/60" : "border-line bg-slate-50"}`}>
            <div className="flex items-start justify-between"><span className="grid size-8 place-items-center rounded bg-slate-200 text-slate-600"><Lock className="size-4" /></span><i className={`size-4 rounded-full border-2 ${kind === "ban" ? "border-red-500 bg-red-500 ring-2 ring-white ring-inset" : "border-slate-300"}`} /></div>
            <p className="mt-2 font-bold text-ink">Khóa vĩnh viễn</p>
            <p className="mt-1 text-xs text-muted">Chặn toàn bộ số điện thoại và thiết bị vĩnh viễn. Chỉ Quản trị viên (Admin) mới có thẩm quyền gỡ bỏ.</p>
            <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-xs text-muted"><ShieldCheck className="size-3.5" />Yêu cầu phê duyệt từ Giám sát KTV</p>
          </button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Lý do xử lý chính thức</label>
          <select value={reason} disabled={locked} onChange={(e) => setReason(e.target.value)} className={`${field} h-10`}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Ghi chú nội bộ cho nhân viên vận hành &amp; CSKH</label>
          <textarea value={note} disabled={locked} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder="Cần thêm thông tin cho các sự cố, lưu ý khi liên hệ lại hotline…" className={`${field} resize-none p-3`} />
        </div>
      </Step>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-5 py-3">
        <div className="flex items-center gap-4 text-sm">
          <Link href="/operator/customer-violations" className="text-muted hover:text-ink">× Hủy &amp; Quay lại danh sách</Link>
          {!locked && <button type="button" onClick={() => setDismissOpen(true)} className="text-xs font-semibold text-slate-500 underline">Bác bỏ hồ sơ</button>}
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-muted">Đang áp dụng: <b className="text-ink">{kind === "suspend" ? `Tạm khóa ${days} ngày` : "Khóa vĩnh viễn (chờ duyệt)"}</b></span>
          <button onClick={submit} disabled={locked || pending} className={`inline-flex h-10 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white disabled:opacity-50 ${kind === "ban" ? "bg-red-600" : "bg-cta"}`}>
            {pending ? "Đang xử lý…" : kind === "ban" ? "Gửi đề xuất khóa vĩnh viễn" : "Tiếp tục áp dụng tạm khóa"}<ArrowRight className="size-4" />
          </button>
        </div>
      </div>

      {dismissOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setDismissOpen(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold text-ink">Bác bỏ hồ sơ vi phạm</h2>
            <p className="mt-1 text-sm text-muted">Dùng khi báo cáo không có cơ sở hoặc khách không vi phạm. Tài khoản không bị xử lý.</p>
            <textarea value={dismissReason} onChange={(e) => setDismissReason(e.target.value)} rows={3} maxLength={500} placeholder="Lý do bác bỏ (tối thiểu 5 ký tự)…" className={`${field} mt-3 resize-none p-3`} />
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => setDismissOpen(false)} className="h-9 rounded-lg border border-line px-4 text-sm font-semibold">Hủy</button>
              <button onClick={dismiss} disabled={pending || dismissReason.trim().length < 5} className="h-9 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white disabled:opacity-50">Bác bỏ</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div role="status" className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.ok ? "bg-emerald-600" : "bg-red-600"}`}>{toast.m}</div>}
    </div>
  )
}