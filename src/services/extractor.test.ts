import { describe, it, expect, vi, beforeEach } from 'vitest';
import { extractFromPDF, extractFromImage } from './extractor';
import { BoundingBox } from '@/types';

const mockBBox: BoundingBox = { x: 0, y: 0, width: 200, height: 100, pageIndex: 0 };

vi.stubGlobal('crypto', {
  ...globalThis.crypto,
  randomUUID: () => 'test-uuid-123',
});

// Mock Tesseract.js
vi.mock('tesseract.js', () => ({
  createWorker: vi.fn().mockResolvedValue({
    recognize: vi.fn().mockResolvedValue({
      data: { text: 'Sample extracted text\nSecond line' },
    }),
    terminate: vi.fn().mockResolvedValue(undefined),
  }),
}));

describe('extractFromImage', () => {
  it('returns TextExtraction for plain text OCR result', async () => {
    const result = await extractFromImage('base64data', mockBBox);
    expect(result.type).toBe('text');
    if (result.type === 'text') {
      expect(result.content).toContain('Sample extracted text');
    }
  });

  it('returns TableExtraction when OCR result looks tabular', async () => {
    const { createWorker } = await import('tesseract.js');
    (createWorker as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      recognize: vi.fn().mockResolvedValue({
        data: { text: 'Q1    Q2    Q3\n100   200   300\n400   500   600' },
      }),
      terminate: vi.fn().mockResolvedValue(undefined),
    });

    const result = await extractFromImage('base64data', mockBBox);
    expect(result.type).toBe('table');
    if (result.type === 'table') {
      expect(result.headers).toEqual(['Q1', 'Q2', 'Q3']);
      expect(result.rows[0]).toEqual(['100', '200', '300']);
    }
  });
});

describe('extractFromPDF', () => {
  const makeViewport = (items: { cssX: number; cssY: number }[]) => ({
    convertToViewportPoint: vi.fn((tx: number, ty: number) => {
      const item = items.find(i => i.cssX === tx && i.cssY === ty);
      return item ? [item.cssX * 2, item.cssY * 2] : [tx * 2, ty * 2];
    }),
    scale: 2,
  });

  it('returns TextExtraction for single-column text items', async () => {
    const items = [
      { str: 'Revenue', transform: [1, 0, 0, 1, 10, 10], width: 50, height: 12 },
      { str: 'totaled $383B', transform: [1, 0, 0, 1, 10, 25], width: 80, height: 12 },
    ];

    const mockPage = {
      getTextContent: vi.fn().mockResolvedValue({ items }),
    };

    // viewport.convertToViewportPoint returns device pixels (scale=2),
    // divide by dpr=1 in test env → cssX/cssY = tx*2/1
    const mockViewport = {
      convertToViewportPoint: (tx: number, ty: number): [number, number] => [tx * 2, ty * 2],
      scale: 2,
    };

    const result = await extractFromPDF(mockPage, mockViewport, {
      x: 0, y: 0, width: 300, height: 200, pageIndex: 0,
    });

    expect(result.type).toBe('text');
    if (result.type === 'text') {
      expect(result.content).toContain('Revenue');
    }
  });

  it('returns TableExtraction for multi-column items', async () => {
    // Two rows, each with two items at distinct X positions = table
    const items = [
      { str: 'Q1', transform: [1, 0, 0, 1, 10, 10], width: 20, height: 12 },
      { str: 'Q2', transform: [1, 0, 0, 1, 60, 10], width: 20, height: 12 },
      { str: '100', transform: [1, 0, 0, 1, 10, 30], width: 20, height: 12 },
      { str: '200', transform: [1, 0, 0, 1, 60, 30], width: 20, height: 12 },
    ];

    const mockPage = {
      getTextContent: vi.fn().mockResolvedValue({ items }),
    };

    const mockViewport = {
      convertToViewportPoint: (tx: number, ty: number): [number, number] => [tx, ty],
      scale: 1,
    };

    const result = await extractFromPDF(mockPage, mockViewport, {
      x: 0, y: 0, width: 300, height: 200, pageIndex: 0,
    });

    expect(result.type).toBe('table');
    if (result.type === 'table') {
      expect(result.headers).toEqual(['Q1', 'Q2']);
      expect(result.rows[0]).toEqual(['100', '200']);
    }
  });

  it('returns placeholder text when no items fall within bbox', async () => {
    const mockPage = {
      getTextContent: vi.fn().mockResolvedValue({ items: [] }),
    };
    const mockViewport = {
      convertToViewportPoint: (): [number, number] => [0, 0],
      scale: 1,
    };

    const result = await extractFromPDF(mockPage, mockViewport, mockBBox);
    expect(result.type).toBe('text');
    if (result.type === 'text') {
      expect(result.content).toContain('No text found');
    }
  });
});
