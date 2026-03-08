# Doc Extractor — Architecture Notes

## Project Overview
Single-page web app for extracting text and structured data from financial documents (PDF or image) using Claude vision API.

## Key Architecture Decisions

### Next.js 16 + Turbopack
- Using Next.js 16.1.6 which defaults to Turbopack (not webpack) for builds
- Canvas alias is set via `turbopack.resolveAlias` in `next.config.ts`, not `webpack.resolve.alias`
- The canvas mock (`src/lib/canvas-mock.ts`) prevents SSR issues with canvas-dependent packages

### Tailwind v4
- Uses `@import "tailwindcss"` in globals.css (NOT `@tailwind base/components/utilities`)
- PostCSS plugin is `@tailwindcss/postcss` (not `tailwindcss`)
- No `tailwind.config.ts` needed for basic config
- All colors are specified as arbitrary values directly in className strings (e.g., `bg-[#0f0f0f]`)

### PDF Rendering
- `pdfjs-dist` renders PDFs to `<canvas>` elements client-side
- Worker file must be copied: `cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/`
- Worker path set at runtime: `pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'`
- PDF page loaded on mount AND on `currentPage` change
- Scale: `1.5 * devicePixelRatio` for sharp rendering on HiDPI displays

### Canvas Overlay Drawing
- Two stacked `<canvas>` elements: `pdfCanvasRef` (document) + `overlayCanvasRef` (drawing layer)
- The overlay is `position: absolute` with `cursor-crosshair`
- `drawingBoxRef` is a `useRef` (NOT state) to avoid re-render lag during mouse drag
- `drawOverlay()` is called from `useEffect` deps on `drawingBox` state (used only to trigger redraws)
- Extraction triggered by: double-click, Enter key, or clicking the in-canvas Extract button

### Extraction Flow
1. User draws box → `drawingBoxRef.current` set
2. Trigger fires → `performExtraction()` called
3. Crops `pdfCanvasRef` region to offscreen canvas → base64 PNG
4. POST to `/api/extract` with `imageBase64`
5. Claude returns `{type, content}` or `{type, headers, rows}`
6. Returns typed `TextExtraction | TableExtraction` with UUID + timestamp
7. Flash green on overlay → clear box → call `onExtractionAdded`

### State Management
- All state in `page.tsx` — no external store
- `DocumentState` holds file, pageCount, currentPage, extractions[]
- Extractions shown newest-first in `ExtractionPanel` (`.reverse()`)

### Export Architecture
- All exports use dynamic `import()` to avoid SSR bundle issues
- jsPDF for text→PDF, docx for text→DOCX, xlsx for table→XLSX
- Bulk exports: all texts → single Word doc, all tables → single workbook (one sheet per table)

## Environment
- Node 24, Next.js 16.1.6
- ANTHROPIC_API_KEY in `.env.local`
- Model: claude-sonnet-4-20250514

## Build Commands
```bash
npm run dev        # Development server
npm run build      # Production build (uses Turbopack)
npm run test:run   # Run tests once
npm test           # Watch mode tests
```
