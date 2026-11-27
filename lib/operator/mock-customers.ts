// lib/operator/mock-customers.ts
// Dữ liệu mẫu hồ sơ khách hàng (ngày cố định, không phụ thuộc giờ hiện tại).
import type { Address, Customer, CustStatus, Device, LinkedCase, OrderRow } from "./customer-types"

type Base = { n: number; name: string; vip?: boolean; phone: string; email: string; district: string; city: string; status?: CustStatus; complaints?: number }

const BASE: Base[] = [
  { n: 10234, name: "Nguyễn Mai Phương", vip: true, phone: "0988123456", email: "phuong.nguyen@gmail.com", district: "Quận 7", city: "TP.HCM", complaints: 1 },
  { n: 10198, name: "Vũ Hải Đăng", phone: "0912345789", email: "dang.vu@gmail.com", district: "Cầu Giấy", city: "Hà Nội" },
  { n: 10175, name: "Lê Thu Hà", phone: "0935112221", email: "ha.le@gmail.com", district: "Hải Châu", city: "Đà Nẵng" },
  { n: 10182, name: "Phạm Quốc Việt", phone: "0977204318", email: "viet.pham@gmail.com", district: "Bình Thạnh", city: "TP.HCM", status: "suspended", complaints: 3 },
  { n: 10866, name: "Hoàng Minh Khôi", vip: true, phone: "0903556665", email: "khoi.hoang@gmail.com", district: "Thủ Đức", city: "TP.HCM", complaints: 2 },
  { n: 10831, name: "Trịnh Quốc Đạt", phone: "0978334334", email: "dat.trinh@gmail.com", district: "Quận 3", city: "TP.HCM", complaints: 1 },
  { n: 9987, name: "Bùi Đình Trọng", phone: "0966882882", email: "trong.bui@gmail.com", district: "Đống Đa", city: "Hà Nội", status: "banned", complaints: 4 },
  { n: 9954, name: "Đỗ Thị Lan", phone: "0944723723", email: "lan.do@gmail.com", district: "Quận 7", city: "TP.HCM" },
]

const FIRST = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Võ", "Đặng", "Bùi", "Ngô", "Dương"]
const MID = ["Văn", "Thị", "Minh", "Quốc", "Hải", "Thu", "Gia", "Ngọc"]
const LAST = ["An", "Bình", "Cường", "Dũng", "Em", "Giang", "Hạnh", "Khánh", "Linh", "Nam", "Oanh", "Phúc", "Quân", "Sơn", "Tâm", "Uyên", "Vinh", "Yến"]
const PLACES: [string, string][] = [["Quận 1", "TP.HCM"], ["Quận 10", "TP.HCM"], ["Tân Bình", "TP.HCM"], ["Ba Đình", "Hà Nội"], ["Hai Bà Trưng", "Hà Nội"], ["Thanh Khê", "Đà Nẵng"], ["Ninh Kiều", "Cần Thơ"]]

const DEVICES: Device[] = [
  { name: "Điều hòa Daikin Inverter (1.5HP)", lastRepair: "Lần sửa cuối: 15/10/2026", note: "Vệ sinh máy, nạp gas", tag: "FTKC35UAVMV" },
  { name: "Máy giặt Electrolux 9kg cửa ngang", lastRepair: "Lần sửa cuối: 12/06/2026", note: "Vệ sinh lồng giặt", tag: "EWF9024D3WB" },
  { name: "Tủ lạnh Hitachi Inverter", lastRepair: "Lần sửa cuối: 02/03/2026", note: "Thay quạt dàn lạnh", tag: "R-FVX510PGV9" },
]
const SERVICES = ["Sửa board mạch máy giặt Electrolux", "Kiểm tra tủ lạnh Hitachi", "Khảo sát hệ thống điều hòa multi", "Bảo dưỡng điều hòa multi", "Vệ sinh máy lạnh Daikin", "Sửa bếp từ", "Nạp gas R32"]

