// components/operator/orders/order-detail.tsx
"use client";

import { ArrowLeft, Clock, MapPin, Phone, UserRound, Wrench } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getOrder, listOrderHistory } from "@/lib/operator/order-read";
import { fmtDateTime, formatVnd, scheduleLabel, techLabel, type Order } from "@/lib/operator/order-types";
import { useAsync } from "@/components/operator/shared/use-async";
import { useToast } from "@/components/operator/shared/use-toast";
import { CancelOrderButton } from "./cancel-order-button";
import { ManualInviteDialog } from "./manual-invite-dialog";
import { MatchingPanel } from "./matching-panel";
import { OrderNotesTab } from "./order-notes";
import { OrderQuickActions } from "./order-quick-actions";
import { OrderQuotesTab } from "./order-quotes";
import { OrderStepper } from "./order-stepper";
import { Card, Field, StatusPill, canManualAssign, isNoTechnician } from "./order-ui";

type Tab = "info" | "quotes" | "history" | "notes";
const TABS: { key: Tab; label: string }[] = [
  { key: "info", label: "Thông tin" },
  { key: "quotes", label: "Báo giá" },
  { key: "history", label: "Lịch sử" },
  { key: "notes", label: "Ghi chú nội bộ" },
];

function HistoryTab({ orderId }: { orderId: string }) {
  const { data, error, loading, reload } = useAsync((s) => listOrderHistory(orderId, s), [orderId]);
  return (
    <Card className="p-4">
      <h3 className="mb-3 text-sm font-bold">Lịch sử trạng thái và phân công</h3>
      {loading && !data && <p className="py-4 text-center text-slate-500">Đang tải lịch sử…</p>}
      {error && (
        <p className="py-4 text-center text-red-600">
          {error} <button type="button" onClick={reload} className="font-semibold underline">Thử lại</button>
        </p>
      )}
      {data && data.length === 0 && <p className="py-4 text-center text-slate-500">Đơn chưa có lịch sử.</p>}
      <ol className="grid gap-3.5">
        {data?.map((h) => (
          <li key={h.id} className="grid grid-cols-[110px_1fr] gap-2.5 text-[13px]">
            <time className="text-[11.5px] text-slate-500">{fmtDateTime(h.at)}</time>
            <span>
              {h.title}
              {h.detail && <span className="block text-[11.5px] text-slate-600">{h.detail}</span>}
              {h.actor && <span className="block text-[11px] text-slate-500">Bởi {h.actor}</span>}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function OrderDetail({
  id,
  readOnly = false,
  basePath = "/operator/orders",
}: {
  id: string;
  /** true: chỉ xem (dùng cho admin), ẩn mọi thao tác điều phối và ghi dữ liệu */
  readOnly?: boolean;
  basePath?: string;
}) {
  const { show, node } = useToast();
  const { data: order, error, loading, reload } = useAsync((s) => getOrder(id, s), [id]);
  const [tab, setTab] = useState<Tab>("info");
  const [inviting, setInviting] = useState(false);
  const [matchingKey, setMatchingKey] = useState(0);

  const tabs = readOnly ? TABS.filter((t) => t.key !== "notes") : TABS;

  const back = (
    <nav aria-label="Điều hướng" className="flex flex-wrap items-center gap-3 text-[13px]">
      <Link
        href={basePath}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50"
      >
        <ArrowLeft className="size-4" /> Quay lại danh sách
      </Link>
      <p className="text-slate-500">
        <Link href={basePath} className="hover:text-slate-800 hover:underline">Tất cả đơn hàng</Link>
        <span className="mx-1.5">›</span>
        <span className="font-semibold text-slate-800">#{order?.code ?? id}</span>
      </p>
    </nav>
  );

  if (!order) {
    return (
      <div className="grid content-start gap-4">
        {back}
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-12 text-center text-slate-500">
          {loading && "Đang tải đơn hàng…"}
          {error && (
            <>
              <b className="mb-1 block text-red-600">Không tải được đơn #{id}</b>
              <span className="mb-3 block">{error}</span>
              <button type="button" onClick={reload} className="rounded-lg border border-slate-200 px-4 py-1.5 text-[13px] font-semibold hover:bg-slate-50">
                Thử lại
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const done = order.status === "done";
  const tech = techLabel(order);

  // Dùng mã trạng thái gốc của backend, không dùng order.status (đã gộp nhóm:
  // NO_TECHNICIAN_FOUND bị gộp vào "pending" nên vẫn hiện nút mời thợ).
  const invitable = canManualAssign(order.statusRaw); // backend chỉ nhận lời mời ở trạng thái này
  const canInvite = !readOnly && invitable;
  const noTechnician = isNoTechnician(order.statusRaw); // đã hết thời gian tìm thợ thủ công
  // Có thay đổi báo giá chờ duyệt: đơn đang thực hiện và phiên bản báo giá mới hơn phiên bản đã duyệt
  const quoteChange =
    order.status === "running" &&
    order.quoteRevision != null &&
    order.quoteRevision > (order.approvedQuoteRevision ?? 0)
      ? { revision: order.quoteRevision }
      : null;
  return (
    <div className="grid content-start gap-4">
      {back}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900">#{order.code}</h1>
          <StatusPill status={order.status} raw={order.statusRaw} />
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">{order.service}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <OrderQuickActions
              order={order}
              quoteChange={quoteChange}
              onDone={(m) => {
                show(m);
                reload();
              }}
            />
          )}
          {!readOnly && (
            <CancelOrderButton
              order={order}
              onDone={(m) => {
                show(m);
                reload();
              }}
            />
          )}
          {canInvite && (
            <button
              type="button"
              onClick={() => setInviting(true)}
              className="rounded-lg bg-orange-500 px-4 py-2 text-[13px] font-semibold text-white hover:bg-orange-600"
            >
              Tìm thợ thủ công
            </button>
          )}
          {noTechnician && (
            <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">
              Đã hết thời gian tìm thợ thủ công
            </span>
          )}
        </div>
      </div>

      <Card><OrderStepper step={order.step} done={done} /></Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 gap-4">
          <div role="tablist" className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`min-w-fit flex-1 rounded-lg px-3 py-2 text-[13px] font-semibold ${
                  tab === t.key ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "info" && (
            <>
              <Card className="grid gap-3.5 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold"><UserRound className="size-4 text-orange-500" /> Thông tin khách hàng</h3>
                <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
                  <Field label="Họ và tên">{order.customer}</Field>
                  <Field label="Số điện thoại liên hệ">{order.phone}</Field>
                  <Field label="Địa chỉ thực hiện" className="sm:col-span-2">
                    <span className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-medium">
                      <MapPin className="size-4 shrink-0 text-orange-500" /> {order.address}
                    </span>
                  </Field>
                  <Field label="Giờ hẹn dịch vụ">
                    <span className="inline-flex items-center gap-1.5"><Clock className="size-4 text-emerald-600" /> {scheduleLabel(order)}</span>
                  </Field>
                  <Field label="Loại giờ hẹn">{order.requestedTimeType ?? "—"}</Field>
                  <Field label="Ngày tạo yêu cầu">{fmtDateTime(order.createdAt)}</Field>
                  <Field label="Phường/xã">{(order as Order & { wardName?: string | null }).wardName ?? order.wardCode ?? "—"}</Field>
                  <Field label="Mô tả sự cố của khách" className="sm:col-span-2">
                    <span className="block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-medium italic">
                      {order.note ? `“${order.note}”` : "Khách chưa mô tả."}
                    </span>
                  </Field>
                  {order.customerNote && (
                    <Field label="Ghi chú thêm của khách" className="sm:col-span-2">
                      <span className="block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-medium">{order.customerNote}</span>
                    </Field>
                  )}
                </dl>

                {order.media.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[11px] text-slate-500">Hình ảnh, video khách gửi</div>
                    <ul className="flex flex-wrap gap-2">
                      {order.media.map((m) => (
                        <li key={m.url}>
                          <a href={m.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200">
                            {(m.type ?? "").toLowerCase().includes("video") ? (
                              <span className="grid size-20 place-items-center bg-slate-100 text-[11px] font-semibold">Video</span>
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={m.url} alt="Ảnh sự cố khách gửi" className="size-20 object-cover" />
                            )}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>

              <Card className="grid gap-3.5 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold"><Wrench className="size-4 text-orange-500" /> Kỹ thuật viên phụ trách</h3>
                {tech ? (
                  <div className="flex flex-wrap items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <span className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-amber-300 font-bold text-white">
                      {order.techName?.split(" ").slice(-1)[0]?.[0] ?? "K"}
                    </span>
                    <div className="min-w-40 flex-1">
                      <b>{tech}</b>
                      <div className="text-[11px] text-slate-500">{order.techPhone ?? "Chưa có số điện thoại"}</div>
                    </div>
                    {order.techPhone && (
                      <a
                        href={`tel:${order.techPhone.replace(/\D/g, "")}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold hover:bg-slate-50"
                      >
                        <Phone className="size-4" /> Gọi KTV
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="py-6 text-center text-slate-500">
                    <b className="mb-1 block text-slate-800">Chưa có KTV nhận đơn</b>
                    {invitable
                      ? readOnly
                        ? "Đơn đang chờ nhân viên vận hành tìm thợ thủ công."
                        : "Bấm “Tìm thợ thủ công” để mời thợ báo giá."
                      : noTechnician
                        ? "Đã hết thời gian tìm thợ thủ công, đơn không còn nhận lời mời."
                        : "Đơn không có thông tin phân công."}
                  </p>
                )}
              </Card>

              <Card className="grid gap-3 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold"><Clock className="size-4 text-orange-500" /> Mốc thời gian thực hiện</h3>
                <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
                  <Field label="KTV bắt đầu di chuyển">{fmtDateTime(order.travellingStartedAt)}</Field>
                  <Field label="KTV đã đến">{fmtDateTime(order.arrivedAt)}</Field>
                  <Field label="Bắt đầu sửa chữa">{fmtDateTime(order.repairStartedAt)}</Field>
                  <Field label="Hoàn thành">{fmtDateTime(order.completedAt)}</Field>
                </dl>
              </Card>
            </>
          )}

          {tab === "quotes" && <OrderQuotesTab orderId={order.id} />}
          {tab === "history" && <HistoryTab orderId={order.id} />}
          {tab === "notes" && !readOnly && <OrderNotesTab orderId={order.id} />}
        </div>

        <aside className="grid gap-4">
          <div className="grid gap-2.5 rounded-xl bg-slate-900 p-4 text-white">
            <div className="text-[10.5px] text-slate-300">TỔNG TIỀN ĐƠN HÀNG</div>
            <div className="text-2xl font-bold">{formatVnd(order.price)}</div>
            <div className="rounded-lg bg-slate-800 px-2.5 py-2 text-[11.5px]">
              {order.price === null ? "Giá cuối được cập nhật khi khách chọn báo giá." : "Giá cuối của đơn (final_amount)."}
            </div>
          </div>

          {order.status === "pending" && <MatchingPanel orderId={order.id} refreshKey={matchingKey} />}

          <Card className="grid gap-2 p-3.5 text-xs">
            <div className="font-bold">Thông tin đơn</div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Mã trạng thái:</span><span className="break-all text-right">{order.statusRaw || "—"}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Trạng thái tìm thợ:</span><span className="break-all text-right">{order.matchingStatus ?? "—"}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Cập nhật lần cuối:</span><span className="text-right">{fmtDateTime(order.updatedAt)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Mã nội bộ:</span><span className="break-all text-right">{order.id}</span></div>
          </Card>
        </aside>
      </div>

      {!readOnly && (
        <ManualInviteDialog
          key={inviting ? order.id : "closed"}
          target={inviting && canInvite ? { id: order.id, code: order.code, address: order.address } : null}
          onClose={() => setInviting(false)}
          onSent={(msg) => {
            setInviting(false);
            setMatchingKey((k) => k + 1);
            reload();
            show(msg);
          }}
          onExpired={reload}
        />
      )}
      {node}
    </div>
  );
}