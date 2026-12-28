export interface TechnicianOrderMetric {
  technicianId: number
  total: number
  completed: number
  cancelled: number
  grossRevenue: number
}

export async function getTechnicianOrderMetrics(
  ids: number[],
  start: string,
  end: string,
): Promise<TechnicianOrderMetric[]> {
  if (ids.length === 0) return []
  const sp = new URLSearchParams()
  ids.forEach((id) => sp.append("ids", String(id)))
  sp.set("start", start)
  sp.set("end", end)
  const res = await fetch(`/api/admin/technician-metrics/orders?${sp.toString()}`, {
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}