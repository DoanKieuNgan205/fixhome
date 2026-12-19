// components/operator/shared/use-async.ts
"use client";

import { useEffect, useState } from "react";
import { orderErrorMessage } from "@/lib/operator/order-actions";

interface AsyncState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/** Gọi `fn` mỗi khi `deps` đổi. Hủy request cũ. `reload()` gọi lại với cùng deps. */
export function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    fn(ac.signal)
      .then((data) => {
        if (!ac.signal.aborted) setState({ data, error: null, loading: false });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return;
        setState((s) => ({ ...s, error: orderErrorMessage(e), loading: false }));
      });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}