// components/operator/cancelled-orders/refund-drawer.tsx
"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { resolveRefund } from "@/lib/operator/order-actions";
import type { CancelledOrder } from "@/lib/operator/order-types";
import { CloseButton, Drawer } from "@/components/operator/shared/overlay";

const MIN_REASON = 8;

const REFUND_BANNER: Record<CancelledOrder["refund"], { text: string; cls: string }> = {
  pending: { text: "Chờ xác nhận hoàn tiền cho thợ", cls: "bg-amber-50 text-amber-700" },
  approved: { text: "Đã hoàn tiền cho thợ", cls: "bg-emerald-50 text-emerald-700" },
  denied: { text: "Đã từ chối hoàn tiền", cls: "bg-slate-100 text-slate-600" },
  none: { text: "Không phát sinh hoàn tiền", cls: "bg-slate-100 text-slate-600" },
};

export function RefundDrawer({
  order,
  onClose,
  onResolved,
}: {
  order: CancelledOrder | null;
  onClose: () => void;
  onResolved: (msg: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!order) return <Drawer open={false} onClose={onClose}>{null}</Drawer>;

  const banner = REFUND_BANNER[order.refund];
  const pending = order.refund === "pending";
  const rep = order.report;

  const decide = (decision: "approved" | "denied") => {
    if (reason.trim().length < MIN_REASON) {
      setError(`Nhập lý do xử lý tối thiểu ${MIN_REASON} ký tự trước khi xác nhận.`);
      return;
    }
    if (resolveRefund(order.code, decision, reason)) {
      setReason("");
      setError("");
      onResolved(decision === "approved" ? `Đã hoàn tiền cho thợ đơn #${order.code}` : `Đã từ chối hoàn tiền đơn #${order.code}`);
    }
  };

  return (
    <Drawer open onClose={onClose}>
      <div className="grid content-start gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${banner.cls}`}>{banner.text}</span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              {rep ? "Xác nhận KTV hủy đơn" : "Chi tiết đơn hủy"} #{order.code}
            </h2>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <dl className="grid grid-cols-[72px_1fr] gap-x-2.5 gap-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[12.5px]">
          <dt className="text-slate-500">Khách hàng:</dt><dd className="font-semibold">{order.customer} ({order.phone})</dd>
          <dt className="text-slate-500">Dịch vụ:</dt><dd className="font-semibold">{order.service}</dd>
          <dt className="text-slate-500">Địa chỉ:</dt><dd className="font-semibold">{order.address}</dd>
          <dt className="text-slate-500">Lý do hủy:</dt><dd>{order.reason}</dd>
        </dl>

        {rep && (
          <section className="grid gap-2 rounded-xl border border-slate-200 border-l-[3px] border-l-orange-500 p-3.5">
            <div className="flex justify-between text-[11px] text-slate-500">
              <b>BÁO CÁO TỪ KỸ THUẬT VIÊN</b><span>{order.cancelledAt}</span>
            </div>
            <div className="text-[13px]">
              <b>KTV: {order.techName}</b>{" "}
              <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 text-[10.5px]">Đánh giá {rep.rating} ★</span>
            </div>
            <div className="text-[11px] text-slate-500">LÝ DO BÁO HỦY:</div>
            <div className="text-sm font-bold text-orange-600">“{rep.reason}”</div>
            {rep.note && (
              <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs">
                <span className="block text-[11px] text-slate-500">Ghi chú chi tiết của KTV:</span>“{rep.note}”
              </p>
            )}
            {rep.checkedIn && (
              <p className="flex items-center gap-1.5 text-xs text-emerald-700">
                <CheckCircle2 className="size-3.5" /> Đã check-in tại nơi làm việc lúc {rep.checkInAt} (GPS trùng khớp)
              </p>
            )}
          </section>
        )}

        {pending ? (
          <>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              Lý do xử lý
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="Nhập lý do để lưu vào lịch sử vận hành"
                className="w-full resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[13px] font-normal"
              />
            </label>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => decide("approved")} className="rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-2.5 text-[13px] font-semibold text-emerald-700 hover:bg-emerald-100">
                Hoàn tiền cho thợ
              </button>
              <button type="button" onClick={() => decide("denied")} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] font-semibold hover:bg-slate-100">
                Từ chối hoàn tiền
              </button>
            </div>
          </>
        ) : order.resolution ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-[13px]">
            <b>Lý do xử lý:</b> {order.resolution}
          </p>
        ) : null}
      </div>
    </Drawer>
  );
}