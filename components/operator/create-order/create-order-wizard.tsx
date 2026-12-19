"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Phone } from "lucide-react"
import { EMPTY_DRAFT } from "@/lib/operator/mock-create-order"
import {
  DraftIncompleteError, buildCreateOrderPayload, type OrderDraft,
} from "@/lib/operator/create-order-payload"
import {
  actionErrorMessage, cancelOrder, createOrder, newIdempotencyKey,
} from "@/lib/api/repair-order-actions-client"
import { geocodeAddress } from "@/lib/api/geocode-client"
import { getOrderQuotes } from "@/lib/api/repair-orders-client"
import { OrderStepper } from "./order-stepper"
import { OrderSummary } from "./order-summary"
import { StepService } from "./step-service"
import { StepIssue } from "./step-issue"
import { StepCustomer } from "./step-customer"
import { StepSearch } from "./step-search"
import { StepQuotes, countAnsweredQuotes } from "./step-quotes"
import { StepDone } from "./step-done"

function CallTimer() {
  const [sec, setSec] = useState(155) // 02:35 mẫu. TODO: nối thời lượng cuộc gọi thật
  useEffect(() => {
    const id = setInterval(() => setSec((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <span className="tabular-nums">
      {String(Math.floor(sec / 60)).padStart(2, "0")}:{String(sec % 60).padStart(2, "0")}
    </span>
  )
}

function isValid(step: number, d: OrderDraft) {
  switch (step) {
    case 1: return !!d.serviceId
    case 2: return d.description.trim().length >= 10
    case 3:
      return (
        d.phone.replace(/\D/g, "").length >= 10 &&
        !!d.customerName.trim() &&
        !!d.address.trim() &&
        !!d.wardCode &&
        !!d.slotId &&
        (d.timeMode === "asap" || !!d.date)
      )
    // Bước 4, 5 làm việc trên đơn đã tạo (theo backend), không cần dữ liệu nháp
    case 4:
    case 5: return true
    default: return false
  }
}

export function CreateOrderWizard() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState<OrderDraft>(EMPTY_DRAFT)

  // Đơn thật, chỉ có sau khi bấm "Tiếp tục" ở bước 3
  const [orderId, setOrderId] = useState<number | null>(null)
  const [orderCode, setOrderCode] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // Idempotency-Key: giữ nguyên khi thử lại cùng nội dung (tránh tạo trùng đơn),
  // đổi khi nhân viên sửa dữ liệu (tránh backend báo lệch nội dung với khóa cũ).
  const attempt = useRef<{ key: string; body: string } | null>(null)

  const patch = (p: Partial<OrderDraft>) => {
    // Đổi địa chỉ thì tọa độ cũ không còn đúng, sẽ định vị lại khi tạo đơn
    const resetCoords = "address" in p && !("latitude" in p) ? { latitude: null, longitude: null } : {}
    setDraft((d) => ({ ...d, ...p, ...resetCoords }))
    setError("")
  }
  const ok = isValid(step, draft) && !submitting

  async function submitOrder() {
    setError("")
    setSubmitting(true)
    try {
      // Backend bắt buộc có tọa độ: nếu chưa có thì đổi từ địa chỉ chữ
      let current: OrderDraft = draft
      if (current.latitude == null || current.longitude == null) {
        const query = [current.address.trim(), current.wardName].filter(Boolean).join(", ")
        const found = await geocodeAddress(query).catch(() => null)
        if (found) {
          current = { ...current, latitude: found.latitude, longitude: found.longitude }
          setDraft(current)
        }
      }

      let payload
      try {
        payload = buildCreateOrderPayload(current)
      } catch (e) {
        setError(e instanceof DraftIncompleteError ? e.message : "Dữ liệu đơn chưa hợp lệ.")
        return
      }

      const body = JSON.stringify(payload)
      if (!attempt.current || attempt.current.body !== body) {
        attempt.current = { key: newIdempotencyKey(), body }
      }

      const created = await createOrder(payload, attempt.current.key)
      setOrderId(created.id)
      setOrderCode(created.orderCode)
      setStep(4)
    } catch (e) {
      setError(actionErrorMessage(e))
    } finally {
      setSubmitting(false)
    }
  }

  async function next() {
    if (!ok) return
    if (step === 3 && orderId == null) {
      await submitOrder()
      return
    }
    setStep((s) => Math.min(6, s + 1))
  }

  function back() {
    if (orderId != null && step === 4) {
      window.alert(`Đơn ${orderCode} đã được tạo nên không sửa được thông tin ở các bước trước. Nếu cần, hãy hủy đơn và tạo lại.`)
      return
    }
    setStep((s) => Math.max(1, s - 1))
  }

  async function cancel() {
    if (orderId != null) {
      if (!window.confirm(`Đơn ${orderCode} đã được tạo. Bạn có chắc muốn hủy đơn này không?`)) return
      try {
        await cancelOrder(orderId, "Nhân viên hủy khi đang lập đơn hộ khách")
      } catch (e) {
        setError(actionErrorMessage(e))
        return
      }
      router.push("/operator/orders")
      return
    }
    if (window.confirm("Hủy yêu cầu đang tạo? Dữ liệu đã nhập sẽ không được lưu.")) router.push("/operator")
  }

  function reset() {
    setDraft(EMPTY_DRAFT)
    setStep(1)
    setOrderId(null)
    setOrderCode("")
    setError("")
    attempt.current = null
  }

  // Bước 4: chờ thợ báo giá. Có báo giá thì tự sang bước 5 để chọn thợ.
  useEffect(() => {
    if (step !== 4 || orderId == null) return
    let stop = false
    const check = async () => {
      try {
        const data = await getOrderQuotes(orderId)
        if (!stop && countAnsweredQuotes(data) > 0) setStep(5)
      } catch {
        /* lần kiểm tra sau sẽ thử lại */
      }
    }
    void check()
    const t = setInterval(() => void check(), 5000)
    return () => {
      stop = true
      clearInterval(t)
    }
  }, [step, orderId])

  // Ctrl + Enter để sang bước tiếp theo (chỉ ở bước 1 đến 3)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && step < 4) {
        e.preventDefault()
        void next()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, ok, draft, orderId])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [step])

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-ink">Tạo yêu cầu sửa chữa</h1>
            <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white">Bước {step} / 6</span>
          </div>
        </div>
        <div className="space-y-1 text-right text-[11px] text-muted">
          <div className="flex flex-wrap items-center justify-end gap-3">
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
              <Phone className="size-3" /> Cuộc gọi: <CallTimer />
            </span>
            <span>
              Mã đơn hàng:{" "}
              {orderCode ? <b className="text-ink">#{orderCode.replace(/^#/, "")}</b> : <b className="text-muted">Chưa tạo</b>}
            </span>
          </div>
          {/* TODO: lấy tên nhân viên từ phiên đăng nhập */}
          <div>Nhân viên tạo đơn hàng: <b className="text-ink">Trần Minh Đức </b></div>
        </div>
      </header>

      <OrderStepper step={step} />

      {submitting && (
        <p role="status" className="rounded-lg border border-orange-100 bg-orange-50 p-3 text-xs font-medium text-orange-700">
          Đang tạo đơn…
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {step >= 4 && orderId == null ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          Chưa có đơn hàng. Vui lòng quay lại bước 3 để tạo đơn.
        </p>
      ) : step === 6 && orderId != null ? (
        <StepDone orderId={orderId} orderCode={orderCode} onNew={reset} />
      ) : (step === 4 || step === 5) && orderId != null ? (
        <>
          {step === 4 ? (
            <StepSearch orderId={orderId} orderCode={orderCode} />
          ) : (
            <StepQuotes orderId={orderId} onDone={() => setStep(6)} />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4 shadow-sm">
            <button
              type="button"
              onClick={() => void cancel()}
              className="h-10 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-500 hover:bg-red-50"
            >
              Hủy đơn
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <span className="hidden text-[11px] text-muted sm:block">
                {step === 4
                  ? "Tự chuyển sang bước chọn thợ khi có báo giá"
                  : "Chọn báo giá khách đồng ý để sang bước hoàn tất"}
              </span>
              {/* Mở bản nháp trống mới, đơn hiện tại vẫn được giữ để theo dõi */}
              <button
                type="button"
                onClick={() => router.push(`/operator/orders/create?new=${Date.now()}`)}
                className="h-10 rounded-lg border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-field"
              >
                Tạo đơn khác
              </button>
              <button
                type="button"
                onClick={() => router.push(`/operator/orders/${orderId}`)}
                className="h-10 rounded-lg border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-field"
              >
                Thoát, theo dõi sau
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
          <div>
            {step === 1 && <StepService draft={draft} patch={patch} />}
            {step === 2 && <StepIssue draft={draft} patch={patch} onChangeService={() => setStep(1)} />}
            {step === 3 && <StepCustomer draft={draft} patch={patch} />}
          </div>
          <OrderSummary
            step={step}
            draft={draft}
            canContinue={ok}
            onBack={back}
            onNext={() => void next()}
            onCancel={() => void cancel()}
          />
        </div>
      )}
    </div>
  )
}