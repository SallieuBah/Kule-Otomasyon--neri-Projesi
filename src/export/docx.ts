import {
  AlignmentType, BorderStyle, Document, Packer, Paragraph, ShadingType, Table, TableCell, TableLayoutType,
  TableRow, TextRun, VerticalAlign, WidthType,
} from 'docx';
import { buildReportHtml } from './report';
import type { Project } from '../types';

/** Etüt raporu biçimi (örnek tabloya göre) */
const FONT = 'Times New Roman';
const HEAD = '4472C4';
const SIZE_TEXT = 24;   // 12 pt (yarım punto)
const SIZE_TABLE = 22;  // 11 pt
const PAGE_W = 9638;    // A4, 2 cm kenar boşluğu → 17 cm (twip)

const border = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const borders = { top: border, bottom: border, left: border, right: border };

function runs(node: Node, bold = false, sub = false, size = SIZE_TEXT, color?: string): TextRun[] {
  const out: TextRun[] = [];
  node.childNodes.forEach(n => {
    if (n.nodeType === Node.TEXT_NODE) {
      const t = (n.textContent ?? '').replace(/\s+/g, ' ');
      if (t) out.push(new TextRun({ text: t, bold, font: FONT, size, color, subScript: sub }));
    } else if (n instanceof HTMLElement) {
      const tag = n.tagName;
      out.push(...runs(n, bold || tag === 'B' || tag === 'STRONG' || tag === 'TH' || n.style.fontWeight === 'bold', sub || tag === 'SUB', size, color));
    }
  });
  return out;
}

function colWidths(rows: string[][], headRow: string[]): number[] {
  const n = headRow.length;
  const w = Array.from({ length: n }, (_, j) => {
    const body = Math.max(...rows.map(r => (r[j] ?? '').length), 1);
    const head = Math.max(...headRow[j].split(/\s+/).map(s => s.length));   // başlık kelime bazında kırılabilir
    return Math.max(body, head, 3) + 2;
  });
  const sum = w.reduce((a, b) => a + b, 0);
  const total = Math.min(PAGE_W, sum * 140);   // ~140 twip/karakter (11 pt)
  return w.map(x => Math.round((x / sum) * total));
}

function table(el: HTMLTableElement): Table {
  const headCells = [...el.querySelectorAll('thead th')] as HTMLElement[];
  const bodyRows = [...el.querySelectorAll('tbody tr')] as HTMLTableRowElement[];
  const widths = colWidths(bodyRows.map(r => [...r.cells].map(c => c.textContent ?? '')), headCells.map(h => h.textContent ?? ''));
  const cell = (c: HTMLElement, j: number, head: boolean) => new TableCell({
    width: { size: widths[j], type: WidthType.DXA },
    borders, verticalAlign: VerticalAlign.CENTER,
    shading: head ? { type: ShadingType.CLEAR, fill: HEAD, color: 'auto' } : undefined,
    margins: { left: 80, right: 80, top: head ? 40 : 10, bottom: head ? 40 : 10 },
    children: [new Paragraph({
      alignment: c.style.textAlign === 'left' ? AlignmentType.LEFT : AlignmentType.CENTER,
      spacing: { before: 0, after: 0, line: 240 },
      children: runs(c, head || c.style.fontWeight === 'bold', false, SIZE_TABLE, head ? 'FFFFFF' : '000000'),
    })],
  });
  return new Table({
    alignment: AlignmentType.CENTER,
    layout: TableLayoutType.FIXED,
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headCells.map((h, j) => cell(h, j, true)) }),
      ...bodyRows.map(r => new TableRow({ cantSplit: true, children: [...r.cells].map((c, j) => cell(c as HTMLElement, j, false)) })),
    ],
  });
}

export async function buildDocx(p: Project): Promise<Blob> {
  const root = new DOMParser().parseFromString(buildReportHtml(p), 'text/html').body.firstElementChild!;
  const children: (Paragraph | Table)[] = [];
  root.childNodes.forEach(n => {
    if (!(n instanceof HTMLElement)) return;
    if (n.tagName === 'TABLE') { children.push(table(n as HTMLTableElement), new Paragraph({ spacing: { after: 120 }, children: [] })); return; }
    const heading = n.tagName === 'H3';
    const center = n.style.textAlign === 'center';
    children.push(new Paragraph({
      alignment: center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
      keepNext: center,   // tablo başlığı tablosuyla aynı sayfada
      spacing: { before: heading ? 120 : center ? 120 : 0, after: center ? 60 : 120, line: 360 },
      children: runs(n, heading),
    }));
  });
  const doc = new Document({
    creator: 'VAT Enerji – Kule VFD Hesaplayıcı',
    title: `${p.site.name} – Soğutma kulesi fan VFD uygulaması`,
    styles: { default: { document: { run: { font: FONT, size: SIZE_TEXT } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1134, right: 1134 } } },
      children,
    }],
  });
  return Packer.toBlob(doc);
}

export async function downloadDocx(p: Project) {
  const blob = await buildDocx(p);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${p.site.name || 'etut'}_kule_VFD_rapor.docx`; a.click();
}
