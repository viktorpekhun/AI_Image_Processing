import { useI18n } from '../../i18n/I18nProvider';
import type { Progress } from '../../state/appReducer';

interface ProgressBarProps {
  label: string;
  progress: Progress | null;
  running: boolean;
  /** Unit of the counter, e.g. "sequences" or "epochs". */
  unit: string;
  idleText: string;
}

/** Determinate progress driven by real counts reported by the worker — never an endless spinner. */
export function ProgressBar({ label, progress, running, unit, idleText }: ProgressBarProps) {
  const { f } = useI18n();
  const pct = progress && progress.total > 0 ? Math.min(100, (progress.current / progress.total) * 100) : 0;
  const complete = !running && progress !== null && pct >= 100;
  const barColor = running ? 'bg-sky-500' : complete ? 'bg-emerald-500' : 'bg-amber-400';
  const text = progress
    ? `${f.int(progress.current)} / ${f.int(progress.total)} ${unit} (${f.pct(Math.floor(pct) / 100, 0)})`
    : idleText;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-[11px]">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="tabular-nums text-slate-500">{text}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-valuetext={text}
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
      >
        <div className={`h-full rounded-full transition-[width] duration-150 ease-out ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
