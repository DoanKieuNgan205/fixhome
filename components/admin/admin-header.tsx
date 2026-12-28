"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, CheckCheck, RefreshCw } from "lucide-react"
import { adminMenu } from "@/lib/admin/menu"
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from "@/lib/api/notifications"

function capitalize(s: string) {
  const l = s.toLowerCase()
  return l.charAt(0).toUpperCase() + l.slice(1)
}

export function AdminHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const found = adminMenu
    .flatMap((s) => s.items.map((item) => ({ group: s.group, item })))
    .reverse()
    .find((x) => pathname.startsWith(x.item.href))

  const isHome = pathname === "/admin"

  const subTitle = pathname.startsWith("/admin/operators/")
    ? pathname.endsWith("/new")
      ? "Thêm nhân viên mới"
      : pathname.endsWith("/edit")
        ? "Chỉnh sửa nhân viên"
        : null
    : pathname.endsWith("/categories/new")
      ? "Thêm nhóm danh mục mới"
      : pathname.includes("/categories/") && pathname.endsWith("/edit")
        ? "Chỉnh sửa thông tin danh mục"
        : pathname.endsWith("/new")
          ? "Thêm thiết bị mới"
          : pathname.endsWith("/edit")
            ? "Chỉnh sửa thông tin thiết bị"
            : null

  const loadNotifications = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getNotifications({ page: 1, page_size: 20 })
      setItems(data.content ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được thông báo")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const unreadCount = items.filter((item) => !item.is_read).length

  const handleReadOne = async (item: NotificationItem) => {
    if (item.is_read) return
    try {
      const updated = await markNotificationRead(item.id)
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)))
    } catch {
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, is_read: true } : x)),
      )
    }
  }

  const handleReadAll = async () => {
    if (unreadCount === 0) return
    await markAllNotificationsRead()
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })))
  }

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-white px-6">
      <div className="flex items-center gap-2 text-sm">
        {isHome && <span className="font-semibold text-ink">Tổng quan hệ thống</span>}

        {found && !isHome && (
          <>
            <span className="text-muted">{capitalize(found.group)} &gt;</span>
            {subTitle ? (
              <>
                <Link href={found.item.href} className="text-muted hover:text-ink">
                  {found.item.title}
                </Link>
                <span className="text-muted">&gt;</span>
                <span className="font-semibold text-ink">{subTitle}</span>
              </>
            ) : (
              <span className="font-semibold text-ink">{found.item.title}</span>
            )}
          </>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <button
          onClick={loadNotifications}
          className="rounded-lg border border-line p-2 text-muted transition hover:bg-field"
          aria-label="Làm mới"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setOpen((prev) => !prev)}
            className="relative rounded-lg border border-line p-2 text-muted transition hover:bg-field"
            aria-label="Thông báo"
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 rounded-full bg-cta px-1 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="text-sm font-semibold text-ink">Thông báo</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleReadAll}
                    className="flex items-center gap-1 text-xs font-medium text-cta hover:underline"
                  >
                    <CheckCheck className="size-3.5" />
                    Đọc tất cả
                  </button>
                )}
              </div>

              <div className="max-h-96 divide-y divide-line overflow-y-auto">
                {loading && items.length === 0 && (
                  <p className="p-4 text-center text-xs text-muted">Đang tải...</p>
                )}
                {!loading && error && (
                  <p className="p-4 text-center text-xs text-red-500">{error}</p>
                )}
                {!loading && !error && items.length === 0 && (
                  <p className="p-4 text-center text-xs text-muted">Không có thông báo nào</p>
                )}
                {items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleReadOne(item)}
                    className={`w-full px-4 py-3 text-left transition hover:bg-field/60 ${
                      item.is_read ? "bg-white" : "bg-cta/5"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-sm ${
                          item.is_read ? "text-ink" : "font-semibold text-ink"
                        }`}
                      >
                        {item.title}
                      </span>
                      {!item.is_read && (
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-cta" />
                      )}
                    </div>
                    {item.body && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted">{item.body}</p>
                    )}
                    {item.created_at && (
                      <p className="mt-1 text-[11px] text-muted">
                        {new Date(item.created_at).toLocaleString("vi-VN")}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}