import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const STORY_PAGE_WIDTH = 1500;
export const STORY_PAGE_HEIGHT = 1014;
export const STORY_PAGE_ASPECT_RATIO = STORY_PAGE_WIDTH / STORY_PAGE_HEIGHT;

export interface LoadedPdfHandle {
  doc: PDFDocumentProxy;
  destroy: () => Promise<void>;
}

export async function loadPdfDocument(url: string): Promise<LoadedPdfHandle> {
  const cleanUrl = url.trim();
  if (!cleanUrl) {
    throw new Error('PDF URL is empty.');
  }

  const openFromCache = async (): Promise<LoadedPdfHandle | null> => {
    if (typeof caches === 'undefined') return null;
    const cached = await caches.match(cleanUrl);
    if (!cached) return null;
    const buf = await cached.arrayBuffer();
    const task = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
    const doc = await task.promise;
    return { doc, destroy: () => task.destroy() };
  };

  // If offline and cached in Service Worker / CacheStorage, load from cache directly
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const cachedHandle = await openFromCache();
    if (cachedHandle) return cachedHandle;
  }

  let task: PDFDocumentLoadingTask | null = null;
  try {
    task = pdfjsLib.getDocument({
      url: cleanUrl,
      disableAutoFetch: true,
      disableStream: false,
      rangeChunkSize: 65536,
    });
    const doc = await task.promise;
    const activeTask = task;
    return { doc, destroy: () => activeTask.destroy() };
  } catch (networkErr) {
    if (task) {
      void task.destroy().catch(() => {});
    }
    const cachedHandle = await openFromCache();
    if (cachedHandle) return cachedHandle;
    throw networkErr;
  }
}

export async function inspectPdfFile(file: File): Promise<{ pageCount: number }> {
  const buf = await file.arrayBuffer();
  const task = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
  try {
    const doc = await task.promise;
    return { pageCount: doc.numPages };
  } finally {
    await task.destroy().catch(() => {});
  }
}

export async function inspectPdfUrl(url: string): Promise<{ pageCount: number }> {
  const handle = await loadPdfDocument(url);
  try {
    return { pageCount: handle.doc.numPages };
  } finally {
    await handle.destroy().catch(() => {});
  }
}

export async function renderPdfPageToCanvas(
  pdfDoc: PDFDocumentProxy,
  pageNumber: number,
  targetCanvas: HTMLCanvasElement,
  signal?: AbortSignal
): Promise<void> {
  const clampedPage = Math.max(1, Math.min(pageNumber, pdfDoc.numPages));
  const page = await pdfDoc.getPage(clampedPage);
  if (signal?.aborted) {
    page.cleanup();
    return;
  }

  const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
  const canvasW = Math.round(STORY_PAGE_WIDTH * dpr);
  const canvasH = Math.round(STORY_PAGE_HEIGHT * dpr);

  const baseViewport = page.getViewport({ scale: 1 });
  const fitScale = Math.min(
    STORY_PAGE_WIDTH / Math.max(1, baseViewport.width),
    STORY_PAGE_HEIGHT / Math.max(1, baseViewport.height)
  );
  const renderViewport = page.getViewport({ scale: fitScale * dpr });

  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, Math.round(renderViewport.width));
  offscreen.height = Math.max(1, Math.round(renderViewport.height));

  const renderTask = page.render({
    canvas: offscreen,
    viewport: renderViewport,
  });

  const handleAbort = () => {
    try {
      renderTask.cancel();
    } catch {
      // Ignore cancellation error
    }
  };
  signal?.addEventListener('abort', handleAbort, { once: true });

  try {
    await renderTask.promise;
    if (signal?.aborted) return;

    if (targetCanvas.width !== canvasW || targetCanvas.height !== canvasH) {
      targetCanvas.width = canvasW;
      targetCanvas.height = canvasH;
    }

    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);

    const offsetX = Math.round((canvasW - offscreen.width) / 2);
    const offsetY = Math.round((canvasH - offscreen.height) / 2);
    ctx.drawImage(offscreen, offsetX, offsetY, offscreen.width, offscreen.height);
    ctx.restore();
  } finally {
    signal?.removeEventListener('abort', handleAbort);
    page.cleanup();
  }
}
