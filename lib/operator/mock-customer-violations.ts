// lib/operator/mock-violations.ts
// Dữ liệu mẫu hồ sơ vi phạm của khách hàng. Gọi sau `await connection()` vì dùng giờ hiện tại.
import type { CaseAction, Evidence, SourceKind, ViolationCase, VType } from "./customer-violation-types"

const MIN = 60000
const iso = (now: number, ago: number) => new Date(now - ago * MIN).toISOString()

type Seed = {
  n: number; ago: number; type: VType; desc: string; order: [string, string]; src: SourceKind; srcName?: string; srcRef?: string
  prior: number; cust: [string, string, string, string, string, "active" | "suspended" | "banned"]; // code, name, phone, district, city, status
}

const PENDING: Seed[] = [
  { n: 8891, ago: 40, type: "unpaid", desc: "Từ chối trả phí kiểm tra cho KTV. Khách từ chối trả phí kiểm tra tủ lạnh Hitachi dù đã đồng ý trên app, không phản hồi cuộc gọi xác nhận từ tổng đài CSKH.",
    order: ["HF-8921", "Sửa tủ lạnh Hitachi"], src: "ktv", srcName: "Lê Hoàng Nam", srcRef: "KV-370", prior: 3, cust: ["KH-10182", "Phạm Quốc Việt", "0977204318", "Bình Thạnh", "TP.HCM", "active"] },
  { n: 8890, ago: 120, type: "harassment", desc: "KTV báo nhận tin nhắn từ khách có lời lẽ thiếu tôn trọng và đe dọa khi KTV từ chối giảm giá.",
    order: ["HF-8877", "Sửa máy giặt LG"], src: "ktv", srcName: "Trần Văn Cường", srcRef: "KV-8842", prior: 1, cust: ["KH-9987", "Bùi Đình Trọng", "0966882882", "Đống Đa", "Hà Nội", "active"] },
  { n: 8889, ago: 300, type: "repeated_cancel", desc: "Hủy 5 đơn trong 7 ngày, phần lớn hủy khi KTV đã trên đường tới.",
    order: ["HF-8860", "Nạp gas R32 Funiki"], src: "system", prior: 0, cust: ["KH-10831", "Trịnh Quốc Đạt", "0978334334", "Quận 3", "TP.HCM", "active"] },
  { n: 8888, ago: 1500, type: "fake_info", desc: "Số điện thoại và địa chỉ cung cấp khi đặt đơn không tồn tại, KTV không thể liên lạc.",
    order: ["HF-8842", "Sửa điều hòa Daikin"], src: "staff", srcName: "Bích Ngọc", prior: 0, cust: ["KH-10812", "Lê Văn Hùng", "0933812812", "Ninh Kiều", "Cần Thơ", "active"] },
  { n: 8887, ago: 1700, type: "fraud", desc: "Báo hỏng giả để nhận bảo hành nhiều lần cho cùng một thiết bị.",
    order: ["HF-8790", "Bảo hành tủ lạnh Panasonic"], src: "system", prior: 2, cust: ["KH-10866", "Hoàng Minh Khôi", "0903556665", "Thủ Đức", "TP.HCM", "suspended"] },
  { n: 8886, ago: 2900, type: "repeated_cancel", desc: "Hủy 4 đơn sau khi KTV đã đến nơi, không thanh toán phí đi lại.",
    order: ["HF-8755", "Sửa quạt điều hòa"], src: "ktv", srcName: "Võ Văn Tài", srcRef: "KV-7001", prior: 1, cust: ["KH-9954", "Đỗ Thị Lan", "0944723723", "Quận 7", "TP.HCM", "active"] },
]

const FILES_MAIN: Omit<Evidence, "id">[] = [
  { name: "bien-ban-kiem-tra.jpg", size: "1.8 MB", kind: "ktv", ext: "jpg", at: "" },
  { name: "ghi-am-cuoc-goi.mp3", size: "2.4 MB", kind: "cskh", ext: "mp3", at: "" },
  { name: "anh-chup-tin-nhan-zalo.png", size: "950 KB", kind: "screenshot", ext: "png", at: "" },
]

function make(now: number, s: Seed): ViolationCase {
  const code = `VP-2024-${s.n}`
  const created = iso(now, s.ago)
  const files: Evidence[] = (s.n === 8891 ? FILES_MAIN : FILES_MAIN.slice(0, 1 + (s.n % 3))).map((f, i) => ({ ...f, id: `${code}-f${i + 1}`, at: iso(now, s.ago - 5 * i) }))
  return {
    code, type: s.type, description: s.desc, order: { code: s.order[0], title: s.order[1], at: iso(now, s.ago + 2000) },
    source: { kind: s.src, name: s.srcName, ref: s.srcRef }, createdAt: created, priorCount: s.prior,
    customer: { code: s.cust[0], name: s.cust[1], phone: s.cust[2], district: s.cust[3], city: s.cust[4], status: s.cust[5], registeredAt: "2023-03-14T03:00:00.000Z" },
    files, status: "pending",
  }
}

const NAMES = ["Nguyễn Văn An", "Trần Thị Bình", "Lê Hoàng Cường", "Phạm Minh Dũng", "Võ Thị Em", "Đặng Quang Giang", "Bùi Thu Hạnh"]
const TYPES: VType[] = ["unpaid", "harassment", "repeated_cancel", "fake_info", "fraud", "other"]

function build(now: number): ViolationCase[] {
  const resolved: ViolationCase[] = Array.from({ length: 34 }, (_, i) => {
    const seed: Seed = {
      n: 8850 - i, ago: 4000 + i * 700, type: TYPES[i % 6], desc: "Hồ sơ đã được thẩm định và xử lý theo quy định.", order: [`HF-${8700 - i}`, "Sửa điện máy gia dụng"],
      src: (["ktv", "system", "staff"] as const)[i % 3], srcName: "Đỗ Văn Hải", srcRef: "KV-5001", prior: i % 3,
      cust: [`KH-${9100 + i}`, NAMES[i % 7], `09${String(10000000 + ((i * 7919) % 89999999)).slice(0, 8)}`, "Quận 1", "TP.HCM", "active"],
    }
    const c = make(now, seed)
    const kind: CaseAction["kind"] = i < 12 ? "suspend" : i < 27 ? "ban" : "dismiss"
    const base = { autoUnlock: true, reason: "Vi phạm quy định", note: "", at: iso(now, 3900 + i * 700), by: "Minh Đức" }
    c.status = "resolved"
    c.action = kind === "suspend"
      ? { ...base, kind, days: 30, until: new Date(now + (30 - i) * 86400000).toISOString() }
      : { ...base, kind }
    return c
  })
  return [...PENDING.map((s) => make(now, s)), ...resolved]
}

type G = typeof globalThis & { __VIOLATIONS__?: ViolationCase[] }
const g = globalThis as G
export function allCases(): ViolationCase[] {
  return (g.__VIOLATIONS__ ??= build(Date.now()))
}