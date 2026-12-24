'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, Loader2, Printer } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { CopyButton, TOOL_BUTTON } from '@/components/ui/copy-button';
import { useToast } from '@/components/ui/toast';

/** "20261015_205301", so repeated downloads do not overwrite each other. */
function timestamp(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '_');
}

function download(href: string, fileName: string) {
  const link = document.createElement('a');
  link.href = href;
  link.download = fileName;
  link.click();
}

function toCsv(rows: string[][]): string {
  const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  // The mark at the start makes Excel read the file as UTF-8
  return `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}`;
}

function drawWatermark(canvas: HTMLCanvasElement, dark: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const [width, height, padding] = [210, 50, 28];
  const x = canvas.width - width - padding;
  const y = canvas.height - height - padding;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fillStyle = dark ? '#14161a' : '#ffffff';
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(255, 106, 43, 0.45)' : 'rgba(232, 72, 12, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillStyle = dark ? '#ff6a2b' : '#e8480c';
  ctx.fillText('sonli-usullar.uz', x + width - 18, y + 21);
  ctx.font = '600 11px sans-serif';
  ctx.fillStyle = dark ? '#8d949d' : '#5d646e';
  ctx.fillText('Numeric Methods', x + width - 18, y + 38);
}

async function exportPng(fileName: string) {
  const target = document.querySelector('main');
  if (!target) return;
  // The library is only needed after a click, so it is not part of the page
  const { domToCanvas } = await import('modern-screenshot');
  const root = document.documentElement;
  const dark = root.dataset.theme === 'dark';
  root.dataset.exporting = 'true';
  try {
    const canvas = await domToCanvas(target, {
      backgroundColor: dark ? '#0a0b0d' : '#eceef0',
      scale: 2,
      filter: (node) =>
        !(node instanceof HTMLElement) ||
        !(node.classList.contains('no-export') || node.classList.contains('no-print')),
    });
    drawWatermark(canvas, dark);
    download(canvas.toDataURL('image/png'), `${fileName}_${timestamp()}.png`);
  } finally {
    delete root.dataset.exporting;
  }
}

/** Copy, image, spreadsheet and print for a finished calculation. */
export function ResultTools({
  summary,
  csv,
  fileName,
}: {
  summary: string;
  csv: () => string[][];
  fileName: string;
}) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [exporting, setExporting] = useState(false);

  const savePng = async () => {
    setExporting(true);
    try {
      await exportPng(fileName);
    } catch {
      showToast('error', t('actions.png_error'));
    } finally {
      setExporting(false);
    }
  };
  const saveCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(csv())], { type: 'text/csv;charset=utf-8' }));
    download(url, `${fileName}.csv`);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="no-print no-export flex flex-wrap items-center gap-2"
      role="toolbar"
      aria-label={t('actions.toolbar_label')}
    >
      <CopyButton getText={() => summary} />
      <button type="button" onClick={savePng} disabled={exporting} className={TOOL_BUTTON}>
        {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
        {t(exporting ? 'actions.exporting_png' : 'actions.export_png')}
      </button>
      <button type="button" onClick={saveCsv} className={TOOL_BUTTON}>
        <FileSpreadsheet size={14} />
        {t('actions.export_csv')}
      </button>
      <button type="button" onClick={() => window.print()} className={TOOL_BUTTON}>
        <Printer size={14} />
        {t('actions.print')}
      </button>
    </div>
  );
}
