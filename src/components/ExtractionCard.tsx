'use client';

import { Extraction, TextExtraction, TableExtraction } from '@/types';
import { exportTextToPDF, exportTextToDocx, exportTableToExcel } from '@/services/exporters';

interface ExtractionCardProps {
  extraction: Extraction;
  index: number;
  onDelete: (id: string) => void;
}

export default function ExtractionCard({ extraction, index, onDelete }: ExtractionCardProps) {
  const handleExportPDF = async () => {
    await exportTextToPDF(extraction as TextExtraction);
  };

  const handleExportDocx = async () => {
    await exportTextToDocx(extraction as TextExtraction);
  };

  const handleExportExcel = async () => {
    await exportTableToExcel(extraction as TableExtraction);
  };

  return (
    <div className="border border-[#2a2a2a] bg-[#111111] mb-3">
      {/* Card header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#2a2a2a]">
        <div className="flex items-center gap-2">
          <span className="text-[#9ca3af] text-xs font-mono">#{index}</span>
          <span className={`text-xs px-1.5 py-0.5 font-mono ${
            extraction.type === 'text'
              ? 'bg-[#1e3a5f] text-[#60a5fa]'
              : 'bg-[#1a3a1a] text-[#4ade80]'
          }`}>
            {extraction.type}
          </span>
          <span className="text-[#4a4a4a] text-xs font-mono">
            Page {extraction.boundingBox.pageIndex + 1}
          </span>
        </div>
        <button
          onClick={() => onDelete(extraction.id)}
          className="text-[#4a4a4a] hover:text-red-400 text-sm w-6 h-6 flex items-center justify-center"
        >
          &times;
        </button>
      </div>

      {/* Card content */}
      <div className="max-h-[200px] overflow-y-auto">
        {extraction.type === 'text' ? (
          <div className="px-3 py-3">
            <pre className="text-[#d1d5db] text-xs font-mono whitespace-pre-wrap leading-relaxed">
              {(extraction as TextExtraction).content}
            </pre>
          </div>
        ) : (
          <div className="px-3 py-3">
            {(extraction as TableExtraction).rawCaption && (
              <p className="text-[#9ca3af] text-xs font-mono mb-2 italic">
                {(extraction as TableExtraction).rawCaption}
              </p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono border-collapse">
                <thead>
                  <tr>
                    {(extraction as TableExtraction).headers.map((h, i) => (
                      <th
                        key={i}
                        className="text-left text-[#60a5fa] border border-[#2a2a2a] px-2 py-1 bg-[#1a1a1a]"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(extraction as TableExtraction).rows.map((row, ri) => (
                    <tr key={ri} className={ri % 2 === 0 ? 'bg-[#111]' : 'bg-[#0f0f0f]'}>
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className="text-[#d1d5db] border border-[#2a2a2a] px-2 py-1"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Card footer / export buttons */}
      <div className="px-3 py-2 border-t border-[#2a2a2a] flex gap-2">
        {extraction.type === 'text' ? (
          <>
            <button
              onClick={handleExportPDF}
              className="text-xs text-[#9ca3af] hover:text-[#f5f5f5] border border-[#2a2a2a] hover:border-[#3a3a3a] px-2 py-1 font-mono transition-colors"
            >
              Export PDF
            </button>
            <button
              onClick={handleExportDocx}
              className="text-xs text-[#9ca3af] hover:text-[#f5f5f5] border border-[#2a2a2a] hover:border-[#3a3a3a] px-2 py-1 font-mono transition-colors"
            >
              Export DOC
            </button>
          </>
        ) : (
          <button
            onClick={handleExportExcel}
            className="text-xs text-[#9ca3af] hover:text-[#f5f5f5] border border-[#2a2a2a] hover:border-[#3a3a3a] px-2 py-1 font-mono transition-colors"
          >
            Export Excel
          </button>
        )}
      </div>
    </div>
  );
}
