// lib/operator/mock-complaints.ts
// Dữ liệu mẫu khiếu nại. Khi có API, thay bằng dữ liệu từ backend.
import { ME } from "./mock-support"
import type { Complaint, ComplaintStatus, ComplaintType, Operator, Party } from "./complaint-types"

const NGOC: Operator = { id: "op-2", name: "Bích Ngọc", short: "Bích Ngọc" }
const NAM: Operator = { id: "op-3", name: "Hoàng Nam", short: "Hoàng Nam" }
const MIN = 60000
const iso = (now: number, ago: number) => new Date(now - ago * MIN).toISOString()
const phone = (n: number) => `09${String(10000000 + ((n * 7919) % 89999999)).slice(0, 8)}`

const cus = (name: string, n: number): Party => ({ name, role: "customer", phone: phone(n) })
const ktv = (name: string, ref: string, n: number, rating = 4.6, exp = "3 năm sửa điện máy"): Party => ({
  name, role: "technician", refId: ref, phone: phone(n), rating, experience: exp, team: "Đội kỹ thuật Quận Cầu Giấy",
})

type Seed = {
  n: number; ago: number; subject: string; body: string; type: ComplaintType
  by: Party; against: Party; order: [string, string, number]; status?: ComplaintStatus; assignee?: Operator
}

