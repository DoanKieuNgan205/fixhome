// components/operator/orders/order-stepper.tsx
import { Check } from "lucide-react";
import { ORDER_STEPS } from "@/lib/operator/order-types";

export function OrderStepper({ step, done }: { step: number; done: boolean }) {
  return (
    <ol aria-label="Tiến trình đơn" className="grid grid-cols-3 gap-x-1 gap-y-4 p-4 md:grid-cols-6">
      {ORDER_STEPS.map((label, i) => {
        const n = i + 1;
        const state = done || n < step ? "done" : n === step ? "current" : "todo";
        return (
          <li key={label} className="relative grid justify-items-start gap-1.5 text-[11.5px]">
            {n < ORDER_STEPS.length && (
              <span
                aria-hidden
                className={`absolute left-7 right-0 top-[10px] hidden h-0.5 md:block ${state === "done" ? "bg-emerald-600" : "bg-slate-200"}`}
              />
            )}
            <span
              className={`relative z-10 grid size-[22px] place-items-center rounded-full border-2 text-[11px] font-bold ${
                state === "done"
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : state === "current"
                    ? "border-orange-500 bg-white text-orange-600 ring-4 ring-orange-100"
                    : "border-slate-200 bg-slate-50 text-slate-400"
              }`}
            >
              {state === "done" ? <Check className="size-3" strokeWidth={3} /> : n}
            </span>
            <b className={state === "current" ? "text-orange-600" : "text-slate-800"}>
              {n}. {label}
            </b>
            <small className="text-slate-500">
              {state === "done" ? "Xong" : state === "current" ? "Đang xử lý" : "Chưa tới"}
            </small>
          </li>
        );
      })}
    </ol>
  );
}