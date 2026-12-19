// lib/operator/mock-support.ts
// Dữ liệu mẫu yêu cầu hỗ trợ. Khi có API, thay bằng dữ liệu từ backend.
import type { HistoryStep, IssueKey, Message, Operator, ResultKey, Ticket, TicketTag } from "./support-types"

/** Nhân viên đang đăng nhập. TODO: lấy từ phiên đăng nhập thật. */
export const ME: Operator = { id: "op-1", name: "Trần Minh Đức", short: "Minh Đức" }
const NGOC: Operator = { id: "op-2", name: "Bích Ngọc", short: "Bích Ngọc" }
const NAM: Operator = { id: "op-3", name: "Hoàng Nam", short: "Hoàng Nam" }

const MIN = 60000
const iso = (now: number, minutesAgo: number) => new Date(now - minutesAgo * MIN).toISOString()

type Seed = {
  n: number; ago: number; subject: string; body: string; name: string; role: "customer" | "technician"; ref?: string; phone: string
  issue: IssueKey; tag?: TicketTag; related?: Ticket["relatedLine"]; order?: Ticket["relatedOrder"]
  status?: Ticket["status"]; assignee?: Operator | null
}

function make(now: number, s: Seed): Ticket {
  const code = `YC-2024-${s.n}`
  const created = iso(now, s.ago)
  const status = s.status ?? "new"
  const messages: Message[] = [{ id: `${code}-m1`, kind: "customer", author: s.name, text: s.body, at: created }]
  const history: HistoryStep[] = [{ id: `${code}-h1`, label: "Tiếp nhận", actor: "Hệ thống", at: created, tone: "blue" }]
  if (status !== "new" && s.assignee) {
    history.push({ id: `${code}-h2`, label: "Nhận xử lý", actor: s.assignee.short, at: iso(now, Math.max(1, s.ago - 3)), tone: "orange" })
  }
  return {
    code, subject: s.subject, tag: s.tag,
    sender: { name: s.name, role: s.role, refId: s.ref, phone: s.phone },
    issue: s.issue, status, createdAt: created, updatedAt: iso(now, Math.max(1, s.ago - 3)),
    assignee: s.assignee ?? null, relatedLine: s.related, relatedOrder: s.order, escalated: false, messages, history,
  }
}

const TAG = {
  received: { label: "Mới nhận", tone: "amber" },
  appKtv: { label: "Lỗi app KTV", tone: "red" },
  solving: { label: "Đang giải quyết", tone: "blue" },
  schedule: { label: "Thay đổi lịch", tone: "amber" },
  finance: { label: "Tài chính", tone: "blue" },
  cash: { label: "Nộp tiền mặt", tone: "orange" },
  complaint: { label: "Khiếu nại", tone: "red" },
} satisfies Record<string, TicketTag>