const SEEDS: Seed[] = [
  { n: 312, ago: 1560, type: "wrong_quote", by: cus("Nguyễn Mai Phương", 312), against: ktv("Trần Văn Cường", "#8842", 889, 4.7),
    subject: "KTV báo giá 650.000đ nhưng chi phí không hợp lý so với công việc thực tế",
    body: "KTV báo giá 650.000đ nhưng thực tế thấp hơn nhiều, tôi thấy chi phí không hợp lý so với công việc thực hiện.", order: ["HF-8939", "Sửa máy giặt Electrolux", 650000] },
  { n: 318, ago: 40, type: "dispute", by: ktv("Lê Tuấn Tú", "#7712", 318, 4.5, "5 năm điện lạnh"), against: cus("Phạm Quốc Việt", 321),
    subject: "Khách không đồng ý giá và từ chối trả phí kiểm tra khi KTV đã đến tận nơi",
    body: "Khách không đồng ý giá và từ chối trả phí kiểm tra khi KTV đã đến tận nơi, kiểm tra tủ lạnh Hitachi và tháo lắp kiểm tra lỗi thiết bị.", order: ["HF-8941", "Kiểm tra tủ lạnh Hitachi Inverter", 150000] },
  { n: 307, ago: 300, type: "attitude", by: cus("Lê Thu Hà", 307), against: ktv("Lê Thanh Bình", "#6849", 640),
    subject: "KTV có thái độ thiếu tôn trọng khi báo giá", body: "KTV nói chuyện cộc lốc, thiếu tôn trọng khi tôi hỏi về báo giá.", order: ["HF-8910", "Nạp gas R32 Funiki", 450000] },
  { n: 303, ago: 480, type: "dispute", by: ktv("Ngô Gia Bảo", "#8821", 303), against: cus("Trịnh Quốc Đạt", 304),
    subject: "Khách đòi giảm giá sau khi đã đồng ý trên app", body: "Khách đã đồng ý giá trên app nhưng sau khi sửa xong lại đòi giảm giá.", order: ["HF-8885", "Sửa bo mạch Panasonic", 900000] },
  { n: 298, ago: 1500 + 180, type: "unreasonable_cost", by: cus("Đỗ Thị Lan", 298), against: ktv("Trần Văn Tuấn", "#7712", 299),
    subject: "Phí đi lại cao hơn thông báo ban đầu", body: "Phí đi lại bị tính cao hơn so với thông báo trên ứng dụng lúc đặt.", order: ["HF-8860", "Sửa khóa cửa máy giặt", 380000] },
  { n: 325, ago: 95, type: "quality", by: cus("Vũ Hải Yến", 325), against: ktv("Đặng Quang Huy", "#9033", 326),
    subject: "Máy lạnh vẫn chảy nước sau khi sửa", body: "Sau khi sửa máy lạnh vẫn chảy nước, mong được xử lý lại.", order: ["HF-8872", "Vệ sinh máy lạnh Daikin", 300000] },
  { n: 301, ago: 700, type: "wrong_quote", by: cus("Phan Minh Khôi", 301), against: ktv("Lý Văn Sơn", "#6120", 302), status: "in_progress", assignee: NGOC,
    subject: "Giá thực tế cao hơn báo giá", body: "Báo giá ban đầu 400.000đ nhưng thu 520.000đ.", order: ["HF-8851", "Sửa quạt điều hòa", 520000] },
  { n: 296, ago: 900, type: "dispute", by: ktv("Hồ Văn Lộc", "#5530", 296), against: cus("Bùi Thị Thảo", 297), status: "in_progress", assignee: NAM,
    subject: "Khách hủy đơn khi KTV đã tới", body: "Khách hủy đơn khi KTV đã có mặt, KTV yêu cầu phí đi lại.", order: ["HF-8843", "Sửa bếp từ", 200000] },
  { n: 290, ago: 1300, type: "other", by: cus("Cao Nhật Linh", 290), against: ktv("Mai Văn Đức", "#4410", 291), status: "in_progress", assignee: NGOC,
    subject: "KTV đến trễ 2 giờ không báo trước", body: "KTV đến trễ 2 giờ và không thông báo trước cho tôi.", order: ["HF-8830", "Sửa tivi Samsung", 350000] },
  { n: 311, ago: 200, type: "unreasonable_cost", by: cus("Tạ Quỳnh Anh", 311), against: ktv("Võ Văn Tài", "#7001", 312), status: "in_progress", assignee: ME,
    subject: "Thay linh kiện giá cao không có hóa đơn", body: "KTV thay linh kiện nhưng không đưa hóa đơn và giá cao hơn thị trường.", order: ["HF-8900", "Thay block tủ lạnh", 1800000] },
  { n: 309, ago: 420, type: "quality", by: cus("Hoàng Gia Hưng", 309), against: ktv("Nguyễn Văn Lâm", "#8120", 310), status: "in_progress", assignee: ME,
    subject: "Máy giặt vẫn kêu to sau khi sửa", body: "Máy giặt vẫn kêu to sau khi sửa xong 1 ngày.", order: ["HF-8895", "Sửa máy giặt LG", 480000] },
  { n: 305, ago: 600, type: "attitude", by: cus("Đinh Thu Trang", 305), against: ktv("Phùng Văn Khải", "#6600", 306), status: "in_progress", assignee: ME,
    subject: "KTV hút thuốc trong nhà khách", body: "KTV hút thuốc trong nhà khi đang làm việc dù đã được nhắc.", order: ["HF-8889", "Sửa điều hòa", 520000] },
  { n: 299, ago: 1000, type: "dispute", by: ktv("Lương Văn Dũng", "#7450", 300), against: cus("Chu Thị Hoa", 301), status: "in_progress", assignee: ME,
    subject: "Khách không thanh toán phần phát sinh", body: "Khách đồng ý phát sinh bằng lời nhưng không thanh toán.", order: ["HF-8878", "Sửa nồi cơm điện", 250000] },
]

const CLOSED_TYPES: ComplaintType[] = ["wrong_quote", "dispute", "attitude", "unreasonable_cost", "quality", "other"]

