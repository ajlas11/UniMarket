import { useEffect, useState } from 'react';
import { getJson } from '../services/api';
export function Welcome() {
  const [connected, setConnected] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    getJson<{ status: string }>(
      '/health',
      AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
    )
      .then((data) => setConnected(data.status === 'ok'))
      .catch(() => {
        if (!controller.signal.aborted) setConnected(false);
      });
    return () => controller.abort();
  }, []);
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-5 text-slate-900">
      <section className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm">
        <p className="font-semibold tracking-widest text-teal-700">UL FRI</p>
        <h1 className="mt-4 text-4xl font-bold">UniMarket</h1>
        <p className="mt-2">Dobrodošli na študentski tržnici UL FRI.</p>
        <p
          role="status"
          className="mt-6 border-t border-slate-200 pt-4 text-sm"
        >
          {connected === null
            ? 'Preverjanje povezave …'
            : connected
              ? 'Povezava s strežnikom je vzpostavljena.'
              : 'Strežnik ni dosegljiv. Osvežite stran.'}
        </p>
      </section>
    </main>
  );
}