function ordersFor(n: number, count: number, seedStatus?: CustStatus): OrderRow[] {
  const prices = [350000, 150000, null, 480000, 900000, 300000]
  const sts: OrderRow["status"][] = ["done", "done", "cancelled_by_customer", "unpriced", "done", "done"]
  return Array.from({ length: Math.min(5, count) }, (_, i) => {
    const st = i === 0 && seedStatus === undefined ? "done" : sts[(n + i) % 6]
    return {
      code: `HF-${8939 - i * 217 - (n % 50)}`, title: SERVICES[(n + i) % SERVICES.length],
      date: new Date(Date.UTC(2026, 10 - i, 12 - (i * 3) % 10, 3, 0)).toISOString(),
      status: st, price: st === "done" ? (prices[(n + i) % 6] ?? 300000) : st === "unpriced" ? null : 0,
    }
  })
}

function build(b: Base, index: number): Customer {
  const code = `KH-${b.n}`
  const ordersTotal = 2 + ((b.n * 7) % 14)
  const addresses: Address[] = [
    { label: "Mặc định", isDefault: true, line: `Căn A-1402 Tháp Sapphire 1, Imperia Sky Garden, ${b.district}, ${b.city}`, lastUsed: "Gửi xe cần ID, cổng số 2" },
    ...(b.n % 2 === 0 ? [{ label: "Nhà bố mẹ", line: `Số 15 ngõ 62 Trần Thái Tông, P. Dịch Vọng Hậu, ${b.district}, ${b.city}` }] : []),
  ]
  const nDev = 1 + (b.n % 2)
  const cases: LinkedCase[] = []
  if ((b.complaints ?? 0) > 0) cases.push({ kind: "complaint", code: "KN-2024-0312", date: "10/11/2026", subject: "KTV đến trễ 15 phút không báo trước", state: "Đã xử lý (Tặng voucher 80k)", tone: "green" })
  cases.push({ kind: "support", code: "YC-2024-8901", date: "10/05/2026", subject: "Hỏi chính sách bảo hành bo mạch Daikin", state: "Đã xử lý", tone: "green" })
  cases.push({ kind: "support", code: "YC-2024-7412", date: "Hôm qua 8:20", subject: "Cần xuất hóa đơn VAT điện tử cho cấp hộ", state: "Đang xử lý", tone: "blue" })
  return {
    code, name: b.name, vip: !!b.vip, phone: b.phone, email: b.email, district: b.district, city: b.city,
    status: b.status ?? "active", complaints: b.complaints ?? 0, joinedAt: "2024-03-02T03:00:00.000Z", ordersTotal,
    addresses, devices: DEVICES.slice(0, nDev), orders: ordersFor(b.n, Math.min(5, ordersTotal)), cases,
    notes: b.vip ? [{ id: `${code}-n1`, author: "Trần Minh Đức", at: "2026-11-25T07:20:00.000Z", text: "Khách hàng VIP, kỹ tính. Thường hẹn sửa buổi sáng 9:00 - 11:30. Yêu cầu thợ mang bọc giày khi vào nhà và xuất phiếu thu tiền mặt đầy đủ." }] : [],
    violations: b.status && b.status !== "active"
      ? [{ reason: "Hủy đơn sát giờ nhiều lần", note: "Hủy 3 đơn trong tuần khi KTV đã tới.", at: "2026-10-20T03:00:00.000Z", by: "Hệ thống" }] : [],
  }
}

function generated(): Base[] {
  return Array.from({ length: 52 }, (_, i) => {
    const [district, city] = PLACES[i % PLACES.length]
    const n = 9000 + i * 13
    const name = `${FIRST[i % 10]} ${MID[i % 8]} ${LAST[i % 18]}`
    return {
      n, name, vip: i % 9 === 0, phone: `09${String(10000000 + ((n * 7919) % 89999999)).slice(0, 8)}`,
      email: `kh${n}@gmail.com`, district, city,
      status: i % 17 === 0 ? "suspended" : i % 23 === 0 ? "banned" : "active",
      complaints: i % 5 === 0 ? 1 + (i % 3) : 0,
    } as Base
  })
}

type G = typeof globalThis & { __CUSTOMERS__?: Customer[] }
const g = globalThis as G
export function allCustomers(): Customer[] {
  return (g.__CUSTOMERS__ ??= [...BASE, ...generated()].map(build))
}