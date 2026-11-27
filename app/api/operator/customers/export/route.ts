// app/api/operator/customers/export/route.ts
// Xuất danh sách khách hàng (theo bộ lọc hiện tại) ra CSV mở được bằng Excel. SĐT được che.
import { type NextRequest } from "next/server"
import { filterCustomers } from "@/lib/operator/customer-read"
import { STATUS_LABEL, maskEmail, type CustStatus, type CustTab } from "@/lib/operator/customer-types"
import { maskPhone } from "@/lib/operator/support-types"

const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const tab = (["all", "active", "locked", "vip"].includes(sp.get("tab") ?? "") ? sp.get("tab") : "all") as CustTab
  const tier = sp.get("tier") === "vip" ? "vip" : sp.get("tier") === "regular" ? "regular" : undefined
  const st = sp.get("status")
  const status = st === "active" || st === "suspended" || st === "banned" ? (st as CustStatus) : undefined
  const rows = filterCustomers({ tab, q: sp.get("q") ?? "", city: sp.get("city") ?? "", tier, status })
  const lines = [
    ["Mã KH", "Họ tên", "SĐT", "Email", "Khu vực", "VIP", "Số lần khiếu nại", "Tài khoản"].map(esc).join(","),
    ...rows.map((c) => [c.code, c.name, maskPhone(c.phone), maskEmail(c.email), `${c.district}, ${c.city}`, c.vip ? "VIP" : "Thường", c.complaints, STATUS_LABEL[c.status]].map(esc).join(",")),
  ]
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="khach-hang.csv"', "Cache-Control": "no-store" },
  })
}