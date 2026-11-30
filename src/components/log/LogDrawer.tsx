import { memo, useEffect, useRef, useState } from 'react';
import { logToText } from '../../export/csv';
import { saveTextFile } from '../../export/download';
import { useI18n } from '../../i18n/I18nProvider';
import type { LogEntry, LogLevel } from '../../state/appReducer';
import { Button } from '../controls/Button';
import { CloseIcon, DownloadIcon, TrashIcon } from '../icons';
import { Placeholder } from '../layout/Blocks';

const LEVEL_STYLE: Record<LogLevel, string> = {
  info: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-100 text-emerald-700',
  warn: 'bg-amber-100 text-amber-800',
  error: 'bg-red-100 text-red-700',
};

const LEVELS: readonly LogLevel[] = ['info', 'success', 'warn', 'error'];

interface Props {
  open: boolean;
  log: LogEntry[];
  onClose: () => void;
  onClear: () => void;
  onSaved: (fileName: string) => void;
}

/**
 * Right-hand sidebar with the operation log. It is not modal: the page behind it
 * stays usable, so the log can be watched while training runs.
 * Entries are stored language-neutral and rendered in the current language.
 */
export const LogDrawer = memo(function LogDrawer({ open, log, onClose, onClear, onSaved }: Props) {
  const { t, f, logText } = useI18n();
  const [filter, setFilter] = useState<'all' | LogLevel>('all');
  const closeRef = useRef<HTMLButtonElement>(null);
  const visible = open ? (filter === 'all' ? log : log.filter((e) => e.level === filter)).slice().reverse() : [];

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <aside
      id="log-drawer"
      role="dialog"
      aria-modal="false"
      aria-label={t.logs.title}
      inert={!open}
      className={`fixed top-0 right-0 bottom-0 z-40 flex w-full flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out sm:w-[28rem] ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-5">
        <h2 className="text-sm font-semibold text-slate-900">
          {t.logs.title} <span className="ml-1 font-normal text-slate-400 tabular-nums">{log.length}</span>
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t.logs.close}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
        <label className="sr-only" htmlFor="log-filter">
          {t.logs.filter}
        </label>
        <select
          id="log-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'all' | LogLevel)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700"
        >
          <option value="all">{t.logs.levels.all}</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {t.logs.levels[l]}
            </option>
          ))}
        </select>
        <div className="ml-auto flex gap-2">
          <Button
            size="sm"
            icon={<DownloadIcon />}
            disabled={log.length === 0}
            onClick={() => onSaved(saveTextFile(logToText(log, logText), 'operation-log', 'txt', 'text/plain'))}
            title={t.logs.saveTxtTitle}
          >
            {t.logs.saveTxt}
          </Button>
          <Button size="sm" variant="ghost" icon={<TrashIcon />} disabled={log.length === 0} onClick={onClear} title={t.logs.clearTitle}>
            {t.logs.clear}
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {visible.length === 0 ? (
          <Placeholder title={log.length === 0 ? t.logs.emptyTitle : t.logs.emptyFiltered}>{t.logs.emptyBody}</Placeholder>
        ) : (
          <ol className="space-y-2 text-xs" aria-live="polite">
            {visible.map((e) => (
              <li key={e.id} className="border-b border-slate-100 pb-2 last:border-b-0">
                <div className="mb-0.5 flex items-center gap-2">
                  <time className="font-mono text-[11px] text-slate-400" dateTime={new Date(e.at).toISOString()}>
                    {f.clock(e.at)}
                  </time>
                  <span className={`rounded px-1.5 text-[10px] font-semibold uppercase ${LEVEL_STYLE[e.level]}`}>{t.logs.badge[e.level]}</span>
                </div>
                <p className="leading-relaxed text-slate-700">{logText(e.message)}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
});
