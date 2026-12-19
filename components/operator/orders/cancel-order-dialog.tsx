// components/operator/orders/cancel-order-dialog.tsx
"use client";

import { useState, type FormEvent } from "react";
import { cancelOrder } from "@/lib/operator/order-actions";
import { CANCEL_SOURCE_LABEL, type CancelSource } from "@/lib/operator/order-types";
import { Modal } from "@/components/operator/shared/overlay";

const MIN_REASON = 8;

export function CancelOrderDialog({
  code,
  open,
  onClose,
  onCancelled,
}: {
  code: string;
  open: boolean;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const [source, setSource] = useState<CancelSource>("customer");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
  e.preventDefault();
  if (reason.trim().length < MIN_REASON) return setError(`Nhập lý do hủy tối thiểu ${MIN_REASON} ký tự.`);
  if (await cancelOrder(code, source, reason)) onCancelled();
  else setError("Không hủy được đơn, vui lòng thử lại.");
};

  return (
    <Modal open={open} onClose={onClose} title={`Hủy đơn #${code}`}>
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1 text-xs font-semibold text-slate-700">
          Ai yêu cầu hủy?
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as CancelSource)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[13px] font-normal"
          >
            {(Object.keys(CANCEL_SOURCE_LABEL) as CancelSource[]).map((s) => (
              <option key={s} value={s}>{CANCEL_SOURCE_LABEL[s]}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-slate-700">
          Lý do hủy
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Nhập lý do hủy để lưu vào lịch sử vận hành"
            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[13px] font-normal"
          />
        </label>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold hover:bg-slate-50">
            Giữ đơn
          </button>
          <button type="submit" className="rounded-lg bg-orange-500 px-4 py-2 text-[13px] font-semibold text-white hover:bg-orange-600">
            Xác nhận hủy
          </button>
        </div>
      </form>
    </Modal>
  );
}