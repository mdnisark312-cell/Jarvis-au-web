import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import type { FileFormat, SavedFileItem } from '../types/jarvis';

export const FORMAT_MIME_MAP: Record<FileFormat, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export function sanitizeFileName(title: string, format: FileFormat): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 64);
  const base = cleaned || 'Jarvis_Document';
  return `${base}.${format}`;
}

function hasNonLatinUnicode(text: string): boolean {
  return /[^\u0000-\u00FF]/.test(text);
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function buildUnicodeCanvasPdf(file: SavedFileItem): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidthPt = doc.internal.pageSize.getWidth();
  const pageHeightPt = doc.internal.pageSize.getHeight();
  const scale = 2;
  const pxW = Math.round(pageWidthPt * scale);
  const pxH = Math.round(pageHeightPt * scale);
  const margin = 48 * scale;
  const contentW = pxW - margin * 2;
  const bottomLimit = pxH - margin - 24 * scale;

  const createPageCanvas = (): {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
  } => {
    const canvas = document.createElement('canvas');
    canvas.width = pxW;
    canvas.height = pxH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable for PDF export.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pxW, pxH);
    return { canvas, ctx };
  };

  const pages: HTMLCanvasElement[] = [];
  let { canvas, ctx } = createPageCanvas();
  pages.push(canvas);
  let y = margin;

  const ensureSpace = (neededPx: number) => {
    if (y + neededPx > bottomLimit) {
      const next = createPageCanvas();
      canvas = next.canvas;
      ctx = next.ctx;
      pages.push(canvas);
      y = margin;
    }
  };

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 ${20 * scale}px "Noto Sans Devanagari", "Kohinoor Devanagari", "Mangal", system-ui, sans-serif`;
  const titleLines = wrapCanvasLines(ctx, file.title, contentW);
  for (const line of titleLines) {
    ensureSpace(28 * scale);
    ctx.fillText(line, margin, y + 18 * scale);
    y += 26 * scale;
  }

  if (file.subtitle?.trim()) {
    ctx.fillStyle = '#475569';
    ctx.font = `400 ${11 * scale}px "Noto Sans Devanagari", "Kohinoor Devanagari", system-ui, sans-serif`;
    const subLines = wrapCanvasLines(ctx, file.subtitle.trim(), contentW);
    for (const line of subLines) {
      ensureSpace(18 * scale);
      ctx.fillText(line, margin, y + 11 * scale);
      y += 16 * scale;
    }
  }

  y += 8 * scale;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1 * scale;
  ctx.beginPath();
  ctx.moveTo(margin, y);
  ctx.lineTo(pxW - margin, y);
  ctx.stroke();
  y += 20 * scale;

  const sections =
    file.sections && file.sections.length > 0
      ? file.sections
      : file.columns && file.rows
        ? [
            {
              heading: file.sheetName || 'Data',
              body: [
                file.columns.join(' | '),
                ...file.rows.map((r) => r.join(' | ')),
              ].join('\n'),
            },
          ]
        : [];

  for (const section of sections) {
    if (section.heading.trim()) {
      ensureSpace(26 * scale);
      ctx.fillStyle = '#0369a1';
      ctx.font = `700 ${13 * scale}px "Noto Sans Devanagari", "Kohinoor Devanagari", system-ui, sans-serif`;
      const headLines = wrapCanvasLines(ctx, section.heading.trim(), contentW);
      for (const hLine of headLines) {
        ensureSpace(20 * scale);
        ctx.fillText(hLine, margin, y + 13 * scale);
        y += 19 * scale;
      }
      y += 4 * scale;
    }

    if (section.body.trim()) {
      ctx.fillStyle = '#1e293b';
      ctx.font = `400 ${11 * scale}px "Noto Sans Devanagari", "Kohinoor Devanagari", system-ui, sans-serif`;
      const bodyLines = wrapCanvasLines(ctx, section.body.trim(), contentW);
      for (const bLine of bodyLines) {
        ensureSpace(17 * scale);
        if (bLine) {
          ctx.fillText(bLine, margin, y + 11 * scale);
        }
        y += 16 * scale;
      }
    }
    y += 12 * scale;
  }

  pages.forEach((pageCanvas, idx) => {
    if (idx > 0) doc.addPage();
    const imgData = pageCanvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 0, 0, pageWidthPt, pageHeightPt);
  });

  return doc.output('blob');
}

function buildPdfBlob(file: SavedFileItem): Blob {
  const allText = [
    file.title,
    file.subtitle || '',
    ...(file.sections || []).flatMap((s) => [s.heading, s.body]),
    ...(file.columns || []),
    ...(file.rows || []).flat(),
  ].join(' ');

  if (hasNonLatinUnicode(allText) && typeof document !== 'undefined') {
    return buildUnicodeCanvasPdf(file);
  }

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxLineWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (heightPt: number) => {
    if (y + heightPt > pageHeight - margin - 18) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(file.title, maxLineWidth) as string[];
  titleLines.forEach((line) => {
    ensureSpace(24);
    doc.text(line, margin, y + 16);
    y += 24;
  });

  if (file.subtitle?.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    const subLines = doc.splitTextToSize(file.subtitle.trim(), maxLineWidth) as string[];
    subLines.forEach((line) => {
      ensureSpace(16);
      doc.text(line, margin, y + 10);
      y += 16;
    });
  }

  y += 8;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  const sections =
    file.sections && file.sections.length > 0
      ? file.sections
      : file.columns && file.rows
        ? [
            {
              heading: file.sheetName || 'Spreadsheet Summary',
              body: [
                file.columns.join('  |  '),
                ...file.rows.map((r) => r.join('  |  ')),
              ].join('\n'),
            },
          ]
        : [];

  for (const section of sections) {
    if (section.heading.trim()) {
      ensureSpace(22);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(3, 105, 161);
      const headingLines = doc.splitTextToSize(
        section.heading.trim(),
        maxLineWidth
      ) as string[];
      headingLines.forEach((line) => {
        ensureSpace(18);
        doc.text(line, margin, y + 12);
        y += 18;
      });
      y += 3;
    }

    if (section.body.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(30, 41, 59);
      const paragraphs = section.body.split(/\r?\n/);
      for (const para of paragraphs) {
        if (!para.trim()) {
          y += 8;
          continue;
        }
        const wrapped = doc.splitTextToSize(para, maxLineWidth) as string[];
        wrapped.forEach((line) => {
          ensureSpace(15);
          doc.text(line, margin, y + 10);
          y += 15;
        });
      }
    }
    y += 10;
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generated by Jarvis AI  ·  Page ${i} of ${pageCount}`,
      margin,
      pageHeight - 24
    );
  }

  return doc.output('blob');
}

