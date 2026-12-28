export interface NotificationItem {
  id: number
  account_id: number
  type: string
  title: string
  body: string
  reference_type: string
  reference_id: number
  is_read: boolean
  created_at: string
  read_at: string | null
}

export interface NotificationsPage {
  content: NotificationItem[]
  page: number
  page_size: number
  total_elements: number
  total_pages: number
  is_first: boolean
  is_last: boolean
}

export async function getNotifications(params?: {
  is_read?: boolean
  page?: number
  page_size?: number
}): Promise<NotificationsPage> {
  const sp = new URLSearchParams()
  if (params?.is_read !== undefined) sp.set("is_read", String(params.is_read))
  if (params?.page !== undefined) sp.set("page", String(params.page))
  if (params?.page_size !== undefined) sp.set("page_size", String(params.page_size))
  const qs = sp.toString()
  const res = await fetch(`/api/notifications${qs ? `?${qs}` : ""}`, { cache: "no-store" })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function markNotificationRead(id: number): Promise<NotificationItem> {
  const res = await fetch(`/api/notifications/${id}/read`, { method: "PATCH" })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function markAllNotificationsRead(): Promise<void> {
  const res = await fetch("/api/notifications/read-all", { method: "PATCH" })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}