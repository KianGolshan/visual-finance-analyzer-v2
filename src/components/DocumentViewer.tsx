'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { BoundingBox, Extraction, DocumentState } from '@/types';
import { extractFromPDF, extractFromImage } from '@/services/extractor';

interface DocumentViewerProps {
  docState: DocumentState;
  onPageChange: (page: number) => void;
  onExtractionAdded: (extraction: Extraction) => void;
  onExtractionDeleted: (id: string) => void;
}

interface DrawingBox {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export default function DocumentViewer({
  docState,
  onPageChange,
  onExtractionAdded,
  onExtractionDeleted,
}: DocumentViewerProps) {
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingBox, setDrawingBox] = useState<DrawingBox | null>(null);
  const [activeBox, setActiveBox] = useState<DrawingBox | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const pdfDocRef = useRef<unknown>(null);
  const pdfPageRef = useRef<unknown>(null);
  const viewportRef = useRef<unknown>(null);
  const drawingBoxRef = useRef<DrawingBox | null>(null);

  const isImage = docState.file.type.startsWith('image/');

  // Load and render PDF
  const renderPage = useCallback(async (pageNum: number) => {
    if (isImage || !pdfDocRef.current || !pdfCanvasRef.current) return;

    const pdfDoc = pdfDocRef.current as { getPage: (n: number) => Promise<unknown> };
    const page = await pdfDoc.getPage(pageNum) as {
      getViewport: (opts: { scale: number }) => { width: number; height: number };
      render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> };
      getTextContent: () => Promise<unknown>;
    };
    const dpr = window.devicePixelRatio || 1;
    const viewport = page.getViewport({ scale: 1.5 * dpr });
    pdfPageRef.current = page;
    viewportRef.current = viewport;

    const canvas = pdfCanvasRef.current;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    canvas.style.width = `${viewport.width / dpr}px`;
    canvas.style.height = `${viewport.height / dpr}px`;

    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport }).promise;

    setCanvasSize({ width: viewport.width / dpr, height: viewport.height / dpr });

    // Resize overlay canvas
    if (overlayCanvasRef.current) {
      overlayCanvasRef.current.width = viewport.width / dpr;
      overlayCanvasRef.current.height = viewport.height / dpr;
      overlayCanvasRef.current.style.width = `${viewport.width / dpr}px`;
      overlayCanvasRef.current.style.height = `${viewport.height / dpr}px`;
    }
  }, [isImage]);

  // Initialize PDF
  useEffect(() => {
    if (isImage) return;

    let cancelled = false;

    const loadPDF = async () => {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

      const arrayBuffer = await docState.file.arrayBuffer();
      const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      if (!cancelled) {
        pdfDocRef.current = pdfDoc;
        await renderPage(docState.currentPage);
      }
    };

    loadPDF().catch(console.error);

    return () => { cancelled = true; };
  }, [docState.file, isImage]);

  // Re-render on page change
  useEffect(() => {
    if (!isImage) {
      renderPage(docState.currentPage);
    }
  }, [docState.currentPage, renderPage, isImage]);

  // Load image
  useEffect(() => {
    if (!isImage || !pdfCanvasRef.current) return;

    const img = new Image();
    const url = URL.createObjectURL(docState.file);
    img.onload = () => {
      const canvas = pdfCanvasRef.current!;
      const dpr = window.devicePixelRatio || 1;
      const maxWidth = containerRef.current?.clientWidth || 800;
      const scale = Math.min(1, maxWidth / img.width);

      canvas.width = img.width * scale * dpr;
      canvas.height = img.height * scale * dpr;
      canvas.style.width = `${img.width * scale}px`;
      canvas.style.height = `${img.height * scale}px`;

      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const cssWidth = img.width * scale;
      const cssHeight = img.height * scale;
      setCanvasSize({ width: cssWidth, height: cssHeight });

      if (overlayCanvasRef.current) {
        overlayCanvasRef.current.width = cssWidth;
        overlayCanvasRef.current.height = cssHeight;
        overlayCanvasRef.current.style.width = `${cssWidth}px`;
        overlayCanvasRef.current.style.height = `${cssHeight}px`;
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, [docState.file, isImage]);

  // Draw overlay (extraction markers + active box)
  const drawOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw existing extraction markers for current page
    const currentPageExtractions = docState.extractions.filter(
      e => e.boundingBox.pageIndex === docState.currentPage - 1
    );

    currentPageExtractions.forEach((ext) => {
      const { x, y, width, height } = ext.boundingBox;
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, width, height);

      // Number badge
      ctx.fillStyle = 'rgba(59, 130, 246, 0.8)';
      ctx.fillRect(x, y - 18, 22, 18);
      ctx.fillStyle = '#fff';
      ctx.font = '11px monospace';
      ctx.fillText(`${docState.extractions.indexOf(ext) + 1}`, x + 5, y - 4);
    });

    // Draw active box
    const box = drawingBoxRef.current;
    if (box) {
      const x = Math.min(box.startX, box.endX);
      const y = Math.min(box.startY, box.endY);
      const w = Math.abs(box.endX - box.startX);
      const h = Math.abs(box.endY - box.startY);

      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.fillRect(x, y, w, h);
      ctx.setLineDash([6, 3]);
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);

      // Extract button
      if (w > 40 && h > 20 && !isExtracting) {
        const btnX = x + w - 70;
        const btnY = y + h + 5;
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(btnX, btnY, 65, 22);
        ctx.fillStyle = '#fff';
        ctx.font = '11px sans-serif';
        ctx.fillText('Extract \u23CE', btnX + 8, btnY + 15);
      }
    }
  }, [docState.extractions, docState.currentPage, isExtracting]);

  useEffect(() => {
    drawOverlay();
  }, [drawOverlay, activeBox, drawingBox]);

  // Extract the selected region
  const performExtraction = useCallback(async () => {
    const box = drawingBoxRef.current;
    if (!box || isExtracting) return;

    const x = Math.min(box.startX, box.endX);
    const y = Math.min(box.startY, box.endY);
    const w = Math.abs(box.endX - box.startX);
    const h = Math.abs(box.endY - box.startY);

    if (w < 10 || h < 10) return;

    setIsExtracting(true);

    try {
      const pdfCanvas = pdfCanvasRef.current!;
      const dpr = window.devicePixelRatio || 1;

      const offscreen = document.createElement('canvas');
      offscreen.width = w * dpr;
      offscreen.height = h * dpr;
      const ctx = offscreen.getContext('2d')!;
      ctx.drawImage(
        pdfCanvas,
        x * dpr, y * dpr,
        w * dpr, h * dpr,
        0, 0,
        offscreen.width, offscreen.height
      );

      const base64 = offscreen.toDataURL('image/png').split(',')[1];

      const bbox: BoundingBox = {
        x, y, width: w, height: h,
        pageIndex: docState.currentPage - 1,
      };

      let extraction;
      if (!isImage && pdfPageRef.current && viewportRef.current) {
        extraction = await extractFromPDF(
          pdfPageRef.current as Parameters<typeof extractFromPDF>[0],
          viewportRef.current as Parameters<typeof extractFromPDF>[1],
          bbox,
        );
      } else {
        extraction = await extractFromImage(base64, bbox);
      }

      // Flash green
      const canvas = overlayCanvasRef.current!;
      const overlayCtx = canvas.getContext('2d')!;
      overlayCtx.fillStyle = 'rgba(34, 197, 94, 0.2)';
      overlayCtx.fillRect(x, y, w, h);
      overlayCtx.strokeStyle = '#22c55e';
      overlayCtx.lineWidth = 2;
      overlayCtx.strokeRect(x, y, w, h);

      setTimeout(() => {
        drawingBoxRef.current = null;
        setActiveBox(null);
        setDrawingBox(null);
        drawOverlay();
      }, 500);

      onExtractionAdded(extraction);
    } catch (err) {
      console.error('Extraction failed:', err);
      alert('Extraction failed. Please try again.');
    } finally {
      setIsExtracting(false);
    }
  }, [isExtracting, docState.currentPage, onExtractionAdded, drawOverlay]);

  // Mouse event handlers
  const getCanvasPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = overlayCanvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isExtracting) return;
    const pos = getCanvasPos(e);

    // Check if clicking Extract button
    const box = drawingBoxRef.current;
    if (box) {
      const bx = Math.min(box.startX, box.endX);
      const by = Math.min(box.startY, box.endY);
      const bw = Math.abs(box.endX - box.startX);
      const bh = Math.abs(box.endY - box.startY);
      const btnX = bx + bw - 70;
      const btnY = by + bh + 5;

      if (pos.x >= btnX && pos.x <= btnX + 65 && pos.y >= btnY && pos.y <= btnY + 22) {
        performExtraction();
        return;
      }
    }

    const newBox = { startX: pos.x, startY: pos.y, endX: pos.x, endY: pos.y };
    drawingBoxRef.current = newBox;
    setDrawingBox(newBox);
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || isExtracting) return;
    const pos = getCanvasPos(e);
    const updated = { ...drawingBoxRef.current!, endX: pos.x, endY: pos.y };
    drawingBoxRef.current = updated;
    setDrawingBox(updated);
    drawOverlay();
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    setActiveBox(drawingBoxRef.current);
    drawOverlay();
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (drawingBoxRef.current) {
      performExtraction();
    }
  };

  // Keyboard handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        drawingBoxRef.current = null;
        setDrawingBox(null);
        setActiveBox(null);
        drawOverlay();
      }
      if (e.key === 'Enter' && drawingBoxRef.current) {
        performExtraction();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [performExtraction, drawOverlay]);

  return (
    <div className="flex flex-col h-full bg-[#f8f8f8]">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#1a1a1a] border-b border-[#2a2a2a]">
        <div className="flex items-center gap-3">
          <span className="text-[#9ca3af] text-xs font-mono truncate max-w-[200px]">
            {docState.file.name}
          </span>
        </div>
        {!isImage && docState.pageCount > 1 && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => onPageChange(Math.max(1, docState.currentPage - 1))}
              disabled={docState.currentPage <= 1}
              className="text-[#9ca3af] hover:text-[#f5f5f5] disabled:opacity-30 text-sm px-2 py-1"
            >
              &larr; Prev
            </button>
            <span className="text-[#9ca3af] text-xs font-mono">
              Page {docState.currentPage} of {docState.pageCount}
            </span>
            <button
              onClick={() => onPageChange(Math.min(docState.pageCount, docState.currentPage + 1))}
              disabled={docState.currentPage >= docState.pageCount}
              className="text-[#9ca3af] hover:text-[#f5f5f5] disabled:opacity-30 text-sm px-2 py-1"
            >
              Next &rarr;
            </button>
          </div>
        )}
        {isExtracting && (
          <span className="text-[#3b82f6] text-xs animate-pulse">Extracting...</span>
        )}
      </div>

      {/* Document area */}
      <div ref={containerRef} className="flex-1 overflow-auto flex items-start justify-center p-6 bg-[#e5e5e5]">
        <div className="relative shadow-2xl">
          <canvas ref={pdfCanvasRef} className="block" />
          <canvas
            ref={overlayCanvasRef}
            className="absolute inset-0 cursor-crosshair"
            style={{ width: canvasSize.width, height: canvasSize.height }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onDoubleClick={handleDoubleClick}
          />
          {isExtracting && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <div className="bg-[#1a1a1a] px-4 py-2 text-[#3b82f6] text-sm font-mono animate-pulse">
                Extracting...
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-2 bg-[#1a1a1a] border-t border-[#2a2a2a]">
        <p className="text-[#4a4a4a] text-xs text-center font-mono">
          Draw a box to select &bull; Double-click or press Enter to extract &bull; Escape to cancel
        </p>
      </div>
    </div>
  );
}
