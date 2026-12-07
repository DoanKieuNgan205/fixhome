// components/operator/shared/use-toast.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** const { show, node } = useToast(); ... {node} */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const node = msg ? (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg"
    >
      {msg}
    </div>
  ) : null;

  return { show, node };
}