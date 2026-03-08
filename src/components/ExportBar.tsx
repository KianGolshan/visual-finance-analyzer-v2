'use client';

import { Extraction, TextExtraction, TableExtraction } from '@/types';
import { exportAllTextToDocx, exportAllTablesToExcel } from '@/services/exporters';

interface ExportBarProps {
  extractions: Extraction[];
}

export default function ExportBar({ extractions }: ExportBarProps) {
  const textExtractions = extractions.filter(e => e.type === 'text') as TextExtraction[];
  const tableExtractions = extractions.filter(e => e.type === 'table') as TableExtraction[];

  const handleExportAllText = async () => {
    if (textExtractions.length === 0) return;
    await exportAllTextToDocx(textExtractions);
  };

  const handleExportAllTables = async () => {
    if (tableExtractions.length === 0) return;
    await exportAllTablesToExcel(tableExtractions);
  };

  return (
    <div className="flex gap-2 mb-4">
      <button
        onClick={handleExportAllText}
        disabled={textExtractions.length === 0}
        className={`flex-1 text-xs py-2 px-3 font-mono transition-colors ${
          textExtractions.length > 0
            ? 'bg-[#1e3a5f] text-[#60a5fa] hover:bg-[#1e4a7f] border border-[#2a4a7f]'
            : 'bg-[#1a1a1a] text-[#3a3a3a] border border-[#2a2a2a] cursor-not-allowed'
        }`}
      >
        All Text &rarr; Word ({textExtractions.length})
      </button>
      <button
        onClick={handleExportAllTables}
        disabled={tableExtractions.length === 0}
        className={`flex-1 text-xs py-2 px-3 font-mono transition-colors ${
          tableExtractions.length > 0
            ? 'bg-[#1a3a1a] text-[#4ade80] hover:bg-[#1a4a1a] border border-[#2a4a2a]'
            : 'bg-[#1a1a1a] text-[#3a3a3a] border border-[#2a2a2a] cursor-not-allowed'
        }`}
      >
        All Tables &rarr; Excel ({tableExtractions.length})
      </button>
    </div>
  );
}
