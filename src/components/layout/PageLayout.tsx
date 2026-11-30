import type { ReactNode } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { ArrowRightIcon, DownloadIcon } from '../icons';

/**
 * Every page: settings on the left, the work area on the right.
 * On small screens the settings column stacks above the work area.
 */
export function PageLayout({ rail, railLabel, children }: { rail: ReactNode; railLabel: string; children: ReactNode }) {
  return (
    <div className="lg:grid lg:min-h-[calc(100vh-3.5rem)] lg:grid-cols-[22rem_minmax(0,1fr)]">
      {/* The column carries the background so it spans the whole page height. */}
      <div className="border-b border-slate-200 bg-slate-50 lg:border-r lg:border-b-0">
        <aside aria-label={railLabel} className="px-5 py-6">
          {rail}
        </aside>
      </div>
      <main className="min-w-0 px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-8">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A titled group inside the settings column. Groups are separated by a rule, not boxed. */
export function RailSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="mt-5 border-t border-slate-200 pt-5 first:mt-0 first:border-t-0 first:pt-0">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A titled block in the work area. */
export function Section({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export interface SaveItem {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Tooltip; explains why the item is disabled. */
  title?: string;
}

/** The save actions of one page, shown next to what they save. */
export function SaveGroup({ items }: { items: SaveItem[] }) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t.common.save} className="flex items-center gap-2">
      <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
        <DownloadIcon /> {t.common.save}
      </span>
      <div className="inline-flex overflow-hidden rounded-md border border-slate-300 bg-white">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            disabled={item.disabled}
            title={item.title}
            className="border-l border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 first:border-l-0 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-white"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Shown instead of a page that cannot be used yet, with a link to the page that unlocks it. */
export function EmptyState({ title, children, href, linkLabel }: { title: string; children: ReactNode; href: string; linkLabel: string }) {
  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{children}</p>
        <a
          href={href}
          className="mt-6 inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-black"
        >
          {linkLabel} <ArrowRightIcon />
        </a>
      </div>
    </main>
  );
}

/** "Next step" link at the bottom of a settings column. */
export function NextStepLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="mt-6 flex items-center justify-between rounded-md border border-slate-900 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-900 hover:text-white"
    >
      {children} <ArrowRightIcon />
    </a>
  );
}