function make(now: number, s: Seed): Complaint {
  const code = `KN-2024-${String(s.n).padStart(4, "0")}`
  const status = s.status ?? "new"
  const created = iso(now, s.ago)
  const complainantIsKtv = s.by.role === "technician"
  const orderAt = iso(now, s.ago + 600)
  const history: Complaint["history"] = [{ id: `${code}-h1`, label: "Tiếp nhận khiếu nại", actor: complainantIsKtv ? "Hệ thống · App KTV" : "Hệ thống · App Khách", at: created, tone: "blue" }]
  if (status === "in_progress" && s.assignee) {
    history.push({ id: `${code}-h2`, label: "Nhận xử lý", actor: s.assignee.short, at: iso(now, Math.max(1, s.ago - 20)), tone: "orange" })
  }
  const notes = [{ id: `${code}-n1`, author: "Hệ thống tự động", system: true, at: created,
    text: `Đơn hàng #${s.order[0]} đã được chuyển sang trạng thái tranh chấp, tạm giữ thanh toán cho đến khi có kết luận.` }]
  return {
    code, subject: s.subject, body: s.body, type: s.type, status, channel: complainantIsKtv ? "App Kỹ thuật viên" : "App Khách hàng",
    createdAt: created, updatedAt: created, complainant: s.by, respondent: s.against,
    order: { code: s.order[0], title: s.order[1], price: s.order[2], status: "Đang tranh chấp", at: orderAt, address: "Số 45, ngõ 12 Đào Tấn, Ba Đình, Hà Nội" },
    files: [
      { name: "anh-dong-ho-gia.jpg", size: "1.4 MB", label: "Ảnh gốc" },
      { name: "bien-ban-sua.jpg", size: "2.1 MB", label: "Biên bản" },
    ],
    evidence: {
      photos: { count: 3 + (s.n % 3), complete: s.n % 4 !== 0 },
      gps: { checkIn: iso(now, s.ago + 90), checkOut: iso(now, s.ago + 20), minutes: 22 + (s.n % 40), matched: s.n % 5 !== 0 },
      calls: { count: 1 + (s.n % 3), recorded: true },
      chat: { count: 2 + (s.n % 4) },
      updatedAt: iso(now, Math.max(1, s.ago - 5)),
    },
    notes, history, assignee: s.assignee ?? null, escalated: false,
  }
}

function build(now: number): Complaint[] {
  const open = SEEDS.map((s) => make(now, s))
  const ops = [ME, NGOC, NAM]
  const closed: Complaint[] = Array.from({ length: 30 }, (_, i) => {
    const n = 280 - i
    const op = ops[i % 3]
    const type = CLOSED_TYPES[i % 6]
    const base = make(now, {
      n, ago: 3000 + i * 400, type, subject: `Khiếu nại #${n} đã được giải quyết`, body: "Nội dung khiếu nại đã được xử lý theo quy trình.",
      by: cus(["Nguyễn Văn An", "Trần Thị Bình", "Lê Hoàng Cường", "Phạm Minh Dũng", "Võ Thị Em"][i % 5], n),
      against: ktv(["Đỗ Văn Hải", "Bùi Quang Khánh", "Ngô Thanh Long"][i % 3], `#${5000 + n}`, n + 1),
      order: [`HF-${8000 + i}`, "Sửa điện máy gia dụng", 300000 + i * 10000],
    })
    const at = iso(now, 2900 + i * 400)
    base.status = "resolved"; base.assignee = op
    base.conclusion = { text: "Đã đối chiếu bằng chứng và thống nhất phương án xử lý với hai bên.", notified: true, at, by: op.short }
    base.history.push(
      { id: `${base.code}-h2`, label: "Nhận xử lý", actor: op.short, at: iso(now, 3000 + i * 400 - 15), tone: "orange" },
      { id: `${base.code}-h3`, label: "Lưu kết luận", actor: op.short, at, tone: "green" },
      { id: `${base.code}-h4`, label: "Gửi thông báo kết quả", actor: "Hệ thống", at, tone: "blue" },
    )
    base.updatedAt = at
    return base
  })
  return [...open, ...closed]
}

type G = typeof globalThis & { __COMPLAINTS__?: Complaint[] }
const g = globalThis as G

/** Kho dữ liệu trong bộ nhớ. Gọi sau `await connection()` vì dùng giờ hiện tại. */
export function allComplaints(): Complaint[] {
  return (g.__COMPLAINTS__ ??= build(Date.now()))
}