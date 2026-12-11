// app/api/admin/areas/export/route.ts
//import { filterAreas } from "@/lib/admin/areas-read"
import { getAllAreas } from "@/lib/admin/areas-read"
import { STATUS_LABEL, statusOf, type AreaFilterStatus } from "@/lib/admin/area-types"

const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
const OK: AreaFilterStatus[] = ["on", "no_tech", "off", "scheduled"]

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams
  const st = u.get("status") as AreaFilterStatus | null
    const rows = await getAllAreas({
    q: u.get("q") ?? undefined,
    city: u.get("city") ?? undefined,
    status: st && OK.includes(st) ? st : undefined,
    warn: u.get("warn") === "1",
  })
  const head = ["Mã", "Khu vực", "Tỉnh/Thành phố", "Số phường/xã", "KTV đăng ký", "KTV sẵn sàng", "Khách chờ", "Đơn 30 ngày", "Trạng thái"]
  const lines = rows.map((a) =>
    [a.code, a.name, a.city, a.wards, a.registered, a.ready, a.waiting, a.orders30d, STATUS_LABEL[statusOf(a)]].map(esc).join(","),
  )
  const csv = "﻿" + [head.map(esc).join(","), ...lines].join("\r\n")
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="khu-vuc-hoat-dong.csv"' },
  })
}