"use client";

import { Ban } from "lucide-react";
import { useState, type FormEvent } from "react";
import { actionErrorMessage, canCancelOrder, cancelOrder } from "@/lib/api/repair-order-actions-client";
import type { Order } from "@/lib/operator/order-types";
import { Modal } from "@/components/operator/shared/overlay";

const MIN_REASON = 8;

export function CancelOrderButton({ order, onDone }: { order: Order; onDone: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (!canCancelOrder(order.statusRaw)) return null;

  const close = () => {
    if (pending) return;
    setOpen(false);
    setReason("");
    setError("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < MIN_REASON) return setError(`Nhập lý do hủy tối thiểu ${MIN_REASON} ký tự.`);
    setPending(true);
    setError("");
    try {
      await cancelOrder(order.id, reason);
      setOpen(false);
      setReason("");
      onDone(`Đã hủy đơn #${order.code}`);
    } catch (err) {
      setError(actionErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-[13px] font-semibold text-red-600 hover:bg-red-50"
      >
        <Ban className="size-4" /> Hủy đơn
      </button>

      <Modal open={open} onClose={close} title={`Hủy đơn #${order.code}`}>
        <form onSubmit={submit} className="grid gap-3">
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Đơn sẽ chuyển sang trạng thái đã hủy và không thể hoàn tác từ giao diện. Việc hoàn tiền (nếu có) do hệ thống xử lý.
          </p>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Lý do hủy
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Ví dụ: Hết thời gian tìm thợ, không có thợ nhận đơn"
              className="w-full resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[13px] font-normal outline-none focus:border-blue-500"
            />
          </label>
          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={close} disabled={pending} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold hover:bg-slate-50">
              Giữ đơn
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-red-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-red-700 disabled:opacity-60">
              {pending ? "Đang hủy…" : "Xác nhận hủy"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}