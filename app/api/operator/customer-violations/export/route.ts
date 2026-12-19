// app/api/operator/customer-violations/export/route.ts
import { type NextRequest } from "next/server"
import { filterCases } from "@/lib/operator/customer-violation-read"
import { SOURCE_LABEL, V_SHORT, actionText, type SourceKind, type VType } from "@/lib/operator/customer-violation-types"
import { maskPhone } from "@/lib/operator/support-types"

const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const tab = sp.get("tab") === "resolved" ? "resolved" : "pending"
  const type = (sp.get("type") ?? "") as VType | ""
  const source = (sp.get("source") ?? "") as SourceKind | ""
  const rows = filterCases({ tab, q: sp.get("q") ?? "", type: type || undefined, source: source || undefined })
  const lines = [
    ["Mã hồ sơ", "Mã KH", "Khách hàng", "SĐT", "Loại vi phạm", "Mô tả", "Đơn liên quan", "Nguồn", "Thời gian báo", "Kết quả"].map(esc).join(","),
    ...rows.map((c) => [c.code, c.customer.code, c.customer.name, maskPhone(c.customer.phone), V_SHORT[c.type], c.description, c.order.code, SOURCE_LABEL[c.source.kind], c.createdAt, c.action ? actionText(c.action) : "Chờ xử lý"].map(esc).join(",")),
  ]
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="khach-vi-pham.csv"', "Cache-Control": "no-store" },
  })
}