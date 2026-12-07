// lib/operator/order-read.ts
// Dữ liệu mock + hàm đọc. Khi có API thật, thay thân hàm bằng fetch, giữ nguyên chữ ký.
import {
  AREAS,
  type Area,
  type CancelSource,
  type CancelledOrder,
  type Order,
  type OrderDay,
  type OrderStatus,
  type Technician,
} from "./order-types";

export const TECHNICIANS: Technician[] = [
  { id: "KTV-0842", name: "Trần Văn Cường", initials: "TC", rating: 4.95, jobsDone: 318, phone: "0918.423.343", hub: "Hub Kỹ Thuật Cầu Giấy 1" },
  { id: "KTV-0615", name: "Ngô Gia Bảo", initials: "GB", rating: 4.88, jobsDone: 204, phone: "0937.215.608", hub: "Hub Kỹ Thuật Cầu Giấy 1" },
  { id: "KTV-0377", name: "Vũ Hoàng Long", initials: "HL", rating: 4.91, jobsDone: 262, phone: "0903.771.254", hub: "Hub Kỹ Thuật Thanh Xuân" },
  { id: "KTV-0529", name: "Lê Tuấn Tú", initials: "TT", rating: 4.79, jobsDone: 171, phone: "0966.318.907", hub: "Hub Kỹ Thuật Đống Đa" },
];

export const getTech = (id: string | null) =>
  id ? (TECHNICIANS.find((t) => t.id === id) ?? null) : null;

/* ---------- Seed đơn hàng ---------- */
const featured: Array<[string, string, string, string, string, string, Area]> = [
  ["HF-8942", "Nguyễn Văn An", "0912.448.2xx", "Sửa bo mạch máy giặt Samsung", "KTV-0842", "14:00", "Cầu Giấy"],
  ["HF-8935", "Lê Hoàng Nam", "0905.778.1xx", "Vệ sinh & nạp gas tủ lạnh Hitachi", "KTV-0615", "10:00", "Cầu Giấy"],
  ["HF-8922", "Đặng Ngọc Bích", "0944.723.4xx", "Sửa máy rửa bát Bosch", "KTV-0615", "15:30", "Cầu Giấy"],
  ["HF-8919", "Trịnh Quốc Đạt", "0978.334.6xx", "Thay lốc tủ đông Sanaky", "KTV-0377", "08:30", "Thanh Xuân"],
  ["HF-8915", "Bùi Đình Trọng", "0966.882.1xx", "Xử lý rò rỉ nước máy giặt LG", "KTV-0529", "08:00", "Đống Đa"],
  ["HF-8910", "Nguyễn Mai Phương", "0983.112.203", "Sửa chữa điện lạnh (điều hòa Daikin)", "KTV-0842", "14:30", "Cầu Giấy"],
  ["HF-8904", "Phạm Quốc Hưng", "0918.442.3xx", "Bảo dưỡng bình nóng lạnh Ariston", "KTV-0529", "16:45", "Cầu Giấy"],
];

const SERVICES = [
  "Vệ sinh điều hòa Panasonic", "Sửa quạt điều hòa Sharp", "Thay lõi lọc nước Kangaroo", "Sửa lò vi sóng Electrolux",
  "Thông tắc bồn cầu", "Lắp quạt trần Panasonic", "Sửa tủ lạnh Toshiba", "Sửa máy hút mùi Sunhouse",
];
const CUSTOMERS = [
  "Hoàng Thị Lan", "Đỗ Minh Quân", "Phan Thu Hà", "Vũ Thanh Tùng", "Nguyễn Hải Yến", "Lý Gia Huy", "Tạ Bảo Ngọc", "Cao Đức Thịnh",
];

const seeded: Order[] = featured.map(([code, customer, phone, service, techId, slot, area]) => ({
  code, customer, phone, service, techId, slot, area,
  address: "Căn 804, Discovery Complex, 302 Cầu Giấy, Hà Nội",
  note: "Điều hòa Daikin không lạnh, chảy nước dàn lạnh liên tục xuống sàn phòng khách, cần kiểm tra gấp.",
  day: "today",
  status: "running",
  step: 5,
  price: null,
  pay: "unpaid",
}));

