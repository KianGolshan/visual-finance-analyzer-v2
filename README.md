# Doc Extractor

Upload any PDF or image. Draw a box around any section. Instantly extract text or structured data to a side panel. Export to Word or Excel.

No API key required. Runs entirely in the browser at zero cost.

## Quick Start

1. Clone repo
2. `npm install`
3. Copy `node_modules/pdfjs-dist/build/pdf.worker.min.mjs` to `public/`
4. `npm run dev`

## How It Works

1. Upload a PDF or image (PNG, JPG, WEBP)
2. Draw a selection rectangle on the document
3. Click "Extract", double-click the box, or press Enter
4. Text and table content is extracted locally — no external API calls
5. Result appears in the right panel as formatted text or a rendered table
6. Export individually or in bulk

## Extraction Engine

- **PDFs**: uses the pdfjs text layer for lossless, accurate text extraction
- **Images**: uses Tesseract.js OCR, which runs entirely in the browser
- **Table detection**: heuristic — lines with 2+ whitespace-separated columns are classified as tables
- **No API key, no server calls, no cost**

## Export Options

- Text extractions → PDF or Word (.docx)
- Table extractions → Excel (.xlsx)
- "All Text to Word" → single Word doc with all text sections
- "All Tables to Excel" → single Excel workbook, one sheet per table

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack) + TypeScript
- **PDF Rendering**: pdfjs-dist (client-side, text layer extraction)
- **OCR**: Tesseract.js (client-side, for images)
- **Styling**: Tailwind CSS v4
- **Exports**: docx, xlsx, jsPDF
- **Testing**: Vitest + React Testing Library

## Project Structure

```
src/
  app/
    layout.tsx          # Root layout with DM Sans + DM Mono fonts
    page.tsx            # Main app — upload OR viewer state
    globals.css         # Tailwind v4 + custom dark theme
  components/
    UploadZone.tsx      # Drag-drop file upload
    DocumentViewer.tsx  # PDF/image renderer + canvas overlay for drawing
    ExtractionPanel.tsx # Right panel: list of extracted items
    ExtractionCard.tsx  # Individual extraction (text or table)
    ExportBar.tsx       # "Export All" buttons
  services/
    extractor.ts        # pdfjs text layer (PDF) + Tesseract.js (images)
    exporters.ts        # PDF, DOCX, XLSX export logic
  types/
    index.ts            # Shared TypeScript types
  test/
    setup.ts            # Vitest + jest-dom setup
```

## Running Tests

```bash
npm run test:run   # Run all tests once
npm test           # Watch mode
```
