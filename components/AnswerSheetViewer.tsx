'use client';

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { AnswerMapping } from '@/types';
import { ZoomIn, ZoomOut, ChevronLeft, ChevronRight } from 'lucide-react';

interface AnswerSheetViewerProps {
  answerSheetFile: File | null;
  answers: AnswerMapping[];
  selectedQuestionId: string | null;
  pageCount: number;
  onHighlightClick?: (questionId: string) => void;
}

export interface AnswerSheetViewerRef {
  scrollToAnswer: (answer: AnswerMapping) => void;
}

const PDFJS_CDN_WORKER =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';

interface PageCanvas {
  pageNum: number;
  dataUrl: string;
  width: number;
  height: number;
}

async function renderPage(pdf: any, pageNum: number, scale: number): Promise<PageCanvas> {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale });
  const offscreen = document.createElement('canvas');
  offscreen.width = viewport.width;
  offscreen.height = viewport.height;
  const ctx = offscreen.getContext('2d')!;
  await page.render({ canvasContext: ctx, viewport }).promise;
  page.cleanup();
  return {
    pageNum,
    dataUrl: offscreen.toDataURL('image/png'),
    width: viewport.width,
    height: viewport.height,
  };
}

// ── Colours matching Figma exactly ──
// Figma: all located answers have a green box; selected question also green (but brighter + label)
const HIGHLIGHT_ACTIVE = {
  border: '#1db954',   // Figma uses a vivid green for selected
  bg: 'rgba(29, 185, 84, 0.15)',
  label: '#1db954',
};
const HIGHLIGHT_INACTIVE = {
  border: '#22c55e',
  bg: 'rgba(34, 197, 94, 0.10)',
  label: '#22c55e',
};

