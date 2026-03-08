import { TextExtraction, TableExtraction } from '@/types';

export async function exportTextToPDF(extraction: TextExtraction): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  doc.setFontSize(12);
  const lines = doc.splitTextToSize(extraction.content, 180);
  doc.text(lines, 15, 20);
  doc.save(`extraction-text-${extraction.id}.pdf`);
}

export async function exportTextToDocx(extraction: TextExtraction): Promise<void> {
  const { Document, Packer, Paragraph, TextRun } = await import('docx');
  const doc = new Document({
    sections: [{
      children: extraction.content.split('\n').map(line =>
        new Paragraph({ children: [new TextRun(line)] })
      ),
    }],
  });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `extraction-text-${extraction.id}.docx`);
}

export async function exportTableToExcel(extraction: TableExtraction): Promise<void> {
  const XLSX = await import('xlsx');
  const worksheetData = [extraction.headers, ...extraction.rows];
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  // Auto-width columns
  const colWidths = extraction.headers.map((h, i) => ({
    wch: Math.max(h.length, ...extraction.rows.map(r => (r[i] || '').length)) + 2
  }));
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Table');
  XLSX.writeFile(workbook, `extraction-table-${extraction.id}.xlsx`);
}

export async function exportAllTextToDocx(extractions: TextExtraction[]): Promise<void> {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sections: any[] = [];

  extractions.forEach((ext, i) => {
    sections.push(
      new Paragraph({
        text: `Extraction #${i + 1} (Page ${ext.boundingBox.pageIndex + 1})`,
        heading: HeadingLevel.HEADING_2,
      })
    );
    ext.content.split('\n').forEach(line => {
      sections.push(new Paragraph({ children: [new TextRun(line)] }));
    });
    sections.push(new Paragraph({ children: [new TextRun('')] }));
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc = new Document({ sections: [{ children: sections as any[] }] });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, 'all-text-extractions.docx');
}

export async function exportAllTablesToExcel(extractions: TableExtraction[]): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();

  extractions.forEach((ext, i) => {
    const worksheetData = [ext.headers, ...ext.rows];
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    const colWidths = ext.headers.map((h, j) => ({
      wch: Math.max(h.length, ...ext.rows.map(r => (r[j] || '').length)) + 2
    }));
    worksheet['!cols'] = colWidths;
    XLSX.utils.book_append_sheet(workbook, worksheet, `Table ${i + 1}`);
  });

  XLSX.writeFile(workbook, 'all-tables.xlsx');
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
