"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Briefcase, ChevronDown, Plus } from "lucide-react"
import { operatorMenu } from "@/lib/operator/menu"
import { LogoutButton } from "@/components/shared/logout-button"
import { initials } from "@/lib/admin/customer-utils"
import { useCurrentUser } from "@/components/shared/current-user"
import { useTr } from "@/lib/i18n/use-tr"

const tr = useTr()

export function OperatorSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const me = useCurrentUser()
  const meName = me?.name?.trim() || "Tài khoản"

  // Trạng thái đóng/mở do người dùng bấm, theo từng mục (key = href của mục cha).
  // Mục nào chưa bấm thì tự mở khi đang ở một trang con của nó.
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({})

  /*const isChildActive = (href: string, siblings: { href: string }[] = []) => {
    const match = (h: string) => pathname === h || pathname.startsWith(h + "/")
    if (!match(href)) return false
    // không active nếu có mục anh em khớp cụ thể hơn
    return !siblings.some((s) => s.href.length > href.length && match(s.href))
  }*/

  // Gom mọi href của menu (mục cha và mục con), mục khớp dài nhất là mục đang active.
const allHrefs = operatorMenu.flatMap((m) => [
  m.href,
  ...("children" in m && m.children ? m.children.map((c) => c.href) : []),
])
const matches = (h: string) => pathname === h || pathname.startsWith(h + "/")
const bestHref = allHrefs.filter(matches).sort((a, b) => b.length - a.length)[0]

const isChildActive = (href: string, _siblings?: unknown) => href === bestHref

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-navy text-slate-300 md:flex">

      {/* LOGO */}
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-cta text-white">
          <Briefcase className="size-5" />
        </div>

        <div className="leading-tight">
          <div className="font-bold text-white">FixHome</div>
        </div>
      </div>

      {/* BUTTON TẠO ĐƠN */}
      <div className="px-4">
        <Link
          href="/operator/orders/create"
          onClick={(e) => {
            e.preventDefault()
            // `new` đổi mỗi lần bấm, nên page.tsx dùng làm key để wizard mount lại với state trống
            router.push(`/operator/orders/create?new=${Date.now()}`)
          }}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-cta text-sm font-semibold text-white transition hover:opacity-90"
        >
          <Plus className="size-4" /> Tạo đơn hộ khách
        </Link>
      </div>

      {/* MENU */}
      <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3">

        {operatorMenu.map((item) => {

          // MỤC CÓ MENU CON (Quản lý KTV, Chăm sóc KH, ...)
          if ("children" in item && item.children?.length) {
            const groupActive = item.children.some((c) => isChildActive(c.href, item.children))
            const isOpen = openMap[item.href] ?? groupActive

            return (
              <div key={item.href}>

                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setOpenMap((m) => ({ ...m, [item.href]: !isOpen }))
                  }
                  className={`flex w-full items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-left text-[13px] transition ${
                    groupActive
                      ? "border-cta bg-white/10 text-white"
                      : "border-transparent hover:bg-white/5"
                  }`}
                >
                  <item.icon
                    className={`size-4 ${groupActive ? "text-cta" : ""}`}
                  />

                  <span className="flex-1">{item.title}</span>

                  {"badge" in item && item.badge && (
                    <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-semibold text-white">
                      {item.badge}
                    </span>
                  )}

                  <ChevronDown
                    className={`size-3.5 text-slate-400 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* DANH SÁCH MENU CON */}
                <div
                  className={`grid transition-all duration-200 ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="ml-5 mt-1 space-y-1 border-l border-white/10 pl-3">

                      {item.children.map((child) => {
                        const childActive = isChildActive(child.href, item.children)

                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            tabIndex={isOpen ? 0 : -1}
                            className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-xs transition ${
                              childActive
                                ? "bg-cta/15 font-semibold text-orange-400"
                                : "text-slate-400 hover:bg-white/5 hover:text-white"
                            }`}
                          >
                            <span className="truncate">{child.title}</span>

                            {"badge" in child && child.badge ? (
                              <span className="rounded-full bg-white/10 px-1.5 text-[10px] font-semibold text-slate-200">
                                {String(child.badge)}
                              </span>
                            ) : null}
                          </Link>
                        )
                      })}

                    </div>
                  </div>
                </div>

              </div>
            )
          }

          // CÁC MỤC KHÁC
                    // CÁC MỤC KHÁC
          const active =
            item.href === "/operator" ? pathname === "/operator" : item.href === bestHref

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-[13px] transition ${
                active
                  ? "border-cta bg-white/10 text-white"
                  : "border-transparent hover:bg-white/5"
              }`}
            >
              <item.icon
                className={`size-4 ${active ? "text-cta" : ""}`}
              />

              <span className="flex-1">{item.title}</span>

              {"badge" in item && item.badge && (
                <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-semibold text-white">
                  {item.badge}
                </span>
              )}

              {"hasChildren" in item && Boolean(item.hasChildren) && (
                <ChevronDown className="size-3.5 text-slate-500" />
              )}
            </Link>
          )
        })}

      </nav>

      {/* THÔNG TIN NHÂN VIÊN */}
            <div className="flex items-center gap-3 border-t border-white/10 p-4">
        <div className="flex size-9 items-center justify-center rounded-full bg-cta text-sm font-semibold text-white">
          {initials(meName)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-white">
            {meName}
          </div>

          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <span className="size-1.5 rounded-full bg-green-400" />
            Nhân viên vận hành
          </div>
        </div>

        <LogoutButton />
      </div>

    </aside>
  )
}