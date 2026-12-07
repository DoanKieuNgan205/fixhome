// components/operator/orders/order-detail.tsx
"use client";

import { ArrowLeft, Clock, MapPin, Phone, UserRound, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useReducer, useState } from "react";
import { advanceOrder } from "@/lib/operator/order-actions";
import { getOrder, getTech } from "@/lib/operator/order-read";
import { DAY_LABEL, ORDER_STEPS, formatVnd, type Order } from "@/lib/operator/order-types";
import { useToast } from "@/components/operator/shared/use-toast";
import { CancelOrderDialog } from "./cancel-order-dialog";
import { OrderStepper } from "./order-stepper";
import { Card, Field, StatusPill } from "./order-ui";

type Tab = "info" | "money" | "history";
const TABS: { key: Tab; label: string }[] = [
  { key: "info", label: "Thông tin" },
  { key: "money", label: "Giá & thu tiền" },
  { key: "history", label: "Lịch sử" },
];

function historyOf(o: Order): [string, string][] {
  return [
    ["14:05", "KTV check-in tại nơi làm việc (GPS trùng khớp)"],
    ["13:50", "Khách đồng ý giá sửa chữa"],
    ["13:40", "KTV báo giá sau khi kiểm tra"],
    ["13:10", "KTV đang trên đường đến"],
    ["12:35", `Điều phối viên phân công đơn ${o.code}`],
  ];
}

