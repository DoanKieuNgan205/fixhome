// lib/operator/support-read.ts
// Lớp đọc dữ liệu yêu cầu hỗ trợ. Hiện dùng dữ liệu mẫu.
// TODO: khi có API, thay thân hàm bằng backendGet("/operator/support-tickets", ...) và map sang Ticket.
import { allTickets, ME } from "./mock-support"
import type { IssueKey, OwnerFilter, SenderRole, Ticket, TicketCounts, TicketList, TicketTab } from "./support-types"

export type TicketQuery = {
  tab: TicketTab
  q?: string
  sender?: SenderRole
  issue?: IssueKey
  owner?: OwnerFilter
  page: number
  pageSize: number
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const mine = (t: Ticket) => t.assignee?.id === ME.id

function inTab(t: Ticket, tab: TicketTab) {
  switch (tab) {
    case "closed": return t.status === "closed"
    case "waiting": return t.status === "waiting_customer"
    case "mine": return t.status === "in_progress" && mine(t)
    default: return t.status === "new" || (t.status === "in_progress" && !mine(t)) // hàng chờ: mới + người khác đang giữ
  }
}

export function getCounts(): TicketCounts {
  const all = allTickets()
  return {
    new: all.filter((t) => inTab(t, "new")).length,
    mine: all.filter((t) => inTab(t, "mine")).length,
    waiting: all.filter((t) => inTab(t, "waiting")).length,
    closed: all.filter((t) => inTab(t, "closed")).length,
  }
}

export async function getTickets(query: TicketQuery): Promise<TicketList> {
  const q = query.q ? norm(query.q) : ""
  const rows = allTickets()
    .filter((t) => inTab(t, query.tab))
    .filter((t) => !query.sender || t.sender.role === query.sender)
    .filter((t) => !query.issue || t.issue === query.issue)
    .filter((t) => {
      if (!query.owner) return true
      if (query.owner === "unassigned") return !t.assignee
      if (query.owner === "mine") return mine(t)
      return !!t.assignee && !mine(t)
    })
    .filter((t) => !q || norm(`${t.code} ${t.subject} ${t.sender.name} ${t.sender.phone} ${t.sender.refId ?? ""}`).includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const start = (query.page - 1) * query.pageSize
  return {
    items: rows.slice(start, start + query.pageSize),
    total: rows.length,
    totalPages: Math.max(1, Math.ceil(rows.length / query.pageSize)),
    counts: getCounts(),
    now: new Date().toISOString(),
  }
}

export async function getTicket(code: string): Promise<{ ticket: Ticket; now: string }> {
  const t = allTickets().find((x) => x.code === code)
  if (!t) throw new Error("NOT_FOUND")
  return { ticket: t, now: new Date().toISOString() }
}