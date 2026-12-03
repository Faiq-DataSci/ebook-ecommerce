import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs';

export type ReaderTheme = 'paper' | 'sepia' | 'dark';

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  displayWidth: number;
  displayHeight: number;
  shouldRender: boolean;
  theme: ReaderTheme;
  darkInvertPage: boolean;
  onRegisterElement?: (pageNumber: number, el: HTMLDivElement | null) => void;
}

const MAX_CANVAS_SIDE_PX = 2400;

export function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  displayWidth,
  displayHeight,
  shouldRender,
  theme,
  darkInvertPage,
  onRegisterElement,
}: PdfPageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [renderStatus, setRenderStatus] = useState<'idle' | 'rendering' | 'done' | 'error'>('idle');

  useEffect(() => {
    onRegisterElement?.(pageNumber, containerRef.current);
    return () => {
      onRegisterElement?.(pageNumber, null);
    };
  }, [onRegisterElement, pageNumber]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!shouldRender || displayWidth <= 0 || displayHeight <= 0) {
      if (canvas.width !== 0 || canvas.height !== 0) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }

    let cancelled = false;
    let activeTask: RenderTask | null = null;

    async function renderPage() {
      const targetCanvas = canvasRef.current;
      if (!targetCanvas) return;

      setRenderStatus('rendering');

      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const cssScale = displayWidth / baseViewport.width;
        const rawDpr = Math.min(window.devicePixelRatio || 1, 2);

        // Cap backing buffer pixels to avoid mobile WebKit/Android canvas GPU memory exhaustion
        const maxScaleW = MAX_CANVAS_SIDE_PX / baseViewport.width;
        const maxScaleH = MAX_CANVAS_SIDE_PX / baseViewport.height;
        const renderScale = Math.min(cssScale * rawDpr, maxScaleW, maxScaleH);

        const renderViewport = page.getViewport({ scale: renderScale });
        const ctx = targetCanvas.getContext('2d', { alpha: false });
        if (!ctx || cancelled) return;

        targetCanvas.width = Math.max(1, Math.floor(renderViewport.width));
        targetCanvas.height = Math.max(1, Math.floor(renderViewport.height));
        targetCanvas.style.width = `${Math.round(displayWidth)}px`;
        targetCanvas.style.height = `${Math.round(displayHeight)}px`;

        activeTask = page.render({
          canvas: targetCanvas,
          canvasContext: ctx,
          viewport: renderViewport,
        });

        await activeTask.promise;
        if (!cancelled) {
          setRenderStatus('done');
        }
      } catch (err) {
        if (cancelled) return;
        const isCancelled =
          err instanceof Error &&
          (err.name === 'RenderingCancelledException' ||
            err.message.toLowerCase().includes('cancelled'));
        if (!isCancelled) {
          setRenderStatus('error');
        }
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      if (activeTask) {
        try {
          activeTask.cancel();
        } catch {
          // Ignore cancellation errors on teardown
        }
      }
    };
  }, [pdfDoc, pageNumber, displayWidth, displayHeight, shouldRender]);

  const pageFilterClass =
    theme === 'sepia'
      ? 'nb-reader-canvas--sepia'
      : theme === 'dark' && darkInvertPage
        ? 'nb-reader-canvas--dark-invert'
        : '';

  return (
    <div
      ref={containerRef}
      data-page-number={pageNumber}
      className="nb-reader-page-sheet"
      style={{
        width: `${Math.round(displayWidth)}px`,
        height: `${Math.round(displayHeight)}px`,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        className={`nb-reader-canvas ${pageFilterClass}`.trim()}
        aria-label={`Halaman ${pageNumber}`}
      />

      {renderStatus !== 'done' && (
        <div
          className="nb-reader-page-placeholder"
          aria-hidden={renderStatus === 'error' ? undefined : true}
        >
          <span className="nb-mono">
            {renderStatus === 'error'
              ? `Gagal merender halaman ${pageNumber}`
              : `Memuat halaman ${pageNumber}...`}
          </span>
        </div>
      )}

      <span className="nb-reader-page-tag nb-mono" aria-hidden="true">
        {pageNumber}
      </span>
    </div>
  );
}
