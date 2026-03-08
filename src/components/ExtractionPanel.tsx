'use client';

import { Extraction } from '@/types';
import ExtractionCard from './ExtractionCard';
import ExportBar from './ExportBar';

interface ExtractionPanelProps {
  extractions: Extraction[];
  onDelete: (id: string) => void;
}

export default function ExtractionPanel({ extractions, onDelete }: ExtractionPanelProps) {
  const sorted = [...extractions].reverse(); // newest first

  return (
    <div className="flex flex-col h-full bg-[#1a1a1a]">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#2a2a2a]">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-[#f5f5f5] text-sm font-semibold">Extractions</h2>
          {extractions.length > 0 && (
            <span className="text-xs bg-[#2a2a2a] text-[#9ca3af] px-2 py-0.5 font-mono">
              {extractions.length}
            </span>
          )}
        </div>
        {extractions.length > 0 && <ExportBar extractions={extractions} />}
      </div>

      {/* Card list */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {extractions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="text-[#2a2a2a] text-4xl mb-3">&#9634;</div>
            <p className="text-[#4a4a4a] text-xs font-mono leading-relaxed">
              Draw a box on the document<br />
              to extract content here
            </p>
          </div>
        ) : (
          sorted.map((extraction, i) => (
            <ExtractionCard
              key={extraction.id}
              extraction={extraction}
              index={extractions.length - i}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}
