// lib/admin/mock-areas.ts
// Dữ liệu mẫu khu vực hoạt động. Khi có API, thay bằng dữ liệu từ backend.
/*
import type { Area, AreaTech, MissedRow, WaitingCustomer } from "./area-types"

// [mã, tên, thành phố, số phường, KTV đk, sẵn sàng, khách chờ, đơn 30 ngày, bật?, x, y]
const RAW: [string, string, string, number, number, number, number, number, boolean, number, number][] = [
  ["SGN-Q1", "Phường Bến Nghé", "TP. Hồ Chí Minh", 10, 28, 19, 0, 432, true, 54, 42],
  ["SGN-Q3", "Phường Võ Thị Sáu", "TP. Hồ Chí Minh", 12, 16, 11, 0, 289, true, 40, 34],
  ["SGN-BTH", "Phường Bình Thạnh", "TP. Hồ Chí Minh", 20, 18, 12, 0, 315, true, 62, 22],
  ["SGN-TD", "Phường Thủ Đức", "TP. Hồ Chí Minh", 34, 34, 22, 0, 512, true, 82, 14],
  ["SGN-Q7", "Phường Tân Mỹ", "TP. Hồ Chí Minh", 10, 4, 0, 58, 0, false, 60, 74],
  ["HN-CG", "Phường Cầu Giấy", "Hà Nội", 8, 24, 15, 0, 410, true, 30, 30],
  ["HN-NTL", "Phường Từ Liêm", "Hà Nội", 10, 0, 0, 0, 0, true, 18, 46],
  ["HN-HD", "Phường Hà Đông", "Hà Nội", 17, 12, 0, 0, 145, false, 22, 62],
  ["DN-HC", "Phường Hải Châu", "Đà Nẵng", 13, 14, 9, 0, 198, true, 44, 54],
  ["DN-CL", "Phường Cẩm Lệ", "Đà Nẵng", 9, 0, 0, 24, 0, false, 30, 70],
  ["SGN-Q5", "Phường Chợ Lớn", "TP. Hồ Chí Minh", 15, 14, 9, 0, 240, true, 48, 56],
  ["SGN-Q10", "Phường Vườn Lài", "TP. Hồ Chí Minh", 15, 12, 8, 0, 198, true, 44, 48],
  ["SGN-GV", "Phường Gò Vấp", "TP. Hồ Chí Minh", 16, 20, 13, 0, 301, true, 50, 14],
  ["SGN-TB", "Phường Tân Bình", "TP. Hồ Chí Minh", 15, 19, 12, 0, 276, true, 32, 26],
  ["SGN-PN", "Phường Phú Nhuận", "TP. Hồ Chí Minh", 13, 11, 7, 0, 188, true, 50, 30],
  ["SGN-Q4", "Phường Khánh Hội", "TP. Hồ Chí Minh", 15, 7, 0, 0, 96, true, 58, 60],
  ["SGN-Q8", "Phường Chánh Hưng", "TP. Hồ Chí Minh", 16, 3, 0, 18, 0, false, 40, 68],
  ["HN-BD", "Phường Ba Đình", "Hà Nội", 14, 17, 10, 0, 280, true, 38, 18],
  ["HN-DD", "Phường Đống Đa", "Hà Nội", 21, 21, 14, 0, 352, true, 36, 40],
  ["HN-HK", "Phường Hoàn Kiếm", "Hà Nội", 18, 13, 8, 0, 214, true, 46, 26],
  ["HN-TX", "Phường Thanh Xuân", "Hà Nội", 11, 9, 0, 0, 120, true, 26, 54],
  ["DN-ST", "Phường Sơn Trà", "Đà Nẵng", 7, 10, 6, 0, 150, true, 52, 40],
  ["DN-NHS", "Phường Ngũ Hành Sơn", "Đà Nẵng", 4, 8, 5, 0, 112, true, 56, 62],
  ["DN-TK", "Phường Thanh Khê", "Đà Nẵng", 10, 11, 7, 0, 166, true, 38, 46],
]

const FIRST = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Võ", "Đặng"]
const MID = ["Văn", "Minh", "Quốc", "Thanh", "Hữu", "Gia"]
const LAST = ["Tuấn", "Hùng", "Nam", "Long", "Khoa", "Đạt", "Phúc", "Bảo"]
const SERVICES = ["Sửa máy lạnh", "Sửa tủ lạnh", "Sửa máy giặt", "Sửa điện nước", "Vệ sinh máy lạnh"]

const pick = <T,>(a: T[], i: number) => a[i % a.length]
const phone = (i: number) => `09${String(10000000 + ((i * 7919) % 89999999)).slice(0, 8)}`

function makeTechs(reg: number, ready: number, seed: number): AreaTech[] {
  return Array.from({ length: Math.min(reg, 12) }, (_, i) => ({
    id: `T${seed}${i}`,
    name: `${pick(FIRST, seed + i)} ${pick(MID, seed * 2 + i)} ${pick(LAST, seed + i * 3)}`,
    phone: phone(seed * 31 + i),
    state: (i < ready ? (i % 3 === 2 ? "busy" : "ready") : "offline") as AreaTech["state"],
    orders30d: 6 + ((seed + i * 5) % 22),
  }))
}

function makeCustomers(n: number, seed: number): WaitingCustomer[] {
  return Array.from({ length: Math.min(n, 15) }, (_, i) => ({
    id: `C${seed}${i}`,
    name: `${pick(FIRST, seed + i * 2)} ${pick(MID, seed + i)} ${pick(LAST, seed * 3 + i)}`,
    phone: phone(seed * 17 + i),
    service: pick(SERVICES, seed + i),
    at: new Date(2026, 10, 18 - (i % 5), 8 + (i % 10), (i * 7) % 60).toISOString(),
    notified: i % 4 === 0,
  }))
}

function build(): Area[] {
  return RAW.map(([code, name, city, wards, reg, ready, waiting, orders, enabled, x, y], i) => ({
    code, name, city, wards, registered: reg, ready, waiting, orders30d: orders,
    views7d: waiting * 2 + 5, enabled,
    reenableAt: code === "HN-HD" ? "2026-12-10T08:00:00.000Z" : undefined,
    offReason: enabled ? undefined : code === "HN-HD" ? "Mưa bão ngập lụt cục bộ" : "Chưa đủ KTV phục vụ",
    offMessage: "Hệ thống chưa hỗ trợ khu vực này. Chúng tôi sẽ sớm có mặt để phục vụ quý khách.",
    collectPhone: true,
    autoEnable: { enabled: !enabled, minTech: 3, hours: 24, alertBelow: 2 },
    areaKm2: 12 + ((i * 7) % 30) + 0.4,
    pos: { x, y },
    techs: makeTechs(reg, ready, i + 1),
    customers: makeCustomers(waiting, i + 1),
  }))
}

type G = typeof globalThis & { __AREAS__?: Area[] }
const g = globalThis as G
/** Kho dữ liệu trong bộ nhớ (giữ qua các lần hot-reload). 
export const AREAS: Area[] = (g.__AREAS__ ??= build())

export const MISSED_ROWS: MissedRow[] = [
  { code: "SGN-Q7", name: "Phường Tân Mỹ", city: "TP. Hồ Chí Minh", tries: 134, leftPhone: 58, notNotified: 40, readyTech: 4, top: true },
  { code: "DN-CL", name: "Phường Cẩm Lệ", city: "Đà Nẵng", tries: 82, leftPhone: 24, notNotified: 18, readyTech: 0 },
  { code: "HN-GL", name: "Xã Gia Lâm", city: "Hà Nội", tries: 65, leftPhone: 28, notNotified: 22, readyTech: 2 },
  { code: "SGN-BC", name: "Xã Bình Chánh", city: "TP. Hồ Chí Minh", tries: 48, leftPhone: 19, notNotified: 15, readyTech: 1 },
  { code: "DN-LC", name: "Phường Liên Chiểu", city: "Đà Nẵng", tries: 35, leftPhone: 14, notNotified: 11, readyTech: 0 },
  { code: "HN-HDU", name: "Xã Hoài Đức", city: "Hà Nội", tries: 26, leftPhone: 9, notNotified: 8, readyTech: 0 },
  { code: "SGN-Q8", name: "Phường Chánh Hưng", city: "TP. Hồ Chí Minh", tries: 18, leftPhone: 7, notNotified: 5, readyTech: 1 },
  { code: "HN-TT", name: "Xã Thanh Trì", city: "Hà Nội", tries: 10, leftPhone: 3, notNotified: 2, readyTech: 0 },
]*/