function build(now: number): Ticket[] {
  const seeds: Seed[] = [
    // ---- Mới (chưa ai nhận)
    { n: 8901, ago: 10, name: "Nguyễn Mai Phương", role: "customer", phone: "0988123456", issue: "usage", tag: TAG.received,
      subject: "Không thấy mục thanh toán tiền mặt trên app",
      body: "Không thấy mục thanh toán tiền mặt trên app sau khi cập nhật. Tôi cần xác nhận đã trả tiền cho thợ nhưng không bấm được.",
      related: { kind: "order", text: "Đơn liên quan: #HF-8939 · Sửa board mạch máy giặt Electrolux" },
      order: { code: "#HF-8939", title: "Sửa board mạch máy giặt Electrolux", status: "Hoàn thành", price: 450000 } },
    { n: 8902, ago: 28, name: "Trần Văn Cường", role: "technician", ref: "#8842", phone: "0912345678", issue: "no_notification", tag: TAG.appKtv,
      subject: "App KTV không nhận chuông báo đơn",
      body: "App KTV của em không có chuông báo khi có đơn mới, phải mở app lên mới thấy. Em đã bật quyền thông báo rồi.",
      related: { kind: "device", text: "Thiết bị: Samsung Galaxy A54 · Android 14 · Phiên bản 2.4.1" } },
    { n: 8895, ago: 140, name: "Lê Thu Hà", role: "customer", phone: "0903456781", issue: "order_status", tag: TAG.schedule,
      subject: "Đặt lịch kiểm tra tủ lạnh lúc 14:00 nhưng chưa thấy thợ xác nhận",
      body: "Tôi đặt lịch kiểm tra tủ lạnh lúc 14:00 hôm nay nhưng đến giờ chưa thấy thợ xác nhận. Cho tôi đổi sang 16:00 được không?",
      related: { kind: "order", text: "Đơn liên quan: #HF-8941 · Căn hộ Ecopark Westbay" } },
    { n: 8894, ago: 180, name: "Phạm Quốc Việt", role: "customer", phone: "0977654321", issue: "other", tag: TAG.finance,
      subject: "Muốn xuất phiếu thu tiền mặt dùng dấu mộc công ty",
      body: "Công ty tôi cần phiếu thu tiền mặt có dấu mộc cho đơn đã thanh toán trực tiếp. Xin hướng dẫn thủ tục.",
      related: { kind: "finance", text: "Yêu cầu tài chính · Cần mẫu phiếu thu thanh toán trực tiếp" } },
    { n: 8886, ago: 300, name: "Đặng Quốc Tuấn", role: "technician", ref: "#7712", phone: "0935111222", issue: "usage", tag: TAG.cash,
      subject: "KTV hỏi địa chỉ nộp tiền mặt kết Hub Cầu Giấy",
      body: "Em đã thu 1.250.000đ tiền mặt, cần nộp trước 17:00. Cho em xin địa chỉ Hub Cầu Giấy để nộp ạ.",
      related: { kind: "finance", text: "Đã thu 1.250.000đ tiền mặt · Cần nộp trước 17:00" } },
    { n: 8903, ago: 45, name: "Ngô Thị Lan", role: "customer", phone: "0966778899", issue: "usage",
      subject: "Không đăng nhập được bằng số điện thoại",
      body: "Tôi nhập số điện thoại nhưng không nhận được mã OTP để đăng nhập, đã thử 3 lần." },
    { n: 8904, ago: 70, name: "Bùi Văn Hải", role: "technician", ref: "#8103", phone: "0944556677", issue: "app_bug", tag: TAG.appKtv,
      subject: "Không tải được ảnh nghiệm thu lên đơn",
      body: "Em chụp ảnh nghiệm thu xong bấm gửi thì app báo lỗi mạng dù wifi vẫn tốt.",
      related: { kind: "device", text: "Thiết bị: iPhone 12 · iOS 17.4 · Phiên bản 2.4.1" } },
    { n: 8905, ago: 95, name: "Vương Thị Mai", role: "customer", phone: "0922334455", issue: "order_status", tag: TAG.complaint,
      subject: "Thợ đến trễ 30 phút, muốn phản ánh",
      body: "Thợ hẹn 9:00 nhưng 9:30 mới đến, không gọi báo trước. Tôi muốn phản ánh với bộ phận chăm sóc.",
      related: { kind: "order", text: "Đơn liên quan: #HF-8950 · Vệ sinh máy lạnh" } },
    { n: 8906, ago: 200, name: "Lý Minh Khoa", role: "customer", phone: "0911223344", issue: "payment",
      subject: "Hóa đơn VAT chưa nhận được",
      body: "Đơn đã hoàn thành 2 ngày nhưng tôi chưa nhận được hóa đơn VAT qua email." },
    { n: 8907, ago: 240, name: "Hồ Thanh Sơn", role: "technician", ref: "#7990", phone: "0988001122", issue: "other",
      subject: "Đổi số điện thoại đăng nhập KTV",
      body: "Em đổi số điện thoại mới, nhờ hỗ trợ cập nhật trên tài khoản KTV." },
    { n: 8908, ago: 330, name: "Đoàn Thị Hồng", role: "customer", phone: "0905667788", issue: "warranty",
      subject: "Hỏi thời hạn bảo hành sau sửa chữa",
      body: "Máy giặt nhà tôi vừa sửa xong, cho hỏi thời hạn bảo hành là bao lâu và tính từ ngày nào?" },
    { n: 8909, ago: 420, name: "Cao Văn Lực", role: "technician", ref: "#8210", phone: "0933445566", issue: "usage",
      subject: "Hỏi cách xin đổi lịch khi khách báo hoãn",
      body: "Khách báo hoãn lịch sát giờ, em thao tác huỷ hay đổi lịch trên app thế nào cho đúng ạ?" },
    { n: 8910, ago: 500, name: "Trịnh Thị Thu", role: "customer", phone: "0966990011", issue: "no_notification",
      subject: "Không nhận thông báo khi thợ đang đến",
      body: "Tôi không nhận được thông báo khi thợ bắt đầu di chuyển, app có bật thông báo đầy đủ." },
    // ---- Người khác đang giữ
    { n: 8898, ago: 80, name: "Lê Tuấn Tú", role: "technician", ref: "#7712", phone: "0935112233", issue: "usage", status: "in_progress", assignee: NGOC,
      subject: "KTV hỏi cách xác nhận đã nhận tiền từ khách",
      body: "Em hỏi cách xác nhận đã nhận tiền từ khách khi khách chuyển khoản trực tiếp.",
      related: { kind: "other", text: "Vấn đề phát sinh ngoài tuyến tại địa bàn Hoàng Mai" } },
    { n: 8890, ago: 240, name: "Lê Thanh Bình", role: "technician", ref: "#8849", phone: "0946778899", issue: "other", status: "in_progress", assignee: NAM,
      subject: "KTV thắc mắc về điểm đánh giá sao tuần vừa",
      body: "Điểm đánh giá của em tuần W42 bị hạ từ 4.95 xuống 4.82, em muốn xem chi tiết đánh giá nào bị trừ.",
      related: { kind: "review", text: "Đánh giá tuần W42 · Điểm hạ từ 4.95 xuống 4.82" } },
    // ---- Của tôi (đang xử lý)
    { n: 8899, ago: 60, name: "Vũ Hải Đăng", role: "customer", phone: "0907889900", issue: "warranty", tag: TAG.solving, status: "in_progress", assignee: ME,
      subject: "Hỏi về quy trình kích hoạt tem bảo hành điện tử",
      body: "Tôi vừa sửa máy lạnh xong, nhận được tem bảo hành điện tử nhưng không biết kích hoạt thế nào.",
      related: { kind: "order", text: "Đơn liên quan: #HF-8920 · Bảo dưỡng Daikin Inverter" } },
    { n: 8897, ago: 150, name: "Tạ Thị Ngân", role: "customer", phone: "0911990022", issue: "payment", status: "in_progress", assignee: ME,
      subject: "Hoàn tiền đặt cọc chưa về tài khoản",
      body: "Đơn của tôi đã huỷ 3 ngày nhưng tiền đặt cọc 200.000đ chưa được hoàn." },
    { n: 8896, ago: 210, name: "Mai Văn Thắng", role: "technician", ref: "#8002", phone: "0975223344", issue: "payment", status: "in_progress", assignee: ME,
      subject: "Không rút được tiền ví KTV",
      body: "Em bấm rút tiền về ngân hàng nhưng báo lỗi “Tài khoản chưa xác minh”, dù em đã xác minh." },
    // ---- Chờ khách phản hồi
    { n: 8892, ago: 360, name: "Dương Văn Quý", role: "customer", phone: "0988556677", issue: "order_status", status: "waiting_customer", assignee: ME,
      subject: "Đã gửi ảnh lỗi nhưng chưa thấy thợ liên hệ",
      body: "Tôi đã gửi ảnh lỗi từ sáng nhưng chưa thấy thợ nào liên hệ lại." },
    { n: 8891, ago: 400, name: "Phan Thị Yến", role: "technician", ref: "#8333", phone: "0979001122", issue: "other", status: "waiting_customer", assignee: NGOC,
      subject: "Cần xác nhận CCCD cập nhật",
      body: "Em vừa cập nhật CCCD mới, nhờ xác nhận để em tiếp tục nhận đơn." },
  ]
  const open = seeds.map((s) => make(now, s))

  // Bổ sung tin nhắn đính kèm cho yêu cầu mẫu #8901
  const t1 = open.find((t) => t.code === "YC-2024-8901")!
  t1.messages.push({ id: `${t1.code}-m2`, kind: "customer", author: t1.sender.name, text: "", at: iso(now, 9),
    attachment: { name: "anh-man-hinh.png", size: "2.4 MB", type: "PNG" } })

  // ---- Đã xử lý (30 yêu cầu)
  const subjects: [string, IssueKey, ResultKey][] = [
    ["Hỏi cách đổi địa chỉ nhà trên app", "usage", "guided"], ["Thanh toán chuyển khoản chưa được ghi nhận", "payment", "resolved"],
    ["Không nhận được thông báo đơn mới", "no_notification", "guided"], ["Hỏi chính sách bảo hành máy lạnh", "warranty", "guided"],
    ["Thợ hủy đơn không báo trước", "order_status", "resolved"], ["App bị đứng khi chụp ảnh nghiệm thu", "app_bug", "escalated"],
    ["Xin hóa đơn VAT cho đơn tháng trước", "payment", "resolved"], ["Đăng nhập báo sai mật khẩu", "usage", "guided"],
    ["Cập nhật số tài khoản nhận tiền", "other", "resolved"], ["Khách không phản hồi sau khi hẹn lịch", "order_status", "no_response"],
  ]
  const people: [string, "customer" | "technician", string | undefined][] = [
    ["Nguyễn Văn An", "customer", undefined], ["Trần Thị Bích", "customer", undefined], ["Lê Văn Cường", "technician", "#7001"],
    ["Phạm Thị Dung", "customer", undefined], ["Hoàng Văn Em", "technician", "#7102"],
  ]
  const closed: Ticket[] = Array.from({ length: 30 }, (_, i) => {
    const [subject, issue, result] = subjects[i % subjects.length]
    const [name, role, ref] = people[i % people.length]
    const n = 8879 - i
    const code = `YC-2024-${n}`
    const ago = 1500 + i * 190
    const closedAt = iso(now, ago - 40)
    const op = [ME, NGOC, NAM][i % 3]
    const messages: Message[] = [
      { id: `${code}-m1`, kind: "customer", author: name, text: `${subject}. Nhờ bên mình hỗ trợ giúp.`, at: iso(now, ago) },
      { id: `${code}-m2`, kind: "staff", author: op.name, authorRole: "KTV Điều phối", text: "Chào anh/chị, bên em đã tiếp nhận và đang xử lý, em sẽ phản hồi ngay.", at: iso(now, ago - 10) },
    ]
    const history: HistoryStep[] = [
      { id: `${code}-h1`, label: "Tiếp nhận", actor: "Hệ thống", at: iso(now, ago), tone: "blue" },
      { id: `${code}-h2`, label: "Nhận xử lý", actor: op.short, at: iso(now, ago - 3), tone: "orange" },
      { id: `${code}-h3`, label: "Phản hồi khách", actor: op.short, at: iso(now, ago - 10), tone: "green" },
      { id: `${code}-h4`, label: "Gửi kết quả cho khách", actor: "Hệ thống", at: closedAt, tone: "blue" },
      { id: `${code}-h5`, label: "Đóng yêu cầu", actor: op.short, at: closedAt, tone: "green" },
    ]
    return {
      code, subject, sender: { name, role, refId: ref, phone: `09${String(10000000 + ((n * 7919) % 89999999)).slice(0, 8)}` },
      issue, status: "closed", createdAt: iso(now, ago), updatedAt: closedAt, assignee: op, escalated: result === "escalated",
      messages, history, resolution: { result, note: "Đã xử lý và phản hồi khách hàng theo đúng quy trình hỗ trợ.", at: closedAt, by: op.short },
    }
  })
  return [...open, ...closed]
}

type G = typeof globalThis & { __SUPPORT_TICKETS__?: Ticket[] }
const g = globalThis as G

/** Kho dữ liệu trong bộ nhớ (giữ qua hot-reload). Gọi sau `await connection()` vì dùng giờ hiện tại. */
export function allTickets(): Ticket[] {
  return (g.__SUPPORT_TICKETS__ ??= build(Date.now()))
}