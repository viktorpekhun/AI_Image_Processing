import { memo, useState } from 'react';
import { fmtClock } from '../../lib/format';
import type { LogEntry, LogLevel } from '../../state/appReducer';
import { Button } from '../controls/Button';
import { DownloadIcon, TrashIcon } from '../icons';
import { Panel, Placeholder } from '../layout/Panel';

const LEVEL_STYLE: Record<LogLevel, string> = {
  info: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-100 text-emerald-700',
  warn: 'bg-amber-100 text-amber-800',
  error: 'bg-red-100 text-red-700',
};

interface Props {
  log: LogEntry[];
  onSave: () => void;
  onClear: () => void;
}

export const LogPanel = memo(function LogPanel({ log, onSave, onClear }: Props) {
  const [filter, setFilter] = useState<'all' | LogLevel>('all');
  const visible = (filter === 'all' ? log : log.filter((e) => e.level === filter)).slice().reverse();

  return (
    <Panel
      id="log"
      title="Operation log"
      subtitle="Newest first. Every generation, training run, timing and error is recorded here."
      actions={
        <>
          <label className="sr-only" htmlFor="log-filter">
            Filter log by level
          </label>
          <select
            id="log-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'all' | LogLevel)}
            className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-xs text-slate-700"
          >
            <option value="all">All levels</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warn">Warnings</option>
            <option value="error">Errors</option>
          </select>
          <Button size="sm" icon={<DownloadIcon />} disabled={log.length === 0} onClick={onSave} title="Save the log as a .txt file">
            Save log
          </Button>
          <Button size="sm" variant="ghost" icon={<TrashIcon />} disabled={log.length === 0} onClick={onClear} title="Clear all log entries">
            Clear
          </Button>
        </>
      }
    >
      {visible.length === 0 ? (
        <Placeholder title={log.length === 0 ? 'No operations yet' : 'No entries for this filter'}>Actions such as generating data or training are logged here.</Placeholder>
      ) : (
        <ol className="max-h-72 space-y-1 overflow-y-auto pr-1 font-mono text-[11px]" aria-live="polite">
          {visible.map((e) => (
            <li key={e.id} className="flex gap-2 rounded px-1 py-0.5 hover:bg-slate-50">
              <time className="shrink-0 text-slate-400" dateTime={new Date(e.at).toISOString()}>
                {fmtClock(e.at)}
              </time>
              <span className={`h-fit shrink-0 rounded px-1.5 text-[10px] font-semibold uppercase ${LEVEL_STYLE[e.level]}`}>{e.level}</span>
              <span className="font-sans text-xs text-slate-700">{e.message}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
});
