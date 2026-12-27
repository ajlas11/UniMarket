import { useCallback, useEffect, useState } from 'react';
type Result<T, A> = { arg: A; attempt: number; data?: T; error?: boolean };
/** Loads data for an argument. Pass a stable load function. */
export function useRemote<T, A extends string | undefined>(
  load: (arg: A, signal: AbortSignal) => Promise<T>,
  arg: A,
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T, A>>();
  useEffect(() => {
    const controller = new AbortController();
    load(arg, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ arg, attempt, data });
      },
      () => {
        if (!controller.signal.aborted)
          setResult({ arg, attempt, error: true });
      },
    );
    return () => controller.abort();
  }, [load, arg, attempt]);
  const current =
    result && result.arg === arg && result.attempt === attempt
      ? result
      : undefined;
  return {
    data: current?.data,
    error: current?.error ?? false,
    loading: !current,
    retry: useCallback(() => setAttempt((value) => value + 1), []),
  };
}
