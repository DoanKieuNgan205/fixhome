"use client"

// components/admin/areas/area-map.tsx
// Bản đồ minh họa các khu vực (SVG). Khi có dữ liệu ranh giới thật, thay bằng thư viện bản đồ.
import { statusOf, type Area } from "@/lib/admin/area-types"

const FILL = { on: "#dcfce7", no_tech: "#ffedd5", off: "#e2e8f0" }
const STROKE = { on: "#16a34a", no_tech: "#f97316", off: "#94a3b8" }

function hex(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * 0.8 * Math.sin(a)).toFixed(1)}`
  }).join(" ")
}

export function AreaMap({ areas, selected, onSelect }: { areas: Area[]; selected?: string; onSelect: (code: string) => void }) {
  return (
    <svg viewBox="0 0 100 80" className="h-full w-full rounded-lg bg-sky-50" role="img" aria-label="Bản đồ khu vực hoạt động">
      <path d="M0 62 C 25 50, 45 74, 70 58 S 100 52, 100 52 L100 80 L0 80 Z" fill="#dbeafe" />
      {areas.map((a) => {
        const st = statusOf(a)
        const r = 5 + Math.min(4, a.registered / 10)
        const on = selected === a.code
        const cx = a.pos.x, cy = a.pos.y * 0.8
        return (
          <g key={a.code} onClick={() => onSelect(a.code)} className="cursor-pointer">
            <polygon points={hex(cx, cy, r)} fill={FILL[st]} stroke={on ? "#f97316" : STROKE[st]} strokeWidth={on ? 0.9 : 0.5}
              strokeDasharray={st === "off" ? "1.5 1" : undefined} />
            <text x={cx} y={cy + 0.5} fontSize="2.4" textAnchor="middle" fill="#334155">{a.name.replace(/^(Phường|Xã|Thị trấn) /, "")}</text>
            {st !== "off" && a.ready > 0 && <text x={cx} y={cy + 3.4} fontSize="2" textAnchor="middle" fill="#15803d">{a.ready} KTV</text>}
            {st === "off" && a.waiting > 0 && <text x={cx} y={cy + 3.4} fontSize="2" textAnchor="middle" fill="#dc2626">{a.waiting} khách chờ</text>}
            {st !== "off" && <circle cx={cx - r * 0.45} cy={cy - r * 0.3} r="0.7" fill="#16a34a" />}
          </g>
        )
      })}
    </svg>
  )
}