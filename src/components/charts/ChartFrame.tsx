import { useRef, useState, type ReactNode } from 'react';
import { downloadBlob, timestampedName } from '../../export/download';
import { svgElementToPng } from '../../export/png';
import { useI18n } from '../../i18n/I18nProvider';
import { Button } from '../controls/Button';
import { ImageIcon } from '../icons';

export interface LegendItem {
  label: string;
  color: string;
}

interface ChartFrameProps {
  title: string;
  description?: string;
  /** Base file name for the PNG export. */
  fileBase: string;
  legend?: LegendItem[];
  /** When false the chart shows a placeholder and export is disabled. */
  hasData: boolean;
  placeholder: ReactNode;
  onExported?: (fileName: string) => void;
  onExportFailed?: (message: string) => void;
  children: ReactNode;
}

export function ChartFrame({ title, description, fileBase, legend = [], hasData, placeholder, onExported, onExportFailed, children }: ChartFrameProps) {
  const { t } = useI18n();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  const savePng = async () => {
    const svg = bodyRef.current?.querySelector<SVGSVGElement>('svg.recharts-surface');
    if (!svg) return;
    setBusy(true);
    try {
      const blob = await svgElementToPng(svg, { title, legend });
      const name = timestampedName(fileBase, 'png');
      downloadBlob(blob, name);
      onExported?.(name);
    } catch (err) {
      onExportFailed?.(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <figure className="min-w-0">
      <div className="mb-3 flex items-start justify-between gap-2">
        <figcaption className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </figcaption>
        <Button size="sm" variant="ghost" className="shrink-0 whitespace-nowrap" icon={<ImageIcon />} disabled={!hasData || busy} onClick={savePng} title={hasData ? t.common.savePngTitle(title) : t.common.nothingToExport}>
          {t.common.savePng}
        </Button>
      </div>
      {legend.length > 0 && hasData && (
        <ul className="mb-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
              {l.label}
            </li>
          ))}
        </ul>
      )}
      <div ref={bodyRef}>{hasData ? children : placeholder}</div>
    </figure>
  );
}
