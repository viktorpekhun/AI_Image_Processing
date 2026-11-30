import type { ReactNode } from 'react';

/** Dashed placeholder that says what will appear in an area and how to get it. */
export function Placeholder({ title, children, className = '' }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 px-4 py-8 text-center ${className}`}>
      <p className="text-sm font-medium text-slate-600">{title}</p>
      {children && <p className="mt-1 max-w-sm text-xs text-slate-500">{children}</p>}
    </div>
  );
}

export function StatTile({ label, value, hint, color }: { label: string; value: ReactNode; hint?: string; color?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        {color && <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: color }} />}
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{value}</div>
      {hint && <div className="text-[11px] text-slate-500">{hint}</div>}
    </div>
  );
}
