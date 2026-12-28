// Chạy ở trình duyệt, gọi qua proxy /api/operator/repair-orders
export async function expireManualAssignment(orderId: number | string): Promise<void> {
  let res: Response
  try {
    res = await fetch(
      `/api/operator/repair-orders/${encodeURIComponent(String(orderId))}/manual-assignment/expire`,
      { method: "POST", headers: { "Content-Type": "application/json" } },
    )
  } catch {
    throw new Error("Không kết nối được máy chủ. Vui lòng thử lại.")
  }
  if (res.ok) return

  const body = (await res.json().catch(() => null)) as { message?: string } | null
  const fallback: Record<number, string> = {
    403: "Bạn không có quyền kết thúc điều phối đơn này.",
    404: "Đơn không còn trong danh sách chờ tìm thợ thủ công.",
    409: "Đơn đã được xử lý hoặc không còn ở trạng thái chờ tìm thợ thủ công.",
  }
  throw new Error(body?.message || fallback[res.status] || `Không thực hiện được (${res.status}).`)
}