import { memo, useEffect, useRef, useState } from 'react';
import type { Sample } from '../../domain/classes';
import { runBenchmark, type BenchmarkMode, type BenchmarkResult } from '../../domain/benchmark';
import type { TrainConfig } from '../../domain/training';
import { downloadText, timestampedName } from '../../export/download';
import { fmtDuration, fmtInt, fmtPct } from '../../lib/format';
import type { LogLevel } from '../../state/appReducer';
import { Button } from '../controls/Button';
import { DownloadIcon, GaugeIcon } from '../icons';
import { InfoPopover } from '../layout/InfoPopover';
import { Panel, Placeholder } from '../layout/Panel';

const MODE_LABEL: Record<BenchmarkMode, string> = { worker: 'Web Worker', 'main-thread': 'Main thread' };
/** A UI that cannot draw a frame for longer than this feels frozen. */
const RESPONSIVE_LIMIT_MS = 100;

interface Props {
  samples: Sample[];
  config: TrainConfig | null;
  blockers: string[];
  locked: boolean;
  onLog: (level: LogLevel, message: string) => void;
}

/**
 * Animated purely by requestAnimationFrame (not CSS, which can keep running on
 * the compositor thread) — so it visibly freezes whenever the main thread is blocked.
 */
function Heartbeat({ active }: { active: boolean }) {
  const dotRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!active) return;
    let id = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const phase = ((t - start) / 1200) % 1;
      const x = phase < 0.5 ? phase * 2 : 2 - phase * 2;
      if (dotRef.current) dotRef.current.style.left = `calc(${x * 100}% - ${x * 12}px)`;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active]);
  return (
    <div className="flex items-center gap-2 text-[11px] text-slate-500">
      <span className="shrink-0">UI heartbeat</span>
      <div className="relative h-3 flex-1 rounded-full bg-slate-100" aria-hidden="true">
        <span ref={dotRef} className={`absolute top-0 h-3 w-3 rounded-full ${active ? 'bg-sky-500' : 'bg-slate-300'}`} style={{ left: 0 }} />
      </div>
      <span className="w-40 shrink-0">{active ? 'moving = UI is responsive' : 'idle'}</span>
    </div>
  );
}

function resultsToCsv(results: BenchmarkResult[]): string {
  const header = ['mode', 'epochs', 'train_samples', 'train_ms', 'wall_ms', 'max_frame_gap_ms', 'long_frames', 'dropped_frames', 'test_accuracy', 'ui_responsive'];
  const rows = results.map((r) => [
    r.mode,
    r.outcome.finalIteration,
    r.outcome.trainCount,
    r.outcome.trainMs.toFixed(1),
    r.wallMs.toFixed(1),
    r.frames.maxGapMs.toFixed(1),
    r.frames.longFrames,
    r.frames.droppedFrames,
    r.outcome.evaluation ? r.outcome.evaluation.accuracy.toFixed(4) : '',
    r.frames.maxGapMs < RESPONSIVE_LIMIT_MS ? 'yes' : 'no',
  ]);
  return '﻿' + [header, ...rows].map((r) => r.join(',')).join('\r\n') + '\r\n';
}