async function buildDocxBlob(file: SavedFileItem): Promise<Blob> {
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      text: file.title,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 120 },
    }),
  ];

  if (file.subtitle?.trim()) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: file.subtitle.trim(),
            color: '475569',
            size: 22,
          }),
        ],
        spacing: { after: 220 },
      })
    );
  }

  if (file.sections && file.sections.length > 0) {
    for (const section of file.sections) {
      if (section.heading.trim()) {
        children.push(
          new Paragraph({
            text: section.heading.trim(),
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );
      }
      const lines = section.body.split(/\r?\n/);
      for (const line of lines) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line,
                size: 22,
              }),
            ],
            spacing: { after: 100 },
          })
        );
      }
    }
  } else if (file.columns && file.columns.length > 0) {
    const headerRow = new TableRow({
      children: file.columns.map(
        (col) =>
          new TableCell({
            children: [
              new Paragraph({
                children: [new TextRun({ text: col, bold: true, size: 20 })],
              }),
            ],
          })
      ),
    });

    const dataRows = (file.rows || []).map(
      (r) =>
        new TableRow({
          children: file.columns!.map(
            (_, idx) =>
              new TableCell({
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: r[idx] || '', size: 20 })],
                  }),
                ],
              })
          ),
        })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...dataRows],
      })
    );
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 300 },
      children: [
        new TextRun({
          text: `Generated by Jarvis AI · ${new Date().toLocaleDateString()}`,
          color: '64748B',
          size: 18,
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [{ children }],
  });

  return Packer.toBlob(doc);
}

function buildXlsxBlob(file: SavedFileItem): Blob {
  const wb = XLSX.utils.book_new();
  let aoa: string[][];

  if (file.columns && file.columns.length > 0) {
    const colCount = file.columns.length;
    const normalizedRows = (file.rows || []).map((r) =>
      Array.from({ length: colCount }, (_, idx) => String(r[idx] ?? ''))
    );
    aoa = [file.columns, ...normalizedRows];
  } else {
    aoa = [
      ['Section', 'Content'],
      ...(file.sections || []).map((s) => [s.heading, s.body]),
    ];
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const colWidths = (aoa[0] || []).map((_, colIdx) => {
    const maxLen = aoa.reduce(
      (acc, row) => Math.max(acc, String(row[colIdx] || '').length),
      10
    );
    return { wch: Math.min(48, maxLen + 4) };
  });
  ws['!cols'] = colWidths;

  const safeSheetName =
    (file.sheetName || 'Sheet1')
      .replace(/[\\/?*[\]:]/g, '')
      .trim()
      .slice(0, 28) || 'Sheet1';

  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
  const arrayOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Blob([arrayOut], { type: FORMAT_MIME_MAP.xlsx });
}

export async function buildFileBlob(file: SavedFileItem): Promise<{
  blob: Blob;
  fileName: string;
  mimeType: string;
}> {
  const fileName = sanitizeFileName(file.title, file.format);
  const mimeType = FORMAT_MIME_MAP[file.format];

  if (file.format === 'pdf') {
    return { blob: buildPdfBlob(file), fileName, mimeType };
  }
  if (file.format === 'docx') {
    return { blob: await buildDocxBlob(file), fileName, mimeType };
  }
  return { blob: buildXlsxBlob(file), fileName, mimeType };
}

export async function downloadSavedFile(file: SavedFileItem): Promise<{
  fileName: string;
  sizeBytes: number;
}> {
  const { blob, fileName } = await buildFileBlob(file);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { fileName, sizeBytes: blob.size };
}

export async function exportSavedFileToBase64(file: SavedFileItem): Promise<{
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64: string;
}> {
  const { blob, fileName, mimeType } = await buildFileBlob(file);
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return {
    fileName,
    mimeType,
    sizeBytes: blob.size,
    base64: btoa(binary),
  };
}
