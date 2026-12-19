// lib/operator/order-export.ts
import { STATUS_LABEL, fmtDateTime, techLabel, type Order } from "./order-types";

const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export function ordersToCsv(rows: Order[]): string {
  const head = ["Mã đơn", "Khách hàng", "SĐT", "Dịch vụ", "Địa chỉ", "KTV", "Giờ hẹn", "Trạng thái", "Trạng thái tìm thợ"];
  const body = rows.map((o) =>
    [
      o.code, o.customer, o.phone, o.service, o.address, techLabel(o) ?? "",
      fmtDateTime(o.scheduledAt), STATUS_LABEL[o.status], o.matchingStatus ?? "",
    ].map(cell).join(","),
  );
  return [head.map(cell).join(","), ...body].join("\n");
}

/** Tải file CSV (có BOM để Excel đọc đúng tiếng Việt). */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}