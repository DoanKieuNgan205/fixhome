"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, Check, Clock, MapPin, Phone, Search, User } from "lucide-react"
import { initials } from "@/lib/admin/customer-utils"
import {
  getOrderQuotes, repairOrderErrorMessage, searchManualTechnicians, sendManualInvitation,
} from "@/lib/api/repair-orders-client"
import {
  deriveInviteState, isUrgent, listOf,
  type InviteState, type QueueOrder,
} from "@/lib/operator/repair-order-mappers"
import { EndAssignmentButton } from "./end-assignment-button"

type Phase = InviteState | "sending"

/* Thợ trả về từ GET /operator/repair-orders/{orderId}/manual-technicians (snake_case) */
type Tech = {
  id: number
  name: string
  phone: string | null
  level: string | null // experience_level
  distance: number | null // distance_km
  available: boolean | null // is_available
  locationAt: string | null // location_recorded_at
}

type Raw = Record<string, unknown>
const s = (v: unknown) => (v == null || v === "" ? null : String(v))
const n = (v: unknown) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v))

function toTech(r: unknown): Tech | null {
  if (!r || typeof r !== "object") return null
  const o = r as Raw
  const id = Number(o.technician_id ?? o.technicianId ?? o.id)
  if (!Number.isInteger(id) || id <= 0) return null
  const avail = o.is_available ?? o.isAvailable
  return {
    id,
    name: s(o.full_name ?? o.fullName) ?? `KTV #${id}`,
    phone: s(o.phone),
    level: s(o.experience_level ?? o.experienceLevel),
    distance: n(o.distance_km ?? o.distanceKm),
    available: avail == null ? null : Boolean(avail),
    locationAt: s(o.location_recorded_at ?? o.locationRecordedAt),
  }
}

const RADIUS = [3, 5, 10, 15]
const NOTE_MAX = 500
const select = "h-10 rounded-lg border border-line bg-white px-3 text-xs font-medium text-ink outline-none focus:border-cta"
const BACK = "/operator/dispatch"

const fmtTime = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })
}

