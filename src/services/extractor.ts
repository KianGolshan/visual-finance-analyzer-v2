import { TextExtraction, TableExtraction, BoundingBox } from '@/types';

interface PDFTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

interface PDFPage {
  getTextContent: () => Promise<{ items: PDFTextItem[] }>;
}

interface PDFViewport {
  convertToViewportPoint: (x: number, y: number) => [number, number];
  scale: number;
}

// Extract from a PDF page using the pdfjs text layer — lossless, no OCR needed
export async function extractFromPDF(
  page: PDFPage,
  viewport: PDFViewport,
  bbox: BoundingBox,
): Promise<TextExtraction | TableExtraction> {
  const dpr = window.devicePixelRatio || 1;
  const textContent = await page.getTextContent();
  const items = textContent.items;

  // Map each text item to CSS pixel coordinates and filter to bbox
  const inRegion: (PDFTextItem & { cssX: number; cssY: number })[] = [];

  for (const item of items) {
    if (!item.str.trim()) continue;
    const tx = item.transform[4];
    const ty = item.transform[5];
    const [vpX, vpY] = viewport.convertToViewportPoint(tx, ty);
    const cssX = vpX / dpr;
    const cssY = vpY / dpr;

    // Allow a small margin so text items touching the edge are included
    if (
      cssX >= bbox.x - 5 &&
      cssX <= bbox.x + bbox.width + 5 &&
      cssY >= bbox.y - 5 &&
      cssY <= bbox.y + bbox.height + 5
    ) {
      inRegion.push({ ...item, cssX, cssY });
    }
  }

  if (inRegion.length === 0) {
    return {
      id: crypto.randomUUID(),
      type: 'text',
      boundingBox: bbox,
      content: '[No text found in selected region]',
      createdAt: new Date(),
    };
  }

  // Sort top-to-bottom, then left-to-right within each row
  inRegion.sort((a, b) => {
    if (Math.abs(a.cssY - b.cssY) > 4) return a.cssY - b.cssY;
    return a.cssX - b.cssX;
  });

  // Group into rows by Y proximity (items within 4px Y of each other = same row)
  const rows: (PDFTextItem & { cssX: number; cssY: number })[][] = [];
  let currentRow: (PDFTextItem & { cssX: number; cssY: number })[] = [];
  let lastY = inRegion[0].cssY;

  for (const item of inRegion) {
    if (Math.abs(item.cssY - lastY) > 4) {
      if (currentRow.length > 0) rows.push(currentRow);
      currentRow = [item];
      lastY = item.cssY;
    } else {
      currentRow.push(item);
    }
  }
  if (currentRow.length > 0) rows.push(currentRow);

  // Table heuristic: majority of rows have 2+ items in distinct columns
  const isTable =
    rows.length >= 2 &&
    rows.filter(r => r.length >= 2).length >= Math.max(2, rows.length * 0.5);

  if (isTable) {
    const headerRow = rows[0];
    const headers = headerRow.map(item => item.str.trim());
    const dataRows = rows.slice(1).map(row => {
      const cells = row.map(item => item.str.trim());
      while (cells.length < headers.length) cells.push('');
      return cells;
    });

    return {
      id: crypto.randomUUID(),
      type: 'table',
      boundingBox: bbox,
      headers: headers.length > 0 ? headers : headerRow.map((_, i) => `Col ${i + 1}`),
      rows: dataRows,
      createdAt: new Date(),
    };
  }

  // Text: join items into lines
  const text = rows.map(row => row.map(item => item.str).join(' ')).join('\n');

  return {
    id: crypto.randomUUID(),
    type: 'text',
    boundingBox: bbox,
    content: text,
    createdAt: new Date(),
  };
}

// Extract from a cropped image using Tesseract.js OCR — free, runs in the browser
export async function extractFromImage(
  imageBase64: string,
  bbox: BoundingBox,
): Promise<TextExtraction | TableExtraction> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');

  try {
    const { data } = await worker.recognize(`data:image/png;base64,${imageBase64}`);
    const rawText = data.text.trim();
    const lines = rawText.split('\n').filter(l => l.trim().length > 0);

    if (isLikelyTable(lines)) {
      const { headers, rows } = parseTextTable(lines);
      return {
        id: crypto.randomUUID(),
        type: 'table',
        boundingBox: bbox,
        headers,
        rows,
        createdAt: new Date(),
      };
    }

    return {
      id: crypto.randomUUID(),
      type: 'text',
      boundingBox: bbox,
      content: rawText || '[No text detected]',
      createdAt: new Date(),
    };
  } finally {
    await worker.terminate();
  }
}

function isLikelyTable(lines: string[]): boolean {
  if (lines.length < 2) return false;
  // Lines with 2+ whitespace-separated columns (2+ consecutive spaces = column separator in financial docs)
  const columnLines = lines.filter(line => /\s{2,}/.test(line.trim()));
  return columnLines.length >= Math.max(2, lines.length * 0.5);
}

function parseTextTable(lines: string[]): { headers: string[]; rows: string[][] } {
  const splitLine = (line: string) =>
    line.trim().split(/\s{2,}/).map(s => s.trim()).filter(Boolean);

  const parsed = lines.map(splitLine);
  const multiCol = parsed.filter(r => r.length > 1);

  if (multiCol.length === 0) {
    return { headers: parsed[0] || [], rows: parsed.slice(1) };
  }

  return { headers: multiCol[0], rows: multiCol.slice(1) };
}
