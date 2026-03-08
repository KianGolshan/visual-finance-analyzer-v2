'use client';

import { useState, useCallback, useRef } from 'react';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
}

const ACCEPTED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE_MB = 20;

export default function UploadZone({ onFileSelected }: UploadZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return 'Only PDF, PNG, JPG, and WEBP files are accepted.';
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return `File must be under ${MAX_SIZE_MB}MB.`;
    }
    return null;
  };

  const handleFile = useCallback((file: File) => {
    const err = validateFile(file);
    if (err) {
      setError(err);
      setSelectedFile(null);
      return;
    }
    setError(null);
    setSelectedFile(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => setDragOver(false), []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#0f0f0f]">
      <div className="w-full max-w-lg px-6">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-[#f5f5f5] mb-2" style={{ fontFamily: 'var(--font-dm-sans)' }}>
            Doc Extractor
          </h1>
          <p className="text-[#9ca3af] text-sm">
            Upload a financial document. Draw boxes to extract text and tables.
          </p>
        </div>

        <div
          className={`border-2 border-dashed rounded-none p-12 text-center cursor-pointer transition-colors ${
            dragOver
              ? 'border-[#3b82f6] bg-[#3b82f6]/5'
              : 'border-[#2a2a2a] hover:border-[#3a3a3a]'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={handleInputChange}
          />

          {selectedFile ? (
            <div className="space-y-3">
              <div className="text-[#22c55e] text-4xl">&#10003;</div>
              <div className="text-[#f5f5f5] font-medium" style={{ fontFamily: 'var(--font-dm-mono)' }}>
                {selectedFile.name}
              </div>
              <div className="text-[#9ca3af] text-sm">{formatSize(selectedFile.size)}</div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-[#3a3a3a] text-5xl">&#8593;</div>
              <div className="text-[#9ca3af] text-sm">
                Drop a file here, or click to browse
              </div>
              <div className="text-[#4a4a4a] text-xs">
                PDF, PNG, JPG, WEBP &mdash; max 20MB
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-3 text-red-400 text-sm text-center">{error}</div>
        )}

        <button
          className={`w-full mt-4 py-3 text-sm font-medium transition-colors ${
            selectedFile
              ? 'bg-[#3b82f6] text-white hover:bg-[#2563eb]'
              : 'bg-[#1a1a1a] text-[#4a4a4a] cursor-not-allowed'
          }`}
          disabled={!selectedFile}
          onClick={() => selectedFile && onFileSelected(selectedFile)}
        >
          Open Document
        </button>
      </div>
    </div>
  );
}