function Avatar({ t, size = "size-10" }: { t: Tech; size?: string }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-white`}>
      {initials(t.name)}
    </span>
  )
}

function RawDump({ label, data }: { label: string; data: unknown }) {
  if (process.env.NODE_ENV === "production") return null
  return (
    <details className="mt-3 text-[11px] text-muted">
      <summary className="cursor-pointer font-semibold">{label}</summary>
      <pre className="mt-1 max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 text-[10px] text-slate-100">
        {JSON.stringify(data, null, 2)}
      </pre>
    </details>
  )
}

export function AssignTechnician({ order }: { order: QueueOrder }) {
  const [q, setQ] = useState("")
  const [radius, setRadius] = useState(5)
  const [level, setLevel] = useState("all")
  const [avail, setAvail] = useState<"all" | "on" | "off">("all")

  const [techs, setTechs] = useState<Tech[]>([])
  //const [rawTechs, setRawTechs] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState("")

  const [selected, setSelected] = useState<Tech | null>(null)
  const [note, setNote] = useState("")
  const [phase, setPhase] = useState<Phase>("none")
  const [inviteError, setInviteError] = useState("")
  const [waitMin, setWaitMin] = useState<number | null>(null)
  const first = useRef(true)

  // Tìm thợ: gọi lại khi đổi từ khóa (debounce 400ms), bán kính hoặc trạng thái sẵn sàng
  useEffect(() => {
    let alive = true
    const delay = first.current ? 0 : 400
    first.current = false
    const id = setTimeout(async () => {
      setLoading(true)
      setListError("")
      try {
        const raw = await searchManualTechnicians(order.id, {
          keyword: q.trim() || undefined,
          radius_km: radius,
          is_available: avail === "all" ? undefined : avail === "on" ? "true" : "false",
          page: 1,
          page_size: 50,
        })
        if (!alive) return
        //setRawTechs(raw)
        setTechs(listOf(raw).map(toTech).filter((x): x is Tech => x !== null))
      } catch (e) {
        if (alive) setListError(repairOrderErrorMessage(e))
      } finally {
        if (alive) setLoading(false)
      }
    }, delay)
    return () => { alive = false; clearTimeout(id) }
  }, [order.id, q, radius, avail])

  // Thời gian chờ của đơn
  useEffect(() => {
    if (!order.createdAt) return
    const tick = () => setWaitMin(Math.max(0, Math.floor((Date.now() - new Date(order.createdAt!).getTime()) / 60000)))
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [order.createdAt])

  const levels = useMemo(
    () => [...new Set(techs.map((t) => t.level).filter((x): x is string => !!x))],
    [techs],
  )

  // API không lọc theo cấp độ kinh nghiệm nên lọc tại trình duyệt
  const shown = useMemo(
    () => (level === "all" ? techs : techs.filter((t) => t.level === level)),
    [techs, level],
  )

  // Kiểm tra phản hồi của thợ qua danh sách báo giá của đơn
  const check = useCallback(
    async (techId: number, assumeSent: boolean) => {
      try {
        const quotes = listOf(await getOrderQuotes(order.id))
        setPhase(deriveInviteState(quotes, techId, assumeSent))
      } catch {
        /* giữ nguyên trạng thái hiện tại */
      }
    },
    [order.id],
  )

  const locked = phase === "sending" || phase === "waiting" || phase === "accepted"

  function choose(t: Tech) {
    if (locked) return
    setSelected(t)
    setPhase("none")
    setInviteError("")
    check(t.id, false) // khôi phục trạng thái nếu đã từng gửi lời mời cho thợ này
  }

  // Đang chờ thợ: hỏi lại mỗi 5 giây
  useEffect(() => {
    if (phase !== "waiting" || !selected) return
    const id = setInterval(() => check(selected.id, true), 5000)
    return () => clearInterval(id)
  }, [phase, selected, check])

  async function invite() {
    if (!selected) return
    if (!window.confirm(`Bạn đã trao đổi qua điện thoại với ${selected.name}? Xác nhận gửi đơn cho thợ này.`)) return
    setPhase("sending")
    setInviteError("")
    try {
      await sendManualInvitation(order.id, {
        technician_id: selected.id,
        radius_km: radius,
        note: note.trim() || undefined,
      })
      setPhase("waiting")
    } catch (e) {
      setInviteError(repairOrderErrorMessage(e))
      setPhase("none")
    }
  }

  const urgent = isUrgent(order.priority)

  return (
    <div className="space-y-5">
      <Link href={BACK} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Danh sách yêu cầu tìm thợ
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-ink">Gán kỹ thuật viên</h1>
        <p className="mt-1 text-xs text-muted">Chọn thợ phù hợp để xử lý đơn {urgent ? "khẩn cấp " : ""}{order.code}.</p>
      </div>

      {/* Thông tin đơn */}
      <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-ink">{order.code}</span>
            <span className="rounded bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">● Chưa có thợ nhận</span>
          </div>
          {waitMin != null && (
            <span className="flex items-center gap-1 text-xs font-semibold text-orange-600">
              <Clock className="size-3.5" /> Chờ {waitMin} phút
            </span>
          )}
        </div>
        <h2 className="mt-3 text-base font-bold text-ink">{order.title ?? "Yêu cầu sửa chữa"}</h2>
        <div className="mt-3 grid gap-4 border-t border-line pt-3 text-xs sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <User className="mt-0.5 size-4 text-muted" />
            <div>
              <div className="text-[11px] text-muted">Khách hàng</div>
              <div className="font-bold text-ink">{order.customerName ?? "—"}</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 text-muted" />
            <div>
              <div className="text-[11px] text-muted">Địa chỉ khách (tính khoảng cách từ đây)</div>
              <div className="font-bold text-ink">{order.address ?? order.area ?? "—"}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        {/* Danh sách thợ */}
        <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Kỹ thuật viên trong bán kính</h2>
            <span className="rounded-full bg-field px-2 py-0.5 text-[11px] text-muted">
              {loading ? "Đang tải…" : `${shown.length} KTV`}
            </span>
          </div>

          <div className="mt-3 flex h-10 items-center gap-2 rounded-lg border border-line px-3 focus-within:border-cta focus-within:ring-2 focus-within:ring-cta/15">
            <Search className="size-4 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên hoặc số điện thoại..."
              className="h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <select value={radius} onChange={(e) => setRadius(Number(e.target.value))} className={select} aria-label="Bán kính">
              {RADIUS.map((r) => <option key={r} value={r}>Bán kính {r} km từ khách</option>)}
            </select>
            <select value={avail} onChange={(e) => setAvail(e.target.value as typeof avail)} className={select} aria-label="Trạng thái">
              <option value="all">Tất cả trạng thái</option>
              <option value="on">Đang bật nhận việc</option>
              <option value="off">Đang tắt nhận việc</option>
            </select>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className={select}
              aria-label="Cấp độ kinh nghiệm"
              disabled={levels.length === 0}
            >
              <option value="all">Tất cả cấp độ</option>
              {levels.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>

          {listError && <p role="alert" className="mt-3 text-xs font-medium text-red-600">{listError}</p>}

          <ul className="mt-4 space-y-3">
            {!loading && !listError && shown.length === 0 && (
              <li className="rounded-lg bg-field/60 p-6 text-center text-sm text-muted">
                Không có kỹ thuật viên nào trong bán kính {radius} km. Thử tăng bán kính hoặc đổi từ khóa.
              </li>
            )}
            {shown.map((t) => {
              const on = selected?.id === t.id
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => choose(t)}
                    aria-pressed={on}
                    disabled={locked && !on}
                    className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition ${
                      on ? "border-cta bg-orange-50/60 ring-1 ring-cta" : "border-line hover:border-slate-300"
                    } ${locked && !on ? "opacity-50" : ""}`}
                  >
                    <Avatar t={t} size="size-11" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink">{t.name}</span>
                        {t.level && (
                          <span className="rounded bg-field px-1.5 py-0.5 text-[10px] font-semibold text-body">{t.level}</span>
                        )}
                        {t.available != null && (
                          <span className={`flex items-center gap-1 text-[11px] ${t.available ? "text-emerald-600" : "text-muted"}`}>
                            <i className={`size-1.5 rounded-full ${t.available ? "bg-emerald-500" : "bg-slate-400"}`} />
                            {t.available ? "Đang nhận việc" : "Tắt nhận việc"}
                          </span>
                        )}
                      </div>
                      {t.phone && <div className="truncate text-xs text-body">{t.phone}</div>}
                      {t.distance != null && (
                        <div className="mt-1 text-[11px] font-medium text-cta">
                          Cách khách {t.distance.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km
                          {t.locationAt ? ` · vị trí lúc ${fmtTime(t.locationAt)}` : ""}
                        </div>
                      )}
                    </div>
                    {on ? (
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-cta">
                        Đã chọn
                        <span className="flex size-5 items-center justify-center rounded-full bg-cta text-white"><Check className="size-3" /></span>
                      </span>
                    ) : (
                      <span className="size-5 rounded-full border border-slate-300" />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          <p className="mt-4 text-[11px] text-muted">Trạng thái sẵn sàng không đồng nghĩa với việc thợ đã nhận đơn.</p>
        </section>

        {/* Xác nhận gán thợ */}
        <aside className="space-y-4 xl:sticky xl:top-4">
          <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-ink">Xác nhận gán thợ</h2>

            {selected ? (
              <>
                <div className="mt-3 rounded-xl bg-orange-50 p-4">
                  <div className="text-[10px] font-semibold tracking-wider text-orange-600">KỸ THUẬT VIÊN ĐÃ CHỌN</div>
                  <div className="mt-2 flex items-center gap-3">
                    <Avatar t={selected} />
                    <div>
                      <div className="text-sm font-bold text-ink">{selected.name}</div>
                      <div className="text-[11px] text-body">
                        {[
                          selected.level,
                          selected.distance != null
                            ? `${selected.distance.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`
                            : null,
                        ].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                  </div>
                </div>

                <dl className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Số điện thoại</dt>
                    <dd className="flex items-center gap-2 font-bold text-ink">
                      {selected.phone ?? "—"}
                      {selected.phone && (
                        <a
                          href={`tel:${selected.phone.replace(/[^\d+]/g, "")}`}
                          aria-label="Gọi thợ"
                          className="flex size-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
                        >
                          <Phone className="size-3" />
                        </a>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Mức ưu tiên</dt>
                    <dd className={`font-bold ${urgent ? "text-red-600" : "text-ink"}`}>{urgent ? "Khẩn cấp" : "Thường"}</dd>
                  </div>
                </dl>

                <label className="mt-4 block text-xs font-semibold text-ink">
                  Ghi chú gửi kèm lời mời (không bắt buộc)
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
                    disabled={locked}
                    rows={3}
                    className="mt-1.5 w-full resize-none rounded-lg border border-line p-2 text-xs font-normal text-ink outline-none focus:border-cta disabled:bg-field"
                    placeholder="Nội dung đã trao đổi với thợ qua điện thoại…"
                  />
                  <span className="block text-right text-[10px] font-normal text-muted">{note.length}/{NOTE_MAX}</span>
                </label>
              </>
            ) : (
              <p className="mt-3 rounded-lg bg-field/60 p-4 text-center text-xs text-muted">
                Chọn một kỹ thuật viên ở danh sách bên trái
              </p>
            )}

            {inviteError && (
              <div role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                {inviteError}
                <Link href={BACK} className="mt-1 block font-semibold underline">Quay lại danh sách đơn còn hạn</Link>
              </div>
            )}

            <div className="mt-4 border-t border-line pt-4">
              {phase === "expired" && (
                <p className="mb-2.5 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-700">
                  Lời mời tự động trước đó đã hết hạn. Bạn có thể gửi lại lời mời thủ công cho thợ này.
                </p>
              )}

              {phase === "waiting" ? (
                <button type="button" disabled className="h-11 w-full cursor-not-allowed rounded-lg bg-slate-300 text-sm font-semibold text-white">
                  Đang chờ thợ xác nhận
                </button>
              ) : phase === "declined" ? (
                <button
                  type="button"
                  onClick={() => { setSelected(null); setPhase("none") }}
                  className="h-11 w-full rounded-lg bg-red-600 text-sm font-semibold text-white hover:brightness-95"
                >
                  Thợ đã từ chối, chọn thợ khác
                </button>
              ) : phase === "accepted" ? (
                <button type="button" disabled className="h-11 w-full cursor-default rounded-lg bg-emerald-500 text-sm font-semibold text-white">
                  Đã tiếp nhận đơn hàng
                </button>
              ) : (
                <button
                  type="button"
                  onClick={invite}
                  disabled={!selected || phase === "sending"}
                  className="h-11 w-full rounded-lg bg-cta text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {phase === "sending" ? "Đang gửi…" : "Gửi đơn cho thợ này"}
                </button>
              )}
                            {phase !== "accepted" && (
                <div className="mt-3">
                  <EndAssignmentButton orderId={order.id} />
                </div>
              )}
              <Link href={BACK} className="mt-3 block text-center text-xs font-semibold text-muted hover:text-ink">
                Quay lại danh sách
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}