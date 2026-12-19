// app/api/admin/areas/export/route.ts
import { getAllAreas } from "@/lib/admin/areas-read"
import type { AreaFilterStatus } from "@/lib/admin/area-types"

const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
const OK: AreaFilterStatus[] = ["on", "off"]

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams
  const st = u.get("status") as AreaFilterStatus | null
  const rows = await getAllAreas({
    q: u.get("q") ?? undefined,
    city: u.get("city") ?? undefined,
    status: st && OK.includes(st) ? st : undefined,
    warn: false,
  })
  const head = ["Mã phường/xã", "Khu vực", "Tỉnh/Thành phố", "Trạng thái"]
  const lines = rows.map((a) =>
    [a.code, a.name, a.city, a.enabled ? "Đang bật" : "Đang tắt"].map(esc).join(","),
  )
  const csv = "\uFEFF" + [head.map(esc).join(","), ...lines].join("\r\n")
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="khu-vuc-hoat-dong.csv"' },
  })
}