export const BenchmarkPanel = memo(function BenchmarkPanel({ samples, config, blockers, locked, onLog }: Props) {
  const [running, setRunning] = useState<BenchmarkMode | null>(null);
  const [results, setResults] = useState<BenchmarkResult[]>([]);
  const disabled = running !== null || locked || !config || blockers.length > 0;

  const run = async (mode: BenchmarkMode) => {
    if (!config) return;
    setRunning(mode);
    onLog('info', `Benchmark started: ${MODE_LABEL[mode]}, ${fmtInt(samples.length)} sequences, ${fmtInt(config.iterations)} epochs.`);
    try {
      const result = await runBenchmark(mode, samples, config);
      setResults((prev) => [...prev, result]);
      onLog(
        'success',
        `Benchmark ${MODE_LABEL[mode]}: train ${fmtDuration(result.outcome.trainMs)}, wall ${fmtDuration(result.wallMs)}, ` +
          `longest UI freeze ${fmtDuration(result.frames.maxGapMs)}, ${fmtInt(result.frames.droppedFrames)} dropped frames.`,
      );
    } catch (err) {
      onLog('error', `Benchmark failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setRunning(null);
    }
  };

  return (
    <Panel
      id="benchmark"
      title="Parallelism benchmark"
      subtitle="Runs the same training job in a Web Worker and on the main thread, and measures how long the UI freezes."
      actions={
        <InfoPopover label="About the benchmark" title="What is measured">
          <ul className="list-disc space-y-1 pl-4">
            <li>
              <b>Train time:</b> Measured inside the training code (performance.now()).
            </li>
            <li>
              <b>Wall time:</b> Seen by the UI thread; for the worker it includes start-up and message passing.
            </li>
            <li>
              <b>Longest UI freeze:</b> The largest gap between two animation frames while the job ran. Above {RESPONSIVE_LIMIT_MS} ms the page feels frozen.
            </li>
            <li>
              <b>Dropped frames:</b> Frames missed relative to a 60 Hz display.
            </li>
          </ul>
          <p className="mt-2">Expected: similar train time in both modes (one worker gives responsiveness, not speed-up), but the main-thread run freezes the page for the entire job.</p>
        </InfoPopover>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<GaugeIcon />} disabled={disabled} onClick={() => run('worker')}>
            {running === 'worker' ? 'Running in worker…' : 'Run in Web Worker'}
          </Button>
          <Button variant="danger" icon={<GaugeIcon />} disabled={disabled} onClick={() => run('main-thread')} title="The page will freeze until training finishes">
            {running === 'main-thread' ? 'Running on main thread…' : 'Run on main thread (freezes UI)'}
          </Button>
          <Button size="sm" variant="ghost" icon={<DownloadIcon />} disabled={results.length === 0} onClick={() => downloadText(resultsToCsv(results), timestampedName('benchmark', 'csv'), 'text/csv')}>
            Save CSV
          </Button>
          <Button size="sm" variant="ghost" disabled={results.length === 0 || running !== null} onClick={() => setResults([])}>
            Clear
          </Button>
        </div>
        <p className="text-[11px] text-slate-500">
          Uses the current dataset selection and training settings
          {config ? ` (${fmtInt(samples.length)} sequences, ${fmtInt(config.iterations)} epochs, learning rate ${config.learningRate})` : ''}.
          {blockers.length > 0 && <span className="text-amber-700"> {blockers[0]}</span>}
        </p>
        <Heartbeat active={running !== null} />

        {results.length === 0 ? (
          <Placeholder title="Benchmark results will appear here">Run both modes to compare training time and UI responsiveness.</Placeholder>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-2 py-1.5 font-medium">Mode</th>
                  <th className="px-2 py-1.5 text-right font-medium">Epochs</th>
                  <th className="px-2 py-1.5 text-right font-medium">Train time</th>
                  <th className="px-2 py-1.5 text-right font-medium">Wall time</th>
                  <th className="px-2 py-1.5 text-right font-medium">Longest UI freeze</th>
                  <th className="px-2 py-1.5 text-right font-medium">Dropped frames</th>
                  <th className="px-2 py-1.5 text-right font-medium">Accuracy</th>
                  <th className="px-2 py-1.5 font-medium">UI usable</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {results.map((r, i) => {
                  const ok = r.frames.maxGapMs < RESPONSIVE_LIMIT_MS;
                  return (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-2 py-1 font-medium">{MODE_LABEL[r.mode]}</td>
                      <td className="px-2 py-1 text-right">{fmtInt(r.outcome.finalIteration)}</td>
                      <td className="px-2 py-1 text-right">{fmtDuration(r.outcome.trainMs)}</td>
                      <td className="px-2 py-1 text-right">{fmtDuration(r.wallMs)}</td>
                      <td className="px-2 py-1 text-right">{fmtDuration(r.frames.maxGapMs)}</td>
                      <td className="px-2 py-1 text-right">{fmtInt(r.frames.droppedFrames)}</td>
                      <td className="px-2 py-1 text-right">{fmtPct(r.outcome.evaluation?.accuracy)}</td>
                      <td className="px-2 py-1">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{ok ? 'YES' : 'NO'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Panel>
  );
});