const generated: Order[] = Array.from({ length: 53 }, (_, i) => {
  const status: OrderStatus = i % 9 === 0 ? "pending" : i % 5 === 0 ? "done" : "running";
  const area = AREAS[i % AREAS.length];
  return {
    code: `HF-${8899 - i}`,
    customer: CUSTOMERS[i % CUSTOMERS.length],
    phone: `09${10 + (i % 80)}.${100 + ((i * 7) % 900)}.xxx`,
    service: SERVICES[i % SERVICES.length],
    address: `Số ${10 + i} ngõ ${i + 3}, ${area}, Hà Nội`,
    area,
    note: "Khách mô tả thiết bị phát tiếng ồn và hoạt động chập chờn.",
    techId: status === "pending" ? null : TECHNICIANS[i % TECHNICIANS.length].id,
    slot: `${String(8 + (i % 10)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
    day: (i < 20 ? "today" : "yesterday") as OrderDay,
    status,
    step: status === "done" ? 6 : status === "pending" ? 0 : (i % 4) + 2,
    price: status === "done" ? (300 + i * 10) * 1000 : null,
    pay: status === "done" ? "paid" : "unpaid",
  };
});

/** Kho dữ liệu trong bộ nhớ. order-actions.ts là nơi duy nhất được sửa. */
export const ORDERS: Order[] = [...seeded, ...generated];

export const CANCELLED: CancelledOrder[] = [
  {
    code: "HF-8921", customer: "Nguyễn Mai Phương", phone: "0912.882.xxx",
    service: "Sửa chữa điều hòa Daikin Inverter", category: "Đơn sửa điện lạnh",
    address: "Tầng 8 Căn 804, Discovery Complex, Q. Cầu Giấy, Hà Nội",
    source: "customer", cancelledAt: "10:30 24/10", techName: "Trần Đình Quyết",
    reason: "Khách bận việc gia đình đột xuất, đã tự gọi thợ quản lý chung cư sửa gấp.",
    refund: "pending",
    report: {
      reason: "Khách không đồng ý giá sau khi kiểm tra",
      note: "Đã tháo vỏ dàn lạnh kiểm tra hỏng tụ quạt, báo giá 480k khách thấy đắt nên không đồng ý sửa, yêu cầu thợ rập lại.",
      rating: 4.9, checkedIn: true, checkInAt: "14:05",
    },
  },
  {
    code: "HF-8930", customer: "Trần Thị Bích", phone: "0988.318.xxx",
    service: "Bảo dưỡng máy giặt Electrolux", category: "Đơn vệ sinh bảo trì",
    address: "Số 12 ngõ 45, Thanh Xuân, Hà Nội",
    source: "ktv", cancelledAt: "11:15 24/10", techName: "Lê Văn Hùng",
    reason: "KTV gặp sự cố hỏng xe đột xuất trên đường di chuyển, không kịp ca sau.", refund: "none",
  },
  {
    code: "HF-8942", customer: "Phạm Quốc Hưng", phone: "0903.104.xxx",
    service: "Thông tắc bồn cầu và đường ống", category: "Đơn khẩn cấp điện nước",
    address: "Số 8 Trần Duy Hưng, Cầu Giấy, Hà Nội",
    source: "system", cancelledAt: "12:00 24/10", techName: null,
    reason: "Quá thời hạn 30 phút phát đơn tự động không có KTV nhận trong khu vực.", refund: "none",
  },
  {
    code: "HF-8945", customer: "Lê Hoài Nam", phone: "0977.218.xxx",
    service: "Sửa bình nóng lạnh Ariston 30L", category: "Đơn sửa gia dụng",
    address: "Số 5 Khuất Duy Tiến, Thanh Xuân, Hà Nội",
    source: "customer", cancelledAt: "14:20 24/10", techName: "Hoàng Trọng Kim",
    reason: "Khách báo thiết bị tự hoạt động lại bình thường sau khi gạt aptomat nguồn.", refund: "none",
  },
  {
    code: "HF-8948", customer: "Hoàng Minh Thảo", phone: "0934.551.xxx",
    service: "Thay lõi lọc nước Kangaroo 10 cấp", category: "Đơn thay thế linh kiện",
    address: "Số 31 Nguyễn Chí Thanh, Đống Đa, Hà Nội",
    source: "ktv", cancelledAt: "15:05 24/10", techName: "Đỗ Văn Giang",
    reason: "KTV phát sinh làm thêm 2 giờ tại đơn trước, không kịp di chuyển sang đơn mới.", refund: "none",
  },
  {
    code: "HF-8953", customer: "Vũ Đình Trọng", phone: "0915.662.xxx",
    service: "Sửa máy lọc không khí Sharp", category: "Đơn sửa thiết bị gia dụng",
    address: "Số 90 Tây Sơn, Đống Đa, Hà Nội",
    source: "customer", cancelledAt: "16:45 24/10", techName: "Vũ Duy Anh",
    reason: "Khu vực mất điện đột xuất kéo dài, khách xin hủy để gửi máy bảo hành trung tâm.", refund: "none",
  },
];

/* ---------- Đọc / lọc ---------- */
export interface OrderFilter {
  q: string;
  area: Area | "all";
  status: OrderStatus | "all";
  day: OrderDay | "all";
}
export const EMPTY_FILTER: OrderFilter = { q: "", area: "all", status: "all", day: "all" };

export interface OrderSort {
  key: "code" | "customer";
  dir: 1 | -1;
}

export function listOrders(f: OrderFilter, sort?: OrderSort | null): Order[] {
  const q = f.q.trim().toLowerCase();
  const rows = ORDERS.filter(
    (o) =>
      (f.area === "all" || o.area === f.area) &&
      (f.status === "all" || o.status === f.status) &&
      (f.day === "all" || o.day === f.day) &&
      (!q || `${o.code} ${o.customer} ${o.phone} ${o.service}`.toLowerCase().includes(q)),
  );
  if (!sort) return rows;
  return [...rows].sort((a, b) => a[sort.key].localeCompare(b[sort.key], "vi") * sort.dir);
}

export const getOrder = (code: string) => ORDERS.find((o) => o.code === code) ?? null;
export const countToday = () => ORDERS.filter((o) => o.day === "today").length;

export interface CancelledFilter {
  q: string;
  source: CancelSource | "all";
}

export function listCancelled(f: CancelledFilter): CancelledOrder[] {
  const q = f.q.trim().toLowerCase();
  return CANCELLED.filter(
    (c) =>
      (f.source === "all" || c.source === f.source) &&
      (!q || `${c.code} ${c.customer} ${c.techName ?? ""} ${c.service}`.toLowerCase().includes(q)),
  );
}

export const countCancelled = (source: CancelSource | "all") =>
  source === "all" ? CANCELLED.length : CANCELLED.filter((c) => c.source === source).length;