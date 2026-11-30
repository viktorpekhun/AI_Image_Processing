import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { InfoIcon } from '../icons';

interface InfoPopoverProps {
  /** Accessible name of the trigger, e.g. "Dataset details". */
  label: string;
  title: string;
  children: ReactNode;
  align?: 'left' | 'right';
  width?: string;
}

/** The "info" icon required by the assignment: click to see details, Esc / outside click to close. */
export function InfoPopover({ label, title, children, align = 'right', width = 'w-[22rem]' }: InfoPopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-base transition ${
          open ? 'bg-sky-100 text-sky-700' : 'text-slate-400 hover:bg-slate-100 hover:text-sky-600'
        }`}
      >
        <InfoIcon />
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={title}
          className={`absolute top-9 z-30 max-w-[calc(100vw-2rem)] ${width} ${align === 'right' ? 'right-0' : 'left-0'} rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-xl`}
        >
          <p className="mb-2 text-sm font-semibold text-slate-900">{title}</p>
          {children}
        </div>
      )}
    </div>
  );
}

/** Two-column key/value table used inside info popovers. */
export function InfoTable({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-slate-500">{k}</dt>
          <dd className="font-medium tabular-nums text-slate-800">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
