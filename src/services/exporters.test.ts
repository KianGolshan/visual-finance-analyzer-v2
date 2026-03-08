import { describe, it, expect, vi } from 'vitest';
import { TableExtraction, TextExtraction } from '@/types';

// Mock xlsx
vi.mock('xlsx', () => ({
  utils: {
    aoa_to_sheet: vi.fn(() => ({ '!ref': 'A1:B2' })),
    book_new: vi.fn(() => ({})),
    book_append_sheet: vi.fn(),
  },
  writeFile: vi.fn(),
}));

// Mock docx with proper constructor mocks
vi.mock('docx', () => ({
  Document: vi.fn().mockImplementation(function () { return {}; }),
  Packer: { toBlob: vi.fn().mockResolvedValue(new Blob()) },
  Paragraph: vi.fn().mockImplementation(function (opts: unknown) { return opts; }),
  TextRun: vi.fn().mockImplementation(function (text: unknown) { return text; }),
  HeadingLevel: { HEADING_2: 'HEADING_2' },
}));

const mockTextExtraction: TextExtraction = {
  id: 'test-1',
  type: 'text',
  boundingBox: { x: 0, y: 0, width: 100, height: 50, pageIndex: 0 },
  content: 'Test content\nSecond line',
  createdAt: new Date(),
};

const mockTableExtraction: TableExtraction = {
  id: 'test-2',
  type: 'table',
  boundingBox: { x: 0, y: 0, width: 100, height: 50, pageIndex: 0 },
  headers: ['Name', 'Value'],
  rows: [['Revenue', '100M'], ['Profit', '20M']],
  createdAt: new Date(),
};

describe('exporters', () => {
  it('exportTableToExcel calls writeFile with correct filename', async () => {
    const XLSX = await import('xlsx');
    const { exportTableToExcel } = await import('./exporters');

    await exportTableToExcel(mockTableExtraction);

    expect(XLSX.utils.book_append_sheet).toHaveBeenCalled();
    expect(XLSX.writeFile).toHaveBeenCalledWith(
      expect.anything(),
      `extraction-table-${mockTableExtraction.id}.xlsx`
    );
  });

  it('exportAllTablesToExcel creates one sheet per table', async () => {
    const XLSX = await import('xlsx');
    const { exportAllTablesToExcel } = await import('./exporters');

    vi.clearAllMocks();

    const tables = [mockTableExtraction, { ...mockTableExtraction, id: 'test-3' }];
    await exportAllTablesToExcel(tables);

    expect(XLSX.utils.book_append_sheet).toHaveBeenCalledTimes(2);
  });

  it('exportAllTextToDocx creates document with sections', async () => {
    const { Document } = await import('docx');
    const { exportAllTextToDocx } = await import('./exporters');

    // Mock URL and anchor for download
    global.URL.createObjectURL = vi.fn(() => 'blob:mock');
    global.URL.revokeObjectURL = vi.fn();
    document.createElement = vi.fn().mockReturnValue({
      href: '',
      download: '',
      click: vi.fn(),
    });

    await exportAllTextToDocx([mockTextExtraction, mockTextExtraction]);

    expect(Document).toHaveBeenCalled();
  });
});
