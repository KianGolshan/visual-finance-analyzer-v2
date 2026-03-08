'use client';

import { useState, useCallback } from 'react';
import { DocumentState, Extraction } from '@/types';
import UploadZone from '@/components/UploadZone';
import DocumentViewer from '@/components/DocumentViewer';
import ExtractionPanel from '@/components/ExtractionPanel';

type AppState = 'upload' | 'viewer';

export default function Home() {
  const [appState, setAppState] = useState<AppState>('upload');
  const [docState, setDocState] = useState<DocumentState | null>(null);

  const handleFileSelected = useCallback(async (file: File) => {
    let pageCount = 1;

    if (file.type === 'application/pdf') {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      pageCount = pdfDoc.numPages;
    }

    setDocState({
      file,
      pageCount,
      currentPage: 1,
      extractions: [],
    });
    setAppState('viewer');
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setDocState(prev => prev ? { ...prev, currentPage: page } : null);
  }, []);

  const handleExtractionAdded = useCallback((extraction: Extraction) => {
    setDocState(prev => prev ? {
      ...prev,
      extractions: [...prev.extractions, extraction],
    } : null);
  }, []);

  const handleExtractionDeleted = useCallback((id: string) => {
    setDocState(prev => prev ? {
      ...prev,
      extractions: prev.extractions.filter(e => e.id !== id),
    } : null);
  }, []);

  if (appState === 'upload') {
    return <UploadZone onFileSelected={handleFileSelected} />;
  }

  if (!docState) return null;

  return (
    <div className="flex h-screen bg-[#0f0f0f] overflow-hidden">
      {/* Left panel - Document Viewer (60%) */}
      <div className="flex-[3] min-w-0 border-r border-[#2a2a2a] overflow-hidden">
        <DocumentViewer
          docState={docState}
          onPageChange={handlePageChange}
          onExtractionAdded={handleExtractionAdded}
          onExtractionDeleted={handleExtractionDeleted}
        />
      </div>

      {/* Right panel - Extraction Panel (40%) */}
      <div className="flex-[2] min-w-0 overflow-hidden">
        <ExtractionPanel
          extractions={docState.extractions}
          onDelete={handleExtractionDeleted}
        />
      </div>
    </div>
  );
}
