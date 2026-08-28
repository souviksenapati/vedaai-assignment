'use client';

import { useRef, useState, useCallback } from 'react';
import { Upload, FileText, X, FileImage } from 'lucide-react';
import { UploadedFile } from '@/types';

interface UploadZoneProps {
  label: 'Question Paper' | 'Answer Sheet';
  accentColor?: string;
  file: UploadedFile | null;
  onFileChange: (file: UploadedFile | null) => void;
  id: string;
}

const PDF_ICON_COLOR = '#e53935'; // Red PDF icon like in Figma

export default function UploadZone({ label, file, onFileChange, id }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFile = useCallback(async (f: File) => {
    // Get page count for PDFs using pdfjs in browser
    let pageCount: number | undefined;
    if (f.type === 'application/pdf') {
      try {
        const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
        GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;
        const arrayBuffer = await f.arrayBuffer();
        const pdf = await getDocument({ data: arrayBuffer }).promise;
        pageCount = pdf.numPages;
        try { (pdf as any).destroy?.(); } catch {}
      } catch {
        pageCount = undefined;
      }
    } else {
      pageCount = 1;
    }
    onFileChange({ file: f, pageCount });
  }, [onFileChange]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  }, [processFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
    // Reset input so the same file can be re-selected
    e.target.value = '';
  }, [processFile]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  // Filled state
  if (file) {
    const isPdf = file.file.type === 'application/pdf';
    return (
      <div
        className="relative flex items-center gap-3 bg-white rounded-2xl border border-gray-200 p-4 shadow-sm"
        style={{ minHeight: '80px' }}
      >
        {/* File icon */}
        <div className="flex-shrink-0">
          {isPdf ? (
            <div className="w-11 h-11 rounded-lg flex items-center justify-center" style={{ background: '#fff0ee' }}>
              <FileText size={22} style={{ color: PDF_ICON_COLOR }} />
            </div>
          ) : (
            <div className="w-11 h-11 bg-blue-50 rounded-lg flex items-center justify-center">
              <FileImage size={22} className="text-blue-500" />
            </div>
          )}
        </div>

        {/* File info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{file.file.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {formatSize(file.file.size)}
            {file.pageCount !== undefined && ` • ${file.pageCount} Page${file.pageCount !== 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Remove button */}
        <button
          onClick={() => onFileChange(null)}
          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-100 hover:bg-red-100 flex items-center justify-center transition-colors"
          aria-label={`Remove ${label}`}
        >
          <X size={12} className="text-gray-500 hover:text-red-500" />
        </button>
      </div>
    );
  }

  // Empty state
  return (
    <div
      id={id}
      className={`
        flex flex-col items-center justify-center rounded-2xl border-2 border-dashed
        cursor-pointer transition-all duration-200 p-6 bg-white
        ${isDragging ? 'upload-zone-active' : 'border-gray-300 hover:border-orange-400 hover:bg-orange-50'}
      `}
      style={{ minHeight: '120px' }}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
      aria-label={`Upload ${label}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
        onChange={handleChange}
        aria-hidden
      />
      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
        <Upload size={20} className="text-gray-500" />
      </div>
      <p className="text-sm font-semibold text-gray-900 text-center">
        Upload{' '}
        <span style={{ color: '#f4622a' }}>{label}</span>
      </p>
      <p className="text-xs text-gray-400 mt-1">Max 10MB</p>
    </div>
  );
}
