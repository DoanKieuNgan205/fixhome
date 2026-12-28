import "server-only"
import { cookies } from "next/headers"
import { COOKIE } from "@/lib/auth/config"
import type { CurrentUser } from "@/components/shared/current-user"

/** Tên được lưu lúc đăng nhập. Trả null nếu chưa có. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const name = (await cookies()).get(COOKIE.name)?.value?.trim()
  return name ? { name } : null
}