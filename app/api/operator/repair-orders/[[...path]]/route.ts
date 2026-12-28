// app/api/operator/repair-orders/[[...path]]/route.ts
// Một route chuyển tiếp cho toàn bộ endpoint repair-orders của nhân viên vận hành,
// dùng hàm proxy có sẵn của dự án (token, refresh token, mã lỗi).
import { NextRequest, NextResponse } from "next/server";
// TODO: đổi đường dẫn import cho đúng file đang chứa hàm `proxy` của bạn
import { proxy } from "@/lib/api/backend";
type Ctx = { params: Promise<{ path?: string[] }> };

const ID = "[^/]+";
// Chỉ cho đi qua các đường dẫn có trong Swagger
const GET_OK = [
  /^$/,
  /^manual-assignment$/,
  new RegExp(`^${ID}$`),
  new RegExp(`^${ID}/(history|notes|quotes|matching-status|manual-technicians)$`),
  new RegExp(`^${ID}/quotes/${ID}$`),
];

const POST_OK = [
  /^$/, // tạo đơn hộ khách
  new RegExp(
    `^${ID}/(notes|manual-invitations|confirm-assignment|decline-proposal|approve-quote-change|confirm-completion|cancel)$`
  ),
  new RegExp(`^${ID}/manual-assignment/expire$`), // kết thúc điều phối thủ công
];

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function forward(req: NextRequest, ctx: Ctx, method: "GET" | "POST") {
  const segments = (await ctx.params).path ?? [];
  if (segments.some((s) => !s || s === ".." || s.includes("/"))) return fail("VALIDATION", 400);

  const sub = segments.join("/");
  if (!(method === "GET" ? GET_OK : POST_OK).some((re) => re.test(sub))) return fail("NOT_FOUND", 404);

  // Một số POST không có body (vd confirm-completion) nên body rỗng là hợp lệ
  let body: unknown;
  if (method === "POST") {
    const text = await req.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return fail("VALIDATION", 400);
      }
    }
  }

  // proxy ghép API_BASE_URL + path, nên query string đi kèm trong path
  const path =
    `/operator/repair-orders${segments.length ? `/${segments.map(encodeURIComponent).join("/")}` : ""}` +
    req.nextUrl.search;

  // Chuyển tiếp Idempotency-Key (backend bắt buộc khi tạo đơn)
  const idem = req.headers.get("idempotency-key");
  return proxy(path, method, body, idem ? { "Idempotency-Key": idem } : undefined);
}

export const GET = (req: NextRequest, ctx: Ctx) => forward(req, ctx, "GET");
export const POST = (req: NextRequest, ctx: Ctx) => forward(req, ctx, "POST");