const AnswerSheetViewer = forwardRef<AnswerSheetViewerRef, AnswerSheetViewerProps>(
  ({ answerSheetFile, answers, selectedQuestionId, pageCount, onHighlightClick }, ref) => {
    const [pages, setPages] = useState<PageCanvas[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [zoom, setZoom] = useState(1.5);
    const [loading, setLoading] = useState(false);
    const [pulsingId, setPulsingId] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

    // Load file — supports both images and PDFs
    useEffect(() => {
      if (!answerSheetFile) return;
      setLoading(true);
      setPages([]);

      const mimeType = answerSheetFile.type || '';
      const isImage =
        mimeType.startsWith('image/') ||
        /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(answerSheetFile.name);

      (async () => {
        try {
          if (isImage) {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.onerror = reject;
              reader.readAsDataURL(answerSheetFile);
            });
            const img = new Image();
            await new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.src = dataUrl;
            });
            setPages([
              {
                pageNum: 1,
                dataUrl,
                width: img.naturalWidth,
                height: img.naturalHeight,
              },
            ]);
          } else {
            const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
            GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
            const arrayBuffer = await answerSheetFile.arrayBuffer();
            const pdf = await getDocument({ data: arrayBuffer }).promise;
            const rendered: PageCanvas[] = [];
            for (let p = 1; p <= pdf.numPages; p++) {
              rendered.push(await renderPage(pdf, p, zoom));
            }
            try { (pdf as any).destroy?.(); } catch {}
            setPages(rendered);
          }
        } catch (err) {
          console.error('File render error:', err);
        } finally {
          setLoading(false);
        }
      })();
    }, [answerSheetFile, zoom]);

    // Trigger pulse animation on selection change
    useEffect(() => {
      if (selectedQuestionId) {
        setPulsingId(selectedQuestionId);
        const t = setTimeout(() => setPulsingId(null), 1100);
        return () => clearTimeout(t);
      }
    }, [selectedQuestionId]);

    // Scroll to selected answer page
    const scrollToAnswer = useCallback((answer: AnswerMapping) => {
      const el = pageRefs.current[answer.pageNumber];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setCurrentPage(answer.pageNumber);
      }
    }, []);

    useImperativeHandle(ref, () => ({ scrollToAnswer }));

    // Scroll tracker for page indicator
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;
      const handler = () => {
        const mid = container.scrollTop + container.clientHeight / 2;
        let found = 1;
        for (let p = 1; p <= pages.length; p++) {
          const el = pageRefs.current[p];
          if (el && el.offsetTop <= mid) found = p;
        }
        setCurrentPage(found);
      };
      container.addEventListener('scroll', handler, { passive: true });
      return () => container.removeEventListener('scroll', handler);
    }, [pages]);

    const getHighlightsForPage = (pageNum: number) =>
      answers
        .filter((a) => a.boundingBox && a.pageNumber === pageNum)
        .map((a) => ({
          answer: a,
          isSelected: a.questionId === selectedQuestionId,
          isPulsing: a.questionId === pulsingId,
        }));

    const handleZoomIn = () => setZoom((z) => Math.min(z + 0.25, 3.5));
    const handleZoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.5));

    return (
      <div className="flex flex-col h-full" style={{ background: '#f5f5f5' }}>
        {/* ── Toolbar ── */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-gray-200 flex-shrink-0">
          <h3 className="text-sm font-semibold text-gray-700">Answer Sheet</h3>
          <div className="flex items-center gap-4">
            {/* Zoom */}
            <div className="flex items-center gap-1">
              <button
                id="zoom-out-btn"
                onClick={handleZoomOut}
                className="w-7 h-7 rounded-md bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                aria-label="Zoom out"
              >
                <ZoomOut size={13} className="text-gray-600" />
              </button>
              <span className="text-xs text-gray-600 font-medium w-11 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                id="zoom-in-btn"
                onClick={handleZoomIn}
                className="w-7 h-7 rounded-md bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                aria-label="Zoom in"
              >
                <ZoomIn size={13} className="text-gray-600" />
              </button>
            </div>

            {/* Page navigation */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  const prev = Math.max(1, currentPage - 1);
                  pageRefs.current[prev]?.scrollIntoView({ behavior: 'smooth' });
                }}
                disabled={currentPage <= 1}
                className="w-7 h-7 rounded-md bg-gray-100 hover:bg-gray-200 flex items-center justify-center disabled:opacity-40 transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft size={13} className="text-gray-600" />
              </button>
              <span className="text-xs text-gray-600 font-medium whitespace-nowrap">
                Page {currentPage} of {pages.length || pageCount}
              </span>
              <button
                onClick={() => {
                  const next = Math.min(pages.length, currentPage + 1);
                  pageRefs.current[next]?.scrollIntoView({ behavior: 'smooth' });
                }}
                disabled={currentPage >= pages.length}
                className="w-7 h-7 rounded-md bg-gray-100 hover:bg-gray-200 flex items-center justify-center disabled:opacity-40 transition-colors"
                aria-label="Next page"
              >
                <ChevronRight size={13} className="text-gray-600" />
              </button>
            </div>
          </div>
        </div>

        {/* ── Pages ── */}
        <div
          ref={containerRef}
          className="flex-1 overflow-auto p-4 space-y-6"
          style={{ background: '#e8e8e8' }}
        >
          {loading && (
            <div className="flex items-center justify-center h-64 text-gray-500 text-sm">
              <div className="text-center">
                <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm">Rendering answer sheet...</p>
              </div>
            </div>
          )}

          {pages.map((page) => {
            const highlights = getHighlightsForPage(page.pageNum);

            return (
              <div
                key={page.pageNum}
                ref={(el) => { pageRefs.current[page.pageNum] = el; }}
                className="relative mx-auto shadow-lg rounded overflow-visible"
                style={{ width: page.width, maxWidth: '100%', paddingTop: '2px' }}
              >
                {/* Answer sheet image */}
                <img
                  src={page.dataUrl}
                  alt={`Answer Sheet — Page ${page.pageNum}`}
                  className="w-full h-auto block rounded"
                  draggable={false}
                />

                {/* Highlight overlay layer */}
                <div className="absolute inset-0 pointer-events-none">
                  {highlights.map(({ answer, isSelected, isPulsing }) => {
                    const bb = answer.boundingBox!;
                    const col = isSelected ? HIGHLIGHT_ACTIVE : HIGHLIGHT_INACTIVE;

                    return (
                      <div
                        key={answer.questionId}
                        className="absolute pointer-events-auto cursor-pointer"
                        style={{
                          left: `${bb.x}%`,
                          top: `${bb.y}%`,
                          width: `${bb.width}%`,
                          height: `${bb.height}%`,
                          border: `2px solid ${col.border}`,
                          background: col.bg,
                          borderRadius: '3px',
                          boxShadow: isSelected
                            ? `0 0 0 2px ${col.border}40`
                            : undefined,
                          animation: isPulsing ? 'highlight-pulse 1s ease-out' : undefined,
                          transition: 'border-color 0.2s, background 0.2s, box-shadow 0.2s',
                          zIndex: isSelected ? 20 : 10,
                        }}
                        onClick={() => onHighlightClick?.(answer.questionId)}
                        title={`Q${answer.questionId}: ${answer.score}/${answer.maxScore}`}
                      >
                        {/* Label pill — Figma shows "Q2" in top-left, green background */}
                        <div
                          style={{
                            position: 'absolute',
                            top: '-20px',
                            left: '0',
                            background: col.label,
                            color: 'white',
                            fontSize: '10px',
                            fontWeight: 700,
                            lineHeight: '16px',
                            padding: '2px 6px',
                            borderRadius: '4px 4px 4px 0',
                            whiteSpace: 'nowrap',
                            userSelect: 'none',
                            pointerEvents: 'none',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                          }}
                        >
                          Q{answer.questionId}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Multi-page badge */}
                {pages.length > 1 && (
                  <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full pointer-events-none">
                    {page.pageNum}/{pages.length}
                  </div>
                )}
              </div>
            );
          })}

          {!loading && pages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-3">
              <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                <svg width="24" height="24" fill="none" viewBox="0 0 24 24">
                  <path
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    stroke="#9ca3af"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="text-sm">Answer sheet not loaded</p>
            </div>
          )}
        </div>
      </div>
    );
  }
);

AnswerSheetViewer.displayName = 'AnswerSheetViewer';
export default AnswerSheetViewer;
