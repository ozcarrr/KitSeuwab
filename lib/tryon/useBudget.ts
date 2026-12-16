"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCredits, isAbort, isTryOnError } from "./api";
import type { BudgetStatus, UseBudget } from "./types";

const FALLBACK_ERROR = "We couldn't check try-on availability. Demo models still work.";

export function useBudget(): UseBudget {
  const [status, setStatus] = useState<BudgetStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ctrlRef = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    // Promise callbacks (not an async body) keep setState out of the effect's synchronous path.
    getCredits(ctrl.signal).then(
      (next) => {
        if (ctrl.signal.aborted) return;
        setStatus(next);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (isAbort(err, ctrl.signal)) return;
        setError(isTryOnError(err) ? err.message : FALLBACK_ERROR);
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    load();
    return () => ctrlRef.current?.abort();
  }, [load]);

  const refresh = useCallback(() => {
    setLoading(true);
    load();
  }, [load]);

  return { status, loading, error, refresh };
}
