import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';

interface ElapsedTimerProps {
  label: string;
  running: boolean;
  startedAt: number | null;
  /** Final duration measured inside the worker; shown once the job is done. */
  elapsedMs: number | null;
}

/** Ticks live while a job runs, then freezes on the worker-measured duration. */
export function ElapsedTimer({ label, running, startedAt, elapsedMs }: ElapsedTimerProps) {
  const { t, f } = useI18n();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  const value = running && startedAt !== null ? Math.max(0, now - startedAt) : elapsedMs;
  return (
    <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs" aria-live="off">
      <span className="text-slate-500">{label}</span>
      <span className={`font-mono font-semibold tabular-nums ${running ? 'text-sky-700' : 'text-slate-800'}`}>
        {value === null ? '—' : f.duration(value)}
        {running && <span className="ml-1 font-sans font-normal text-slate-400">{t.common.running}</span>}
      </span>
    </div>
  );
}
