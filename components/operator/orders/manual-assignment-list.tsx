// components/operator/orders/manual-assignment-list.tsx
"use client";

import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listManualAssignment } from "@/lib/operator/order-read";
import { scheduleLabel } from "@/lib/operator/order-types";
import { useAsync } from "@/components/operator/shared/use-async";
import { Pagination } from "@/components/operator/shared/pagination";
import { useToast } from "@/components/operator/shared/use-toast";
import { ManualInviteDialog, type InviteTarget } from "./manual-invite-dialog";
import { Card } from "./order-ui";

const SIZE = 10;
const th = "whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold text-slate-500";

export function ManualAssignmentList() {
  const { show, node } = useToast();
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<InviteTarget | null>(null);

  const { data, error, loading, reload } = useAsync((s) => listManualAssignment({ page, size: SIZE }, s), [page]);
  const rows = data?.items ?? [];

  // Tự làm mới 30 giây một lần để đơn hết hạn biến khỏi danh sách, nhân viên không bấm nhầm
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden && !target) reload();
    }, 30_000);
    return () => clearInterval(t);
  }, [reload, target]);

  return (
    <div className="grid content-start gap-4">
      <nav aria-label="Điều hướng" className="flex flex-wrap items-center gap-3 text-[13px]">
        <Link
          href="/operator/orders"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" /> Quay lại danh sách
        </Link>
        <p className="text-slate-500">
          <Link href="/operator/orders" className="hover:text-slate-800 hover:underline">Tất cả đơn hàng</Link>
          <span className="mx-1.5">›</span>
          <span className="font-semibold text-slate-800">Chờ tìm thợ thủ công</span>
        </p>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900">Đơn chờ tìm thợ thủ công</h1>
          <p className="text-xs text-slate-500">Đơn đã hết hạn tìm thợ tự động. Gọi điện cho thợ, sau đó gửi lời mời báo giá.</p>
        </div>
        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold hover:bg-slate-50"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} /> Tải lại
        </button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>MÃ ĐƠN</th>
                <th className={th}>KHÁCH HÀNG</th>
                <th className={th}>DỊCH VỤ</th>
                <th className={th}>ĐỊA CHỈ</th>
                <th className={th}>GIỜ HẸN</th>
                <th className={th}>TÌM THỢ</th>
                <th className={th}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500">Đang tải danh sách…</td></tr>
              )}
              {error && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <b className="mb-1 block text-red-600">Không tải được danh sách</b>
                    <span className="mb-3 block text-slate-500">{error}</span>
                    <button type="button" onClick={reload} className="rounded-lg border border-slate-200 px-4 py-1.5 text-[13px] font-semibold hover:bg-slate-50">Thử lại</button>
                  </td>
                </tr>
              )}
              {!loading && !error && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    <b className="mb-1 block text-slate-800">Không có đơn nào đang chờ</b>
                    Mọi đơn đã có thợ nhận hoặc đang trong vòng tìm tự động.
                  </td>
                </tr>
              )}
              {rows.map((o) => (
                <tr key={o.id} className="border-t border-slate-100">
                  <td className="px-3 py-3.5">
                    <Link href={`/operator/orders/${o.id}`} className="font-bold text-orange-600 hover:underline">#{o.code}</Link>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="font-semibold">{o.customer}</div>
                    <div className="text-[11px] text-slate-500">{o.phone}</div>
                  </td>
                  <td className="px-3 py-3.5"><span className="line-clamp-2 max-w-[220px]">{o.service}</span></td>
                  <td className="px-3 py-3.5"><span className="line-clamp-2 max-w-[260px]">{o.address}</span></td>
                  <td className="whitespace-nowrap px-3 py-3.5">{scheduleLabel(o)}</td>
                  <td className="px-3 py-3.5 text-xs text-slate-600">{o.matchingStatus ?? "—"}</td>
                  <td className="px-3 py-3.5">
                    <button
                      type="button"
                      onClick={() => setTarget({ id: o.id, code: o.code, address: o.address })}
                      className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600"
                    >
                      Tìm thợ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3.5 py-3 text-[11.5px] text-slate-500">
          <span>Tổng cộng <b className="text-slate-800">{data?.total ?? 0}</b> đơn đang chờ</span>
          <Pagination page={page} pages={data?.totalPages ?? 1} onChange={setPage} />
        </div>
      </Card>

      <ManualInviteDialog
        key={target?.id ?? "none"}
        target={target}
        onClose={() => setTarget(null)}
        onSent={(msg) => { setTarget(null); reload(); show(msg); }}
        onExpired={reload}
      />
      {node}
    </div>
  );
}