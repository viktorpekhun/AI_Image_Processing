import { memo, type ReactNode } from 'react';
import { Button } from '../controls/Button';
import { DownloadIcon } from '../icons';
import { Panel } from '../layout/Panel';

export type ExportKind = 'dataset-csv' | 'dataset-json' | 'model-json' | 'curve-csv' | 'metrics-csv' | 'log-txt';

interface Props {
  hasDataset: boolean;
  hasModel: boolean;
  hasCurve: boolean;
  hasLog: boolean;
  onExport: (kind: ExportKind) => void;
}

function Row({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-2 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-800">{title}</p>
        <p className="text-[11px] text-slate-500">{description}</p>
      </div>
      <div className="flex gap-1.5">{children}</div>
    </div>
  );
}

export const ExportPanel = memo(function ExportPanel({ hasDataset, hasModel, hasCurve, hasLog, onExport }: Props) {
  const btn = (kind: ExportKind, label: string, enabled: boolean, why: string) => (
    <Button size="sm" icon={<DownloadIcon />} disabled={!enabled} onClick={() => onExport(kind)} title={enabled ? `Download ${label}` : why}>
      {label}
    </Button>
  );
  return (
    <Panel id="export" title="Save results" subtitle="Download data and results. Charts are saved with the “Save PNG” button on each chart.">
      <Row title="Dataset" description="All sequences with mean RR, SD, bpm and class label. CSV opens in Excel.">
        {btn('dataset-csv', 'CSV', hasDataset, 'Generate or load a dataset first')}
        {btn('dataset-json', 'JSON', hasDataset, 'Generate or load a dataset first')}
      </Row>
      <Row title="Trained model" description="brain.js weights + normalization constants + training settings + test metrics.">
        {btn('model-json', 'JSON', hasModel, 'Train a model first')}
      </Row>
      <Row title="Training curve & metrics" description="Error per epoch; confusion matrix with precision / recall / F1.">
        {btn('curve-csv', 'Curve CSV', hasCurve, 'Train a model first')}
        {btn('metrics-csv', 'Metrics CSV', hasModel, 'Train a model first')}
      </Row>
      <Row title="Operation log" description="Every action with timestamps and timings.">
        {btn('log-txt', 'TXT', hasLog, 'The log is empty')}
      </Row>
    </Panel>
  );
});
