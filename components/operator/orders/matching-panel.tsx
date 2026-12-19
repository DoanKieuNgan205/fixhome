// components/operator/orders/matching-panel.tsx
"use client";

import { getMatchingStatus } from "@/lib/operator/order-read";
import { fmtDateTime } from "@/lib/operator/order-types";
import { useAsync } from "@/components/operator/shared/use-async";
import { Card } from "./order-ui";

/** Theo dõi vòng tìm thợ: vòng hiện tại, lời mời còn hạn, số báo giá. `refreshKey` đổi thì tải lại. */
export function MatchingPanel({ orderId, refreshKey = 0 }: { orderId: string; refreshKey?: number }) {
  const { data, error, loading, reload } = useAsync((s) => getMatchingStatus(orderId, s), [orderId, refreshKey]);

  return (
    <Card className="grid gap-2.5 p-3.5 text-xs">
      <div className="flex items-center justify-between">
        <b>Tiến trình tìm thợ</b>
        <button type="button" onClick={reload} className="text-blue-600 hover:underline">Làm mới</button>
      </div>
      {loading && !data && <p className="text-slate-500">Đang tải…</p>}
      {error && <p className="text-slate-500">Chưa có dữ liệu tìm thợ cho đơn này.</p>}
      {data && (
        <dl className="grid gap-2">
          <div className="flex justify-between gap-3"><dt className="text-slate-500">Trạng thái:</dt><dd className="break-all text-right font-semibold">{data.state ?? "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Vòng tìm thợ:</dt><dd className="font-semibold">{data.round ?? "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Lời mời còn hạn:</dt><dd className="font-semibold">{data.activeInvitations}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Số báo giá:</dt><dd className="font-semibold">{data.quoteCount}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Hết hạn vòng:</dt><dd className="font-semibold">{fmtDateTime(data.expiresAt)}</dd></div>
        </dl>
      )}
    </Card>
  );
}