import { useEffect, useState } from 'react';
import { fmtDuration } from '../../lib/format';

interface ElapsedTimerProps {
  label: string;
  running: boolean;
  startedAt: number | null;
  /** Final duration measured inside the worker; shown once the job is done. */
  elapsedMs: number | null;
}

/** Ticks live while a job runs, then freezes on the worker-measured duration. */
export function ElapsedTimer({ label, running, startedAt, elapsedMs }: ElapsedTimerProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  const value = running && startedAt !== null ? Math.max(0, now - startedAt) : elapsedMs;
  return (
    <div className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 text-xs" aria-live="off">
      <span className="text-slate-500">{label}</span>
      <span className={`font-mono font-semibold tabular-nums ${running ? 'text-sky-700' : 'text-slate-800'}`}>
        {value === null ? '—' : fmtDuration(value)}
        {running && <span className="ml-1 font-sans font-normal text-slate-400">running…</span>}
      </span>
    </div>
  );
}
