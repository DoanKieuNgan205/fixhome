import {
  BarChart3, ClipboardList, Headphones, LayoutDashboard,
  MapPin, ShieldCheck, Users, Wallet,
} from "lucide-react"

export const operatorMenu = [
  { title: "Tổng quan", href: "/operator", icon: LayoutDashboard },
  {
    title: "Tiếp nhận & Đơn hàng",
    href: "/operator/orders",
    icon: ClipboardList,
    children: [
      { title: "Tất cả đơn hàng", href: "/operator/orders" },
      { title: "Tạo yêu cầu sửa chữa", href: "/operator/orders/create" },
      { title: "Duyệt thiết bị mới", href: "/operator/device-requests" },
      { title: "Đơn hủy & đổi lịch", href: "/operator/orders/cancelled" },
    ],
  },
  { title: "Điều phối KTV", href: "/operator/dispatch", icon: MapPin, badge: 4, hasChildren: true },
  {
    title: "Quản lý KTV",
    href: "/operator/technicians",
    icon: Users,
    badge: 5,
    children: [
      { title: "Danh sách", href: "/operator/technicians" },
      { title: "Duyệt hồ sơ & nghiệp vụ", href: "/operator/technician-approvals" },
      { title: "Xác thực tài khoản ngân hàng", href: "/operator/bank-verification" },
      { title: "Tài khoản KTV vi phạm", href: "/operator/technician-violations" },
    ],
  },
  { title: "Thu tiền", href: "/operator/payments", icon: Wallet, hasChildren: true },
  {
    title: "Chăm sóc & Hỗ trợ",
    href: "/operator/support",
    icon: Headphones,
    badge: 7,
    children: [
      { title: "Yêu cầu hỗ trợ", href: "/operator/support" },
      { title: "Khiếu nại", href: "/operator/complaints" },
      { title: "Hồ sơ khách hàng", href: "/operator/customers" },
      { title: "Tài khoản khách hàng vi phạm", href: "/operator/customer-violations" },
      { title: "Đánh giá của khách hàng", href: "/operator/reviews" },
      { title: "Đánh giá bị báo cáo", href: "/operator/reported-reviews" },
    ],
  },
  {
    title: "Bảo hành",
    href: "/operator/warranty",
    icon: ShieldCheck,
    badge: 2,
    children: [{ title: "Yêu cầu bảo hành", href: "/operator/warranty" }],
  },
  { title: "Giám sát & Báo cáo", href: "/operator/reports", icon: BarChart3, hasChildren: true },
]