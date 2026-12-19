// lib/operator/complaint-read.ts
// Lớp đọc dữ liệu khiếu nại. Hiện dùng dữ liệu mẫu.
// TODO: khi có API, thay bằng backendGet("/operator/complaints", ...) và map sang Complaint.
import { ME } from "./mock-support"
import { allComplaints } from "./mock-complaints"
import type { Complaint, ComplaintCounts, ComplaintList, ComplaintTab, ComplaintType, PartyRole } from "./complaint-types"

export type ComplaintQuery = {
  tab: ComplaintTab; q?: string; party?: PartyRole; type?: ComplaintType; owner?: "unassigned" | "others" | "mine"; page: number; pageSize: number
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const mine = (c: Complaint) => c.assignee?.id === ME.id

function inTab(c: Complaint, tab: ComplaintTab) {
  if (tab === "resolved") return c.status === "resolved"
  if (tab === "mine") return c.status === "in_progress" && mine(c)
  return c.status === "new" || (c.status === "in_progress" && !mine(c)) // hàng chờ: chưa xử lý + người khác đang giữ
}

export function getCounts(): ComplaintCounts {
  const all = allComplaints()
  return {
    new: all.filter((c) => inTab(c, "new")).length,
    mine: all.filter((c) => inTab(c, "mine")).length,
    resolved: all.filter((c) => inTab(c, "resolved")).length,
  }
}

export async function getComplaints(query: ComplaintQuery): Promise<ComplaintList> {
  const q = query.q ? norm(query.q) : ""
  const rows = allComplaints()
    .filter((c) => inTab(c, query.tab))
    .filter((c) => !query.party || c.complainant.role === query.party)
    .filter((c) => !query.type || c.type === query.type)
    .filter((c) => {
      if (!query.owner) return true
      if (query.owner === "unassigned") return !c.assignee
      if (query.owner === "mine") return mine(c)
      return !!c.assignee && !mine(c)
    })
    .filter((c) => !q || norm(`${c.code} ${c.subject} ${c.order.code} ${c.complainant.name} ${c.respondent.name} ${c.complainant.phone} ${c.complainant.refId ?? ""} ${c.respondent.refId ?? ""}`).includes(q))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) * (query.tab === "resolved" ? -1 : 1))
  const start = (query.page - 1) * query.pageSize
  return {
    items: rows.slice(start, start + query.pageSize), total: rows.length,
    totalPages: Math.max(1, Math.ceil(rows.length / query.pageSize)), counts: getCounts(), now: new Date().toISOString(),
  }
}

export async function getComplaint(code: string): Promise<{ complaint: Complaint; now: string }> {
  const c = allComplaints().find((x) => x.code === code)
  if (!c) throw new Error("NOT_FOUND")
  return { complaint: c, now: new Date().toISOString() }
}