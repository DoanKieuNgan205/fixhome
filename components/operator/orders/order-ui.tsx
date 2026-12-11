// components/operator/orders/order-ui.tsx
import type { ReactNode } from "react";
import {
  CANCEL_SOURCE_LABEL,
  PAY_LABEL,
  STATUS_LABEL,
  type CancelSource,
  type OrderStatus,
  type PayState,
  type RefundState,
  type Technician,
} from "@/lib/operator/order-types";

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-violet-50 text-violet-700",
  running: "bg-amber-50 text-amber-700",
  done: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-600",
};

/** Mã backend: đã hết thời gian tìm thợ, nhóm "pending" không phản ánh đúng. */
export const NO_TECH_RAW = "NO_TECHNICIAN_FOUND";
export const isNoTechnician = (raw?: string | null) => (raw ?? "").toUpperCase() === NO_TECH_RAW;

/** Chỉ đơn ở trạng thái này mới còn mời được thợ thủ công (backend từ chối các trạng thái khác). */
export const MANUAL_ASSIGN_RAW = "WAITING_MANUAL_ASSIGNMENT";
export const canManualAssign = (raw?: string | null) => (raw ?? "").toUpperCase() === MANUAL_ASSIGN_RAW;

/** Các mã backend thuộc nhóm "pending" (đã thấy trong lịch sử đơn). Mã nào chưa có sẽ dùng nhãn chung. */
const PENDING_RAW_LABEL: Record<string, string> = {
  SEARCHING: "Đang tìm thợ",
  WAITING_QUOTES: "Chờ báo giá",
  WAITING_MANUAL_ASSIGNMENT: "Chờ phân công",
};

/**
 * Truyền thêm `raw` (order.statusRaw) để phân biệt đơn "Không tìm được thợ"
 * với đơn "Chờ phân công", vì cả hai đều thuộc nhóm "pending".
 */
export function StatusPill({ status, raw }: { status: OrderStatus; raw?: string | null }) {
  const noTech = isNoTechnician(raw);
  const style = noTech ? "bg-red-50 text-red-600" : STATUS_STYLE[status];
  // Nhóm "pending" gồm nhiều mã backend khác nhau: ưu tiên nhãn theo mã gốc nếu biết.
  const rawLabel = status === "pending" ? PENDING_RAW_LABEL[(raw ?? "").toUpperCase()] : undefined;
  const label = noTech ? "Không tìm được thợ" : (rawLabel ?? STATUS_LABEL[status]);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export function PayTag({ pay }: { pay: PayState }) {
  return (
    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
      {PAY_LABEL[pay]}
    </span>
  );
}

const SOURCE_STYLE: Record<CancelSource, string> = {
  customer: "bg-indigo-50 text-indigo-700",
  ktv: "bg-amber-50 text-amber-700",
  system: "bg-red-50 text-red-600",
};

export function SourceChip({ source }: { source: CancelSource }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${SOURCE_STYLE[source]}`}>
      {CANCEL_SOURCE_LABEL[source]}
    </span>
  );
}

const REFUND_TEXT: Record<RefundState, string> = {
  none: "",
  pending: "Chờ hoàn tiền",
  approved: "Đã hoàn tiền",
  denied: "Đã từ chối hoàn",
};

export function RefundNote({ refund }: { refund: RefundState }) {
  if (refund === "none") return null;
  return (
    <span className={`mt-1 block text-[11px] ${refund === "pending" ? "font-semibold text-amber-700" : "text-slate-500"}`}>
      {REFUND_TEXT[refund]}
    </span>
  );
}

export function TechCell({ tech }: { tech: Technician | null }) {
  if (!tech) return <span className="text-xs text-slate-400">Chưa phân công</span>;
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-blue-50 text-[10px] font-bold text-blue-700">
        {tech.initials}
      </span>
      <div className="leading-tight">
        <div className="text-[13px] font-semibold text-slate-900">{tech.name}</div>
        <div className="text-[11px] text-slate-500">Sẵn sàng</div>
      </div>
    </div>
  );
}

/** Cặp nhãn / giá trị dùng trong thẻ chi tiết. */
export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="mb-0.5 text-[11px] text-slate-500">{label}</dt>
      <dd className="text-[13px] font-semibold text-slate-900">{children}</dd>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white ${className}`}>{children}</section>;
}