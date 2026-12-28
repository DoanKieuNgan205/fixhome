// lib/api/admin-technician-debt.ts

export type TechnicianDebtSummary = {
  technicianId: number
  outstandingAmount: number
  outstandingOrders: number
}

export type TechnicianDebtOrderItem = {
  orderId: number
  feeAmount: number
  collectedAmount: number
  outstandingAmount: number
  assessedAt: string
}

export type TechnicianDebtDetail = {
  summary: TechnicianDebtSummary
  orders: {
    items: TechnicianDebtOrderItem[]
    page: number
    pageSize: number
    totalItems: number
  }
}

/**
 * Lấy tổng công nợ của nhiều KTV cùng lúc (dùng cho bảng danh sách KTV)
 * GET /admin/technician-metrics/debt?ids=1&ids=2&ids=3
 */
export async function getTechniciansDebt(ids: number[]): Promise<TechnicianDebtSummary[]> {
  if (ids.length === 0) return []
  const qs = new URLSearchParams()
  ids.forEach((id) => qs.append("ids", String(id)))

  const res = await fetch(`/api/admin/technician-metrics/debt?${qs.toString()}`, {
    method: "GET",
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error(`Không tải được công nợ KTV (${res.status})`)
  }
  return res.json()
}

/**
 * Lấy chi tiết công nợ theo từng đơn hàng của 1 KTV
 * GET /admin/technician-metrics/debt/{id}?page=1&page_size=10
 */
export async function getTechnicianDebtDetail(
  technicianId: number,
  page = 1,
  pageSize = 10,
): Promise<TechnicianDebtDetail> {
  const qs = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })

  const res = await fetch(`/api/admin/technician-metrics/debt/${technicianId}?${qs.toString()}`, {
    method: "GET",
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error(`Không tải được chi tiết công nợ (${res.status})`)
  }
  return res.json()
}