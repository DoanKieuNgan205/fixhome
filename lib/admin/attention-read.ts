import "server-only"
import type { AttentionItem } from "@/components/admin/dashboard/attention-panel"
import { getApplicationCounts } from "@/lib/api/operator-technicians-read"

async function safeCount(fn: () => Promise<number | null | undefined>): Promise<number | null> {
  try {
    const n = await fn()
    return typeof n === "number" ? n : null
  } catch {
    return null
  }
}

export async function getAttention(): Promise<AttentionItem[]> {
  const [techs] = await Promise.all([
    safeCount(async () => (await getApplicationCounts()).pending),
    // TODO rút ví: cần đường dẫn backend, xem bên dưới
  ])

  return [
    { key: "tech", label: "Hồ sơ KTV chờ duyệt", hint: "Cần xét duyệt hồ sơ chuyên môn", href: "/admin/technicians", tone: "blue", count: techs },
    // { key: "wd1", label: "Rút ví chờ duyệt", ... }   mở khi có nguồn rút ví
    // { key: "wd2", label: "Chờ chuyển khoản", ... }
  ]
}