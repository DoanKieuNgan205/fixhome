// Chạy ở trình duyệt, gọi qua proxy /api/admin/technicians/{id}/status
export async function setTechnicianStatus(id: string, status: "active" | "suspended", reason: string) {
  let res: Response
  try {
    res = await fetch(`/api/admin/technicians/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, reason }),
    })
  } catch {
    throw new Error("Không kết nối được máy chủ. Vui lòng thử lại.")
  }
  if (res.ok) return
  const body = (await res.json().catch(() => null)) as { message?: string } | null
  const fallback: Record<number, string> = {
    403: "Bạn không có quyền khóa hoặc mở khóa kỹ thuật viên.",
    404: "Không tìm thấy kỹ thuật viên.",
    409: "Trạng thái tài khoản đã thay đổi, vui lòng tải lại trang.",
  }
  throw new Error(body?.message || fallback[res.status] || `Không thực hiện được (${res.status}).`)
}