export function OrderDetail({ code }: { code: string }) {
  const router = useRouter();
  const { show, node } = useToast();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [tab, setTab] = useState<Tab>("info");
  const [cancelling, setCancelling] = useState(false);

  const order = getOrder(code);
  if (!order) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-12 text-center text-slate-500">
        <b className="mb-1 block text-slate-800">Không tìm thấy đơn #{code}</b>
        <Link href="/operator/orders" className="text-blue-600 hover:underline">Quay lại danh sách</Link>
      </div>
    );
  }

  const tech = getTech(order.techId);
  const done = order.status === "done";
  const canAdvance = !done && order.step < 6;

  const advance = () => {
    const o = advanceOrder(order.code);
    if (o) show(`Đã cập nhật: ${ORDER_STEPS[Math.max(o.step, 1) - 1]}`);
    refresh();
  };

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
                <Link href="/operator/orders" className="hover:text-slate-800 hover:underline">
                Tất cả đơn hàng
                </Link>
                <span className="mx-1.5">›</span>
                <span className="font-semibold text-slate-800">#{order.code}</span>
            </p>
            </nav>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900">#{order.code}</h1>
          <StatusPill status={order.status} />
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
            {order.service.split(" (")[0]}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAdvance && (
            <button type="button" onClick={advance} className="rounded-lg bg-orange-500 px-4 py-2 text-[13px] font-semibold text-white hover:bg-orange-600">
              Chuyển sang bước {order.step + 1}: {ORDER_STEPS[order.step]}
            </button>
          )}
          {!done && (
            <button type="button" onClick={() => setCancelling(true)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold hover:bg-slate-50">
              Hủy đơn
            </button>
          )}
        </div>
      </div>

      <Card><OrderStepper step={order.step} done={done} /></Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 gap-4">
          <div role="tablist" className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 rounded-lg px-3 py-2 text-[13px] font-semibold ${tab === t.key ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}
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
                    <span className="inline-flex items-center gap-1.5"><Clock className="size-4 text-emerald-600" /> {order.slot} {DAY_LABEL[order.day]}</span>
                  </Field>
                  <Field label="Phương thức thanh toán">
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium">100% Tiền mặt cho KTV</span>
                  </Field>
                  <Field label="Mô tả sự cố của khách" className="sm:col-span-2">
                    <span className="block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-medium italic">“{order.note}”</span>
                  </Field>
                </dl>
              </Card>

              <Card className="grid gap-3.5 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold">
                  <Wrench className="size-4 text-orange-500" /> Kỹ thuật viên phụ trách
                  {tech && order.status === "running" && (
                    <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">Đang làm tại nhà khách</span>
                  )}
                </h3>
                {tech ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <span className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-amber-300 font-bold text-white">{tech.initials}</span>
                      <div className="min-w-40 flex-1">
                        <b>{tech.name}</b> <span className="text-[11px] text-slate-500">#{tech.id}</span>
                        <div className="text-[11px] text-slate-500">★ {tech.rating} · Đã hoàn thành {tech.jobsDone} đơn</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Liên hệ KTV</div>
                        <b>{tech.phone}</b>
                      </div>
                      <a
                        href={`tel:${tech.phone.replace(/\D/g, "")}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold hover:bg-slate-50"
                      >
                        <Phone className="size-4" /> Gọi KTV
                      </a>
                    </div>
                    <dl className="grid gap-3 sm:grid-cols-3">
                      <Field label="Khoảng cách di chuyển">1.8 km</Field>
                      <Field label="Thời điểm check-in">14:02 Hôm nay</Field>
                      <Field label="Hub phụ trách KTV">{tech.hub}</Field>
                    </dl>
                  </>
                ) : (
                  <p className="py-6 text-center text-slate-500">
                    <b className="mb-1 block text-slate-800">Chưa có KTV nhận đơn</b>
                    Vào Điều phối KTV để gán thợ cho đơn này.
                  </p>
                )}
              </Card>
            </>
          )}

          {tab === "money" && (
            <Card className="grid gap-3.5 p-4">
              <h3 className="text-sm font-bold">Giá & thu tiền</h3>
              <dl className="grid gap-3 sm:grid-cols-2">
                <Field label="Phương thức">Tiền mặt 100%</Field>
                <Field label="Tổng tiền">{formatVnd(order.price)}</Field>
                <Field label="Trạng thái thu">{order.pay === "paid" ? "Đã thu" : "Chưa thu"}</Field>
                <Field label="Nộp về Hub">{done ? "Chờ đối soát" : "Chưa nộp két Hub"}</Field>
              </dl>
              {!done && <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs">Giá cuối được cập nhật khi KTV hoàn tất công việc và khách xác nhận.</p>}
            </Card>
          )}

          {tab === "history" && (
            <Card className="p-4">
              <h3 className="mb-3 text-sm font-bold">Lịch sử đơn</h3>
              <ol className="grid gap-3.5">
                {historyOf(order).map(([t, text]) => (
                  <li key={t} className="grid grid-cols-[56px_1fr] gap-2.5 text-[13px]">
                    <time className="text-[11.5px] text-slate-500">{t}</time>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>

        <aside className="grid gap-4">
          <div className="grid gap-2.5 rounded-xl bg-slate-900 p-4 text-white">
            <div className="flex justify-between text-[10.5px] text-slate-300">
              <span>TỔNG TIỀN ĐƠN HÀNG</span>
              <span className="rounded-md border border-slate-700 bg-slate-800 px-1.5">CASH ONLY</span>
            </div>
            <div className="text-2xl font-bold">{formatVnd(order.price)}</div>
            <div className="rounded-lg bg-slate-800 px-2.5 py-2 text-[11.5px]">Phương thức: Tiền mặt 100%</div>
            <div className="rounded-lg bg-slate-800 px-2.5 py-2 text-[11.5px]">
              {done ? "Đối soát theo quy trình Hub." : "Tiền mặt KTV thu trực tiếp. Chưa nộp két Hub."}
            </div>
          </div>
          <Card className="grid gap-2 p-3.5 text-xs">
            <div className="flex justify-between font-bold">Đặc tả ca sửa chữa <span className="font-normal text-slate-500">#{order.code}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Điều phối viên:</span> Trần Minh Đức</div>
            <div className="flex justify-between"><span className="text-slate-500">Nguồn tiếp nhận:</span> Khách tự đặt app</div>
            <div className="flex justify-between"><span className="text-slate-500">Khu vực hoạt động:</span> Hà Nội ({order.area})</div>
          </Card>
        </aside>
      </div>

      <CancelOrderDialog
        code={order.code}
        open={cancelling}
        onClose={() => setCancelling(false)}
        onCancelled={() => router.push("/operator/orders/cancelled")}
      />
      {node}
    </div>
  );
}