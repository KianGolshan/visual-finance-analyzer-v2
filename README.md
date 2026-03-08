# Doc Extractor

Upload any PDF or image. Draw a box around any section. Instantly extract text or structured data to a side panel. Export to Word or Excel.

## Quick Start

1. Clone repo
2. `npm install`
3. Copy `node_modules/pdfjs-dist/build/pdf.worker.min.mjs` to `public/`
4. Add `ANTHROPIC_API_KEY` to `.env.local`
5. `npm run dev`

## How It Works

1. Upload a PDF or image
2. Draw a selection rectangle on the document
3. Click "Extract" (or double-click the box, or press Enter)
4. Claude vision identifies whether the region contains text or a table
5. Result appears in the right panel as formatted text or a rendered table
6. Export individually or in bulk

## Environment Variables

| Variable | Description | Required |
|---|---|---|
| ANTHROPIC_API_KEY | Your Anthropic API key | Yes |

## Export Options

- Text extractions: PDF or Word (.docx)
- Table extractions: Excel (.xlsx)
- "All Text to Word": single Word doc with all text sections
- "All Tables to Excel": single Excel workbook, one sheet per table

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack) + TypeScript
- **PDF Rendering**: pdfjs-dist (client-side)
- **AI Extraction**: Anthropic Claude API (claude-sonnet-4-20250514) with vision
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
    api/
      extract/
        route.ts        # Claude vision extraction API endpoint
  components/
    UploadZone.tsx      # Drag-drop file upload
    DocumentViewer.tsx  # PDF/image renderer + canvas overlay for drawing
    ExtractionPanel.tsx # Right panel: list of extracted items
    ExtractionCard.tsx  # Individual extraction (text or table)
    ExportBar.tsx       # "Export All" buttons
  services/
    claude.ts           # Calls /api/extract, returns typed Extraction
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
