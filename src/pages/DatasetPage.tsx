import { memo, useMemo, type Dispatch } from 'react';
import { ClassScatterChart } from '../components/charts/ClassScatterChart';
import { DatasetInfo } from '../components/dataset/DatasetInfo';
import { summarizeDataset } from '../components/dataset/datasetSummary';
import { GenerationControls } from '../components/dataset/GenerationControls';
import { SequenceTable } from '../components/dataset/SequenceTable';
import { Placeholder, StatTile } from '../components/layout/Blocks';
import { PageHeader, PageLayout, SaveGroup, Section } from '../components/layout/PageLayout';
import { CLASS_SPECS, RHYTHM_CLASSES } from '../domain/classes';
import { datasetToCsv } from '../export/csv';
import { saveTextFile } from '../export/download';
import { buildDatasetExport, toJson } from '../export/json';
import { useI18n } from '../i18n/I18nProvider';
import type { Action, DatasetInfo as Dataset, GenField, JobState } from '../state/appReducer';
import type { GenFormResult } from '../state/forms';

interface Props {
  form: Record<GenField, string>;
  parsed: GenFormResult;
  job: JobState;
  dataset: Dataset | null;
  trainingRunning: boolean;
  dispatch: Dispatch<Action>;
  onGenerate: () => void;
  onCancel: () => void;
  onImport: (file: File) => void;
  onSaved: (fileName: string) => void;
  onSaveFailed: (message: string) => void;
}

/** Dataset overview; memoized so it does not re-render while training progress streams in. */
const DatasetOverview = memo(function DatasetOverview({
  dataset,
  onSaved,
  onSaveFailed,
}: {
  dataset: Dataset | null;
  onSaved: (fileName: string) => void;
  onSaveFailed: (message: string) => void;
}) {
  const { t, f, cls } = useI18n();
  const d = t.dataset;
  const summary = useMemo(() => (dataset ? summarizeDataset(dataset) : null), [dataset]);
  const approxBytes = useMemo(() => (dataset ? JSON.stringify(dataset.samples).length : 0), [dataset]);

  return (
    <>
      <PageHeader
        title={d.title}
        description={
          dataset
            ? dataset.source === 'generated'
              ? d.summaryGenerated(f.int(dataset.samples.length), dataset.seed)
              : d.summaryLoaded(f.int(dataset.samples.length), dataset.fileName)
            : d.intro
        }
        actions={
          <>
            {dataset && summary && <DatasetInfo dataset={dataset} summary={summary} approxBytes={approxBytes} />}
            <SaveGroup
              items={[
                {
                  label: 'CSV',
                  disabled: !dataset,
                  title: dataset ? d.saveCsvTitle : d.needDataset,
                  onClick: () => dataset && onSaved(saveTextFile(datasetToCsv(dataset.samples), 'rhythm-dataset', 'csv', 'text/csv')),
                },
                {
                  label: 'JSON',
                  disabled: !dataset,
                  title: dataset ? d.saveJsonTitle : d.needDataset,
                  onClick: () => dataset && onSaved(saveTextFile(toJson(buildDatasetExport(dataset)), 'rhythm-dataset', 'json', 'application/json')),
                },
              ]}
            />
          </>
        }
      />

      {!dataset || !summary ? (
        <Placeholder title={d.emptyTitle} className="h-72">
          {d.emptyBody}
        </Placeholder>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatTile label={d.tileTotal} value={f.int(dataset.samples.length)} hint={d.tileSequences} />
            {RHYTHM_CLASSES.map((c) => {
              const s = summary[c];
              return <StatTile key={c} label={cls(c)} color={CLASS_SPECS[c].color} value={f.int(s?.count ?? 0)} hint={s ? d.tileAvgBpm(f.int(60000 / s.meanRR)) : d.tileNone} />;
            })}
          </div>

          <ClassScatterChart samples={dataset.samples} onExported={onSaved} onExportFailed={onSaveFailed} />

          <Section title={d.tableTitle} description={d.tableHint}>
            <SequenceTable samples={dataset.samples} summary={summary} />
          </Section>
        </>
      )}
    </>
  );
});

export function DatasetPage({ form, parsed, job, dataset, trainingRunning, dispatch, onGenerate, onCancel, onImport, onSaved, onSaveFailed }: Props) {
  const { t } = useI18n();
  return (
    <PageLayout
      railLabel={t.dataset.railLabel}
      rail={
        <GenerationControls
          form={form}
          parsed={parsed}
          job={job}
          hasDataset={dataset !== null}
          locked={trainingRunning}
          dispatch={dispatch}
          onGenerate={onGenerate}
          onCancel={onCancel}
          onImport={onImport}
        />
      }
    >
      <DatasetOverview dataset={dataset} onSaved={onSaved} onSaveFailed={onSaveFailed} />
    </PageLayout>
  );
}
