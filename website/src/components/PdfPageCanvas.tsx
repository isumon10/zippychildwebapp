import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  LoadedPdfHandle,
  loadPdfDocument,
  renderPdfPageToCanvas,
} from '../utils/pdfReader';

interface PdfPageCanvasProps {
  pdfUrl: string;
  pageNumber: number;
  title?: string;
  className?: string;
  onDocumentLoaded?: (numPages: number) => void;
  onPageRendered?: (pageNumber: number) => void;
  onError?: (message: string) => void;
}

export function PdfPageCanvas({
  pdfUrl,
  pageNumber,
  title,
  className = '',
  onDocumentLoaded,
  onPageRendered,
  onError,
}: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [isDocLoading, setIsDocLoading] = useState(true);
  const [isPageRendering, setIsPageRendering] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const onDocumentLoadedRef = useRef(onDocumentLoaded);
  const onPageRenderedRef = useRef(onPageRendered);
  const onErrorRef = useRef(onError);
  onDocumentLoadedRef.current = onDocumentLoaded;
  onPageRenderedRef.current = onPageRendered;
  onErrorRef.current = onError;

  useEffect(() => {
    let cancelled = false;
    let activeHandle: LoadedPdfHandle | null = null;

    setPdfDoc(null);
    setIsDocLoading(true);
    setLoadError(null);

    loadPdfDocument(pdfUrl)
      .then((handle) => {
        if (cancelled) {
          void handle.destroy().catch(() => {});
          return;
        }
        activeHandle = handle;
        setPdfDoc(handle.doc);
        setIsDocLoading(false);
        onDocumentLoadedRef.current?.(handle.doc.numPages);
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Unable to load PDF storybook.';
        setIsDocLoading(false);
        setLoadError(msg);
        onErrorRef.current?.(msg);
      });

    return () => {
      cancelled = true;
      if (activeHandle) {
        void activeHandle.destroy().catch(() => {});
      }
    };
  }, [pdfUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas) return;

    const controller = new AbortController();
    const safePage = Math.max(1, Math.min(pageNumber, pdfDoc.numPages));
    setIsPageRendering(true);

    renderPdfPageToCanvas(pdfDoc, safePage, canvas, controller.signal)
      .then(() => {
        if (controller.signal.aborted) return;
        setIsPageRendering(false);
        onPageRenderedRef.current?.(safePage);

        // Warm next page dictionary cleanly in background without blocking
        if (safePage < pdfDoc.numPages) {
          void pdfDoc
            .getPage(safePage + 1)
            .then((nextPage) => nextPage.cleanup())
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err && typeof err === 'object' && 'name' in err && err.name === 'RenderingCancelledException') {
          return;
        }
        setIsPageRendering(false);
        const msg = err instanceof Error ? err.message : 'Unable to render PDF page.';
        setLoadError(msg);
        onErrorRef.current?.(msg);
      });

    return () => {
      controller.abort();
    };
  }, [pdfDoc, pageNumber]);

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`relative h-full w-full select-none bg-white ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-label={title ? `${title} — Page ${pageNumber}` : `Story page ${pageNumber}`}
        onContextMenu={(e) => e.preventDefault()}
        className="block h-full w-full select-none pointer-events-none"
      />

      {(isDocLoading || isPageRendering) && !loadError && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/55 backdrop-blur-[1px] transition-opacity"
        >
          <Loader2 className="h-7 w-7 animate-spin text-[#FF5D1E]" aria-hidden="true" />
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#FAF7EE] p-6 text-center text-sm font-medium text-[#331103]">
          {loadError}
        </div>
      )}
    </div>
  );
}
