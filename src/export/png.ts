export interface PngOptions {
  title: string;
  legend?: { label: string; color: string }[];
  scale?: number;
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const PAD = 16;
const TITLE_H = 28;
const LEGEND_H = 22;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Chart image could not be rendered'));
    img.src = src;
  });
}

/**
 * Renders a chart's <svg> to a PNG blob with a title and legend.
 * Chart colors must be SVG attributes (fill/stroke props), because CSS classes
 * do not survive serialization — the stylesheet is not part of the SVG.
 */
export async function svgElementToPng(svg: SVGSVGElement, { title, legend = [], scale = 2 }: PngOptions): Promise<Blob> {
  const { width, height } = svg.getBoundingClientRect();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  // Recharts omits xmlns; without it the data URL fails to decode as an image.
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('style', `font-family: ${FONT}; font-size: 12px; background: #ffffff`);

  const markup = new XMLSerializer().serializeToString(clone);
  // A data URL (not a blob URL) keeps the canvas untainted.
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`);

  const headerH = TITLE_H + (legend.length ? LEGEND_H : 0);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((width + PAD * 2) * scale);
  canvas.height = Math.ceil((height + headerH + PAD * 2) * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width + PAD * 2, height + headerH + PAD * 2);

  ctx.fillStyle = '#0f172a';
  ctx.font = `600 15px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(title, PAD, PAD + TITLE_H / 2 - 4);

  let x = PAD;
  ctx.font = `12px ${FONT}`;
  for (const item of legend) {
    const y = PAD + TITLE_H + LEGEND_H / 2 - 4;
    ctx.fillStyle = item.color;
    ctx.fillRect(x, y - 5, 10, 10);
    ctx.fillStyle = '#334155';
    ctx.fillText(item.label, x + 14, y);
    x += 14 + ctx.measureText(item.label).width + 18;
  }

  ctx.drawImage(img, PAD, PAD + headerH, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))), 'image/png');
  });
}
