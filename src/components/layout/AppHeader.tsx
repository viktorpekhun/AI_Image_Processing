import type { Ref } from 'react';
import { CLASS_SPECS, RHYTHM_CLASSES } from '../../domain/classes';
import { routeHref, ROUTES, type Route } from '../../hooks/useHashRoute';
import { LOCALES, type Locale } from '../../i18n/format';
import { LANGUAGE_NAMES, useI18n } from '../../i18n/I18nProvider';
import { HeartPulseIcon, LogIcon } from '../icons';
import { InfoPopover } from './InfoPopover';

export interface TabStatus {
  text: string;
  /** Highlights the status while a job of this page is running. */
  active?: boolean;
}

interface Props {
  route: Route;
  status: Record<Route, TabStatus>;
  busy: string | null;
  logOpen: boolean;
  unread: number;
  unreadProblems: boolean;
  onToggleLog: () => void;
  logButtonRef: Ref<HTMLButtonElement>;
}

export function AppHeader({ route, status, busy, logOpen, unread, unreadProblems, onToggleLog, logButtonRef }: Props) {
  const { t, cls, locale, setLocale } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-x-6 px-4 sm:px-6 xl:h-14 xl:flex-nowrap">
        <a href={routeHref('dataset')} className="flex h-14 min-w-0 items-center gap-2.5" aria-label={t.app.homeLink}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-red-50 text-lg text-red-600">
            <HeartPulseIcon />
          </span>
          <span className="hidden truncate text-sm font-semibold text-slate-900 sm:inline">{t.app.title}</span>
        </a>

        <nav
          aria-label={t.nav.label}
          className="order-last -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto border-t border-slate-100 px-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 xl:order-none xl:mx-0 xl:w-auto xl:border-t-0 xl:px-0"
        >
          <ol className="flex h-12 items-stretch gap-1 xl:h-14">
            {ROUTES.map((r, i) => {
              const current = r === route;
              const s = status[r];
              return (
                <li key={r} className="flex">
                  <a
                    href={routeHref(r)}
                    aria-current={current ? 'page' : undefined}
                    className={`flex items-center gap-2 border-b-2 px-2 text-sm whitespace-nowrap sm:px-3 ${
                      current ? 'border-slate-900 font-semibold text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <span
                      className={`hidden h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold sm:flex ${current ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'}`}
                    >
                      {i + 1}
                    </span>
                    {t.nav[r]}
                    <span className={`text-xs font-normal tabular-nums ${s.active ? 'text-sky-700' : 'hidden text-slate-400 sm:inline'}`}>{s.text}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="ml-auto flex h-14 shrink-0 items-center gap-2">
          <span
            role="status"
            className={`hidden rounded-full px-2.5 py-1 text-[11px] font-medium xl:inline-block ${busy ? 'bg-sky-100 text-sky-800' : 'bg-emerald-50 text-emerald-700'}`}
          >
            {busy ?? t.app.ready}
          </span>
                    <label className="sr-only" htmlFor="language-select">
            {t.app.language}
          </label>
          <select
            id="language-select"
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            title={t.app.language}
            className="rounded-md border border-slate-300 bg-white py-1.5 pr-7 pl-2.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            {LOCALES.map((l) => (
              <option key={l} value={l} lang={l}>
                {LANGUAGE_NAMES[l]}
              </option>
            ))}
          </select>
          <button
            ref={logButtonRef}
            type="button"
            onClick={onToggleLog}
            aria-expanded={logOpen}
            aria-controls="log-drawer"
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium ${
              logOpen ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <LogIcon />
            {t.logs.button}
            {unread > 0 && !logOpen && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums text-white ${unreadProblems ? 'bg-red-600' : 'bg-slate-700'}`}
                aria-label={t.logs.unread(unread, unreadProblems)}
              >
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>
          <InfoPopover label={t.about.label} title={t.about.label} width="w-[26rem]">
            <div className="space-y-2 leading-relaxed">
              <p>
                {t.about.intro} <b>{t.about.introBold}</b> {t.about.introEnd}
              </p>
              <ul className="space-y-0.5">
                {RHYTHM_CLASSES.map((c) => (
                  <li key={c} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CLASS_SPECS[c].color }} />
                    <b>{cls(c)}</b>: {CLASS_SPECS[c].bpm[0]}–{CLASS_SPECS[c].bpm[1]} {t.bpm}
                  </li>
                ))}
              </ul>
              <ol className="list-decimal space-y-0.5 pl-4">
                {t.about.steps.map(([name, text]) => (
                  <li key={name}>
                    <b>{name}</b>: {text}
                  </li>
                ))}
              </ol>
              <p className="text-slate-500">{t.about.footer}</p>
            </div>
          </InfoPopover>
        </div>
      </div>
    </header>
  );
}
