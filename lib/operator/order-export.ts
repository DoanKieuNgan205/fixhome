// lib/operator/order-export.ts
import { DAY_LABEL, PAY_LABEL, STATUS_LABEL, type Order } from "./order-types";
import { getTech } from "./order-read";

const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export function ordersToCsv(rows: Order[]): string {
  const head = ["Mã đơn", "Khách hàng", "SĐT", "Dịch vụ", "KTV", "Giờ hẹn", "Trạng thái", "Tổng tiền", "Thu tiền mặt"];
  const body = rows.map((o) =>
    [
      o.code, o.customer, o.phone, o.service, getTech(o.techId)?.name ?? "",
      `${o.slot} ${DAY_LABEL[o.day]}`, STATUS_LABEL[o.status], o.price ?? "", PAY_LABEL[o.pay],
    ].map(cell).join(","),
  );
  return [head.map(cell).join(","), ...body].join("\n");
}

/** Tải file CSV (có BOM để Excel đọc đúng tiếng Việt). */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}