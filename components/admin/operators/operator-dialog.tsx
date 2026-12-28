"use client"

import { useEffect, useState } from "react"
import { Trash2 } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { deleteStaff, getStaff, updateStaff } from "@/lib/api/staff/client"
import type { Staff } from "@/lib/api/staff/types"
import { toOperator } from "@/lib/admin/operators"
import type { OperatorAction } from "./operator-types"
import { OperatorDetails } from "./operator-details"
import { OperatorForm } from "./operator-form"
import { OperatorCreateForm } from "./operator-create-form"
import { inputClass, primaryClass } from "./operator-styles"

type Props = {
  action: OperatorAction | null
  onActionChange: (action: OperatorAction | null) => void
  onSave: (message?: string) => void
  onConfirm: () => void
  onCreated: (staff: Staff) => void
}

function getTitle(action: OperatorAction) {
  switch (action.type) {
    case "create": return "Thêm nhân viên mới"
    case "edit": return "Chỉnh sửa nhân viên"
    case "view": return "Thông tin nhân viên"
    case "reset": return "Đặt lại mật khẩu"
    case "lock": return action.operator.status.toLowerCase() === "suspended" ? "Mở khóa tài khoản" : "Khóa tài khoản"
  }
}

type Operator = Extract<OperatorAction, { operator: unknown }>["operator"]
type TaskProps = { operator: Operator; onPendingChange: (v: boolean) => void; onDone: (message: string) => void }

function useTask({ onPendingChange, onDone }: Omit<TaskProps, "operator">) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function run(task: () => Promise<void>, message: string) {
    setBusy(true); setError(""); onPendingChange(true)
    try {
      await task()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Thao tác thất bại.")
      return
    } finally {
      setBusy(false); onPendingChange(false)
    }
    onDone(message)
  }

  return { busy, error, run }
}

function ViewStaff({ operator, onEdit, ...props }: TaskProps & { onEdit: (o: Operator) => void }) {
  const [detail, setDetail] = useState(operator)
  const [loadError, setLoadError] = useState("")
  const [confirming, setConfirming] = useState(false)
  const { busy, error, run } = useTask(props)
  const id = String(operator.id)

  useEffect(() => {
    const controller = new AbortController()
    getStaff(id, controller.signal)
      .then((staff) => setDetail(toOperator(staff)))
      .catch((e: Error) => { if (!controller.signal.aborted) setLoadError(e.message) })
    return () => controller.abort()
  }, [id])

  return (
    <div className="space-y-4">
      {loadError && <p className="text-sm text-red-600">{loadError}</p>}
      <OperatorDetails operator={detail} onEdit={() => onEdit(detail)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      {confirming ? (
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
          <span>Xóa {detail.name}?</span>
          <button type="button" disabled={busy} onClick={() => setConfirming(false)}>Hủy</button>
          <button
            type="button"
            disabled={busy}
            className="font-semibold text-red-600"
            onClick={() => run(() => deleteStaff(id), "Đã xóa nhân viên.")}
          >
            {busy ? "Đang xóa…" : "Xác nhận xóa"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-600 transition hover:border-red-600 hover:bg-red-600 hover:text-white"
          onClick={() => setConfirming(true)}
        >
          <Trash2 className="size-4" />
          Xóa nhân viên
        </button>
      )}
    </div>
  )
}

function LockStaff({ operator, onCancel, ...props }: TaskProps & { onCancel: () => void }) {
  const { busy, error, run } = useTask(props)
  const locked = operator.status.toLowerCase() === "suspended"

  return (
    <div className="space-y-5">
      <p className="text-sm leading-6 text-slate-600">{locked ? "Mở khóa tài khoản này?" : "Khóa tài khoản này?"}</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button disabled={busy} className={`${inputClass} w-auto`} onClick={onCancel}>Hủy</button>
        <button
          disabled={busy}
          className={primaryClass}
          onClick={() => run(
            () => updateStaff(String(operator.id), { status: locked ? "active" : "suspended" }),
            locked ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản.",
          )}
        >
          {busy ? "Đang gửi…" : "Xác nhận"}
        </button>
      </div>
    </div>
  )
}

function ResetPassword({ operator, onCancel, ...props }: TaskProps & { onCancel: () => void }) {
  const { busy, error, run } = useTask(props)

  async function send() {
    const res = await fetch("/api/auth/password/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: operator.email }),
    })
    if (!res.ok) throw new Error("Không gửi được yêu cầu. Vui lòng thử lại.")
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-6 text-slate-600">Gửi mã đặt lại mật khẩu đến {operator.email}?</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button disabled={busy} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold" onClick={onCancel}>Hủy</button>
        <button disabled={busy} className="h-10 whitespace-nowrap rounded-lg bg-cta px-4 text-sm font-semibold text-white" onClick={() => run(send, "Đã gửi yêu cầu đặt lại mật khẩu.")}>
          {busy ? "Đang gửi…" : "Gửi mã"}
        </button>
      </div>
    </div>
  )
}

export function OperatorDialog({ action, onActionChange, onSave, onCreated }: Props) {
  const [isPending, setIsPending] = useState(false)
  const close = () => { if (!isPending) onActionChange(null) }

  return (
    <Dialog open={!!action} onOpenChange={(open) => { if (!open) close() }}>
      {action && (
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" showCloseButton={!isPending}>
          <DialogHeader>
            <DialogTitle>{getTitle(action)}</DialogTitle>
            <DialogDescription>
              {action.type === "create"
                ? "Nhập thông tin tài khoản và chọn vai trò cho nhân viên mới."
                : `${action.operator.name} · ${action.operator.employeeCode}`}
            </DialogDescription>
          </DialogHeader>

          {action.type === "create" && (
            <OperatorCreateForm onCreated={onCreated} onPendingChange={setIsPending} onCancel={close} />
          )}

          {action.type === "edit" && (
            <OperatorForm
              key={action.operator.id}
              operator={action.operator}
              onSave={() => onSave()}
              onPendingChange={setIsPending}
              onCancel={close}
            />
          )}

          {action.type === "view" && (
            <ViewStaff
              key={action.operator.id}
              operator={action.operator}
              onPendingChange={setIsPending}
              onDone={onSave}
              onEdit={(operator) => onActionChange({ type: "edit", operator })}
            />
          )}

          {action.type === "lock" && (
            <LockStaff operator={action.operator} onPendingChange={setIsPending} onDone={onSave} onCancel={close} />
          )}

          {action.type === "reset" && (
            <ResetPassword operator={action.operator} onPendingChange={setIsPending} onDone={onSave} onCancel={close} />
          )}
        </DialogContent>
      )}
    </Dialog>
  )
}