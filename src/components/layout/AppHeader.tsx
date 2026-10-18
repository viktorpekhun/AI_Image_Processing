import { CLASS_SPECS, RHYTHM_CLASSES } from '../../domain/classes';
import { HeartPulseIcon } from '../icons';
import { InfoPopover } from './InfoPopover';

interface Props {
  busy: string | null;
}

export function AppHeader({ busy }: Props) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-xl text-red-600">
            <HeartPulseIcon />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-slate-900">Heart Rhythm Classifier</h1>
            <p className="truncate text-xs text-slate-500">Classifies Normal, Tachycardia and Bradycardia from 4 RR intervals. brain.js network, trained in Web Workers.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`hidden rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-block ${busy ? 'bg-sky-100 text-sky-800' : 'bg-emerald-50 text-emerald-700'}`}
            role="status"
          >
            {busy ?? 'Ready'}
          </span>
          <InfoPopover label="About this application" title="About this application" width="w-[26rem]">
            <div className="space-y-2 leading-relaxed">
              <p>
                The app synthesizes heart-rhythm data, trains a small neural network on it and classifies new sequences. Each sequence is <b>4 consecutive RR intervals</b>{' '}
                (time between heartbeats, ms); heart rate = 60 000 / RR.
              </p>
              <ul className="space-y-0.5">
                {RHYTHM_CLASSES.map((c) => (
                  <li key={c} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CLASS_SPECS[c].color }} />
                    <b>{CLASS_SPECS[c].displayName}</b>: {CLASS_SPECS[c].bpm[0]}–{CLASS_SPECS[c].bpm[1]} bpm
                  </li>
                ))}
              </ul>
              <ol className="list-decimal space-y-0.5 pl-4">
                <li>Generate (or load) a dataset.</li>
                <li>Choose which class groups to train on.</li>
                <li>Set epochs and learning rate, then train.</li>
                <li>Enter 4 RR intervals and classify.</li>
              </ol>
              <p className="text-slate-500">
                Generation and training run in background Web Workers, so the page stays responsive. Use the benchmark panel to compare with running on the main thread.
              </p>
            </div>
          </InfoPopover>
        </div>
      </div>
    </header>
  );
}
