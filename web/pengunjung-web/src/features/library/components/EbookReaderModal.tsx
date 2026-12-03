import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  EyeOff,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  RefreshCw,
  ScrollText,
  SlidersHorizontal,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PurchasedBookAccess } from '../../../types/order.types';
import { orderService } from '../../../services/order.service';
import {
  Badge,
  SimulationBadge,
} from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import { PdfPageCanvas, type ReaderTheme } from './PdfPageCanvas';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface EbookReaderModalProps {
  item: PurchasedBookAccess | null;
  onClose: () => void;
}

type ReadingLayout = 'scroll' | 'single';
type FitMode = 'fit-width' | 'fit-page' | 'custom';
type ReaderLoadStatus =
  | 'idle'
  | 'requesting-url'
  | 'downloading'
  | 'parsing'
  | 'ready'
  | 'error';

interface PageDimension {
  width: number;
  height: number;
}

const DEFAULT_PAGE_RATIO: PageDimension = { width: 595, height: 842 };
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getFullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

async function requestElementFullscreen(el: HTMLElement): Promise<boolean> {
  const target = el as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (typeof target.requestFullscreen === 'function') {
      await target.requestFullscreen();
      return true;
    }
    if (typeof target.webkitRequestFullscreen === 'function') {
      await target.webkitRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function exitDocumentFullscreen(): Promise<void> {
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  try {
    if (typeof document.exitFullscreen === 'function') {
      await document.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit errors if browser already left fullscreen
  }
}

async function fetchPdfBytesWithProgress(
  url: string,
  signal: AbortSignal,
  onProgress: (percent: number | null) => void,
): Promise<Uint8Array> {
  const response = await fetch(url, {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP_${response.status}`);
  }

  const contentLengthHeader = response.headers.get('content-length');
  const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : 0;

  if (!response.body || !Number.isFinite(totalBytes) || totalBytes <= 0) {
    onProgress(null);
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress(Math.min(99, Math.round((loaded / totalBytes) * 100)));
    }
  }

  const combined = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  onProgress(100);
  return combined;
}

export function EbookReaderModal({ item, onClose }: EbookReaderModalProps) {
  if (!item) return null;
  return <EbookReaderWorkspace key={item.id} item={item} onClose={onClose} />;
}

interface EbookReaderWorkspaceProps {
  item: PurchasedBookAccess;
  onClose: () => void;
}

function EbookReaderWorkspace({ item, onClose }: EbookReaderWorkspaceProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const pageElementsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const didSwipeRef = useRef<boolean>(false);
  const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);

  const [loadStatus, setLoadStatus] = useState<ReaderLoadStatus>(
    item.isSimulation ? 'ready' : 'requesting-url',
  );
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [expiresIn, setExpiresIn] = useState<number>(300);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageDimensions, setPageDimensions] = useState<PageDimension[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInputValue, setPageInputValue] = useState<string>('1');
  const [visiblePages, setVisiblePages] = useState<Set<number>>(() => new Set([1, 2, 3]));

  const [layoutMode, setLayoutMode] = useState<ReadingLayout>('scroll');
  const [fitMode, setFitMode] = useState<FitMode>('fit-width');
  const [zoomFactor, setZoomFactor] = useState<number>(1);
  const [theme, setTheme] = useState<ReaderTheme>('paper');
  const [darkInvertPage, setDarkInvertPage] = useState<boolean>(true);
  const [simFontScale, setSimFontScale] = useState<number>(1);

  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [isChromeHidden, setIsChromeHidden] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight - 116 : 640,
  }));

  const isLiveBook = !item.isSimulation;

  // Lock background page scroll and restore opener focus on unmount
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const openerElement = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      if (getFullscreenElement()) {
        void exitDocumentFullscreen();
      }
      if (openerElement && typeof openerElement.focus === 'function') {
        openerElement.focus();
      }
    };
  }, []);

  // Keep native Fullscreen API state synchronized
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(getFullscreenElement()));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Measure reading stage dynamically on resize / orientation change / fullscreen toggle
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const updateSize = () => {
      setStageSize({
        width: stageEl.clientWidth,
        height: stageEl.clientHeight,
      });
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        updateSize();
      });
      observer.observe(stageEl);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [isChromeHidden, isNativeFullscreen]);

  // Fetch signed URL + load PDF document via PDF.js (works across desktop, Android Chrome, iOS Safari)
  useEffect(() => {
    if (!isLiveBook) return;

    let active = true;
    const abortController = new AbortController();

    async function loadPdfDocument() {
      setLoadStatus('requesting-url');
      setDownloadProgress(null);
      setErrorMessage('');

      if (loadingTaskRef.current) {
        try {
          await loadingTaskRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        loadingTaskRef.current = null;
      }
      if (pdfDocRef.current) {
        try {
          await pdfDocRef.current.cleanup();
        } catch {
          // Ignore cleanup errors
        }
        pdfDocRef.current = null;
        if (active) {
          setPdfDoc(null);
          setNumPages(0);
          setPageDimensions([]);
        }
      }

      try {
        const result = await orderService.getSignedAccessUrl(item.bookId);
        if (!active) return;

        if (!result?.signedUrl) {
          setErrorMessage(
            'Signed URL PDF tidak tersedia. Pastikan sesi pelanggan aktif dan hak akses e-book belum dicabut.',
          );
          setLoadStatus('error');
          return;
        }

        setExpiresIn(result.expiresIn);
        setLoadStatus('downloading');

        const pdfBytes = await fetchPdfBytesWithProgress(
          result.signedUrl,
          abortController.signal,
          (pct) => {
            if (active) setDownloadProgress(pct);
          },
        );
        if (!active) return;

        setLoadStatus('parsing');

        const loadingTask = pdfjsLib.getDocument({
          data: pdfBytes,
        });
        loadingTaskRef.current = loadingTask;

        const loadedDoc = await loadingTask.promise;
        if (!active) {
          await loadingTask.destroy();
          return;
        }

        const firstPage = await loadedDoc.getPage(1);
        const firstViewport = firstPage.getViewport({ scale: 1 });
        const fallbackDim: PageDimension = {
          width: firstViewport.width || DEFAULT_PAGE_RATIO.width,
          height: firstViewport.height || DEFAULT_PAGE_RATIO.height,
        };

        const initialDims: PageDimension[] = Array.from(
          { length: loadedDoc.numPages },
          () => fallbackDim,
        );

        pdfDocRef.current = loadedDoc;
        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setPageDimensions(initialDims);
        setCurrentPage(1);
        setPageInputValue('1');
        setVisiblePages(new Set([1, 2, 3].filter((p) => p <= loadedDoc.numPages)));
        setLoadStatus('ready');

        // Read actual per-page dimensions in background for mixed portrait/landscape PDFs
        if (loadedDoc.numPages > 1) {
          const sampleLimit = Math.min(loadedDoc.numPages, 60);
          const updatedDims = [...initialDims];
          let changed = false;
          for (let p = 2; p <= sampleLimit; p += 1) {
            if (!active) break;
            try {
              const pg = await loadedDoc.getPage(p);
              const vp = pg.getViewport({ scale: 1 });
              if (
                Math.abs(vp.width - fallbackDim.width) > 2 ||
                Math.abs(vp.height - fallbackDim.height) > 2
              ) {
                updatedDims[p - 1] = { width: vp.width, height: vp.height };
                changed = true;
              }
            } catch {
              break;
            }
          }
          if (active && changed) {
            setPageDimensions(updatedDims);
          }
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErrorMessage(
          'Gagal memuat berkas PDF e-book dari penyimpanan privat. Periksa koneksi lalu coba muat ulang.',
        );
        setLoadStatus('error');
      }
    }

    void loadPdfDocument();

    return () => {
      active = false;
      abortController.abort();
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy();
        loadingTaskRef.current = null;
      }
      if (pdfDocRef.current) {
        void pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
    };
  }, [isLiveBook, item.bookId, reloadNonce]);

  const registerPageElement = useCallback(
    (pageNumber: number, el: HTMLDivElement | null) => {
      if (el) {
        pageElementsRef.current.set(pageNumber, el);
      } else {
        pageElementsRef.current.delete(pageNumber);
      }
    },
    [],
  );

  // Track visible pages and active page number while scrolling vertically
  useEffect(() => {
    if (layoutMode !== 'scroll' || !pdfDoc || numPages === 0) return;
    const stageEl = stageRef.current;
    if (!stageEl || typeof IntersectionObserver === 'undefined') return;

    const ratios = new Map<number, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const pageAttr = entry.target.getAttribute('data-page-number');
          if (!pageAttr) continue;
          const pNum = Number(pageAttr);
          if (entry.isIntersecting) {
            ratios.set(pNum, entry.intersectionRatio);
          } else {
            ratios.delete(pNum);
          }
        }

        let bestPage = 0;
        let bestRatio = -1;
        ratios.forEach((ratio, pNum) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestPage = pNum;
          }
        });

        if (bestPage > 0) {
          setCurrentPage(bestPage);
          setPageInputValue(String(bestPage));

          const buffered = new Set<number>();
          for (let offset = -2; offset <= 2; offset += 1) {
            const candidate = bestPage + offset;
            if (candidate >= 1 && candidate <= numPages) {
              buffered.add(candidate);
            }
          }
          setVisiblePages(buffered);
        }
      },
      {
        root: stageEl,
        rootMargin: '240px 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    pageElementsRef.current.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [layoutMode, pdfDoc, numPages, fitMode, zoomFactor]);

  const goToPage = useCallback(
    (targetPage: number, smooth = true) => {
      if (numPages <= 0) return;
      const clamped = clamp(Math.round(targetPage), 1, numPages);
      setCurrentPage(clamped);
      setPageInputValue(String(clamped));

      const buffered = new Set<number>();
      for (let offset = -2; offset <= 2; offset += 1) {
        const candidate = clamped + offset;
        if (candidate >= 1 && candidate <= numPages) {
          buffered.add(candidate);
        }
      }
      setVisiblePages(buffered);

      if (layoutMode === 'scroll') {
        const targetEl = pageElementsRef.current.get(clamped);
        if (targetEl) {
          targetEl.scrollIntoView({
            behavior: smooth ? 'smooth' : 'auto',
            block: 'start',
          });
        }
      } else if (stageRef.current) {
        stageRef.current.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    },
    [layoutMode, numPages],
  );

  const handleToggleFullscreen = useCallback(async () => {
    if (getFullscreenElement()) {
      await exitDocumentFullscreen();
      return;
    }

    const rootEl = rootRef.current;
    if (rootEl) {
      const entered = await requestElementFullscreen(rootEl);
      if (entered) return;
    }

    // Fallback (e.g. iOS Safari where div requestFullscreen is unavailable): toggle Focus Mode
    setIsChromeHidden((prev) => !prev);
  }, []);

  const handleZoomIn = useCallback(() => {
    if (!isLiveBook) {
      setSimFontScale((prev) => clamp(Number((prev + 0.1).toFixed(2)), 0.85, 1.5));
      return;
    }
    setFitMode('custom');
    setZoomFactor((prev) => clamp(Number((prev + ZOOM_STEP).toFixed(2)), MIN_ZOOM, MAX_ZOOM));
  }, [isLiveBook]);

  const handleZoomOut = useCallback(() => {
    if (!isLiveBook) {
      setSimFontScale((prev) => clamp(Number((prev - 0.1).toFixed(2)), 0.85, 1.5));
      return;
    }
    setFitMode('custom');
    setZoomFactor((prev) => clamp(Number((prev - ZOOM_STEP).toFixed(2)), MIN_ZOOM, MAX_ZOOM));
  }, [isLiveBook]);

  const handleResetFit = useCallback(
    (nextFit: 'fit-width' | 'fit-page') => {
      if (!isLiveBook) {
        setSimFontScale(1);
        return;
      }
      setFitMode(nextFit);
      setZoomFactor(1);
    },
    [isLiveBook],
  );

  // Keyboard shortcuts: Escape, Arrows, PageUp/Down, +/-, F (fullscreen), H (hide chrome)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const activeTag = (event.target as HTMLElement | null)?.tagName;
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (event.key === 'Escape') {
        if (isSettingsOpen) {
          event.preventDefault();
          setIsSettingsOpen(false);
          return;
        }
        if (getFullscreenElement()) {
          return; // Let browser exit native fullscreen first
        }
        event.preventDefault();
        onClose();
        return;
      }

      if (isTyping) return;

      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        if (isLiveBook && numPages > 0) {
          event.preventDefault();
          goToPage(currentPage + 1);
        }
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        if (isLiveBook && numPages > 0) {
          event.preventDefault();
          goToPage(currentPage - 1);
        }
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        handleZoomIn();
      } else if (event.key === '-') {
        event.preventDefault();
        handleZoomOut();
      } else if (event.key === '0') {
        event.preventDefault();
        handleResetFit('fit-width');
      } else if (event.key.toLowerCase() === 'f') {
        event.preventDefault();
        void handleToggleFullscreen();
      } else if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        setIsChromeHidden((prev) => !prev);
        setIsSettingsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentPage,
    goToPage,
    handleResetFit,
    handleToggleFullscreen,
    handleZoomIn,
    handleZoomOut,
    isLiveBook,
    isSettingsOpen,
    numPages,
    onClose,
  ]);

  // Compute responsive page dimensions for every page based on stage width/height and fit mode
  const computedPageSizes = useMemo(() => {
    const isPhone = stageSize.width < 640;
    const horizontalPadding = isPhone ? 16 : 48;
    const verticalPadding = isPhone ? 24 : 36;
    const availW = Math.max(240, stageSize.width - horizontalPadding);
    const availH = Math.max(280, stageSize.height - verticalPadding);

    // On large desktops, keep default Fit Width readable (like Google Books ~920px max column)
    const fitWidthTarget = isPhone ? availW : Math.min(availW, 920);

    return pageDimensions.map((dim) => {
      const aspect = dim.height / dim.width;
      if (fitMode === 'fit-page') {
        const widthFromHeight = availH / aspect;
        const width = Math.min(availW, widthFromHeight);
        return { width, height: width * aspect };
      }

      const baseWidth = fitWidthTarget;
      const scaledWidth =
        fitMode === 'custom' ? baseWidth * zoomFactor : baseWidth;
      return {
        width: scaledWidth,
        height: scaledWidth * aspect,
      };
    });
  }, [fitMode, pageDimensions, stageSize.height, stageSize.width, zoomFactor]);

  // Touch swipe navigation in Single-Page mode (only when not zoomed past screen width)
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || event.changedTouches.length !== 1) return;
    if (layoutMode !== 'single' || !isLiveBook || numPages <= 1) return;
    if (fitMode === 'custom' && zoomFactor > 1.05) return;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.time;

    if (elapsed < 600 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && currentPage < numPages) {
        didSwipeRef.current = true;
        goToPage(currentPage + 1, false);
      } else if (dx > 0 && currentPage > 1) {
        didSwipeRef.current = true;
        goToPage(currentPage - 1, false);
      }
    }
  };

  const handleStageTap = (event: React.MouseEvent<HTMLDivElement>) => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (isSettingsOpen) {
      setIsSettingsOpen(false);
      return;
    }
    const target = event.target as HTMLElement;
    if (target.closest('button, input, a, label, [data-reader-interactive="true"]')) {
      return;
    }
    if (loadStatus === 'ready') {
      setIsChromeHidden((prev) => !prev);
    }
  };

  const displayZoomPercent = isLiveBook
    ? fitMode === 'custom'
      ? `${Math.round(zoomFactor * 100)}%`
      : fitMode === 'fit-page'
        ? 'Pas Layar'
        : 'Pas Lebar'
    : `${Math.round(simFontScale * 100)}%`;

  const progressPercent =
    numPages > 0 ? Math.round((currentPage / numPages) * 100) : 0;

  const readerOverlay = (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Pembaca E-Book ${item.title}`}
      className={`nb-reader-root nb-reader-theme--${theme} ${
        isChromeHidden ? 'nb-reader-root--focus' : ''
      }`.trim()}
    >
      {/* Top Bar */}
      <header
        aria-hidden={isChromeHidden || undefined}
        className={`nb-reader-topbar ${
          isChromeHidden ? 'nb-reader-topbar--hidden' : ''
        }`.trim()}
      >
        <div className="nb-reader-topbar-left">
          <button
            ref={closeBtnRef}
            type="button"
            className="nb-reader-icon-btn nb-reader-back-btn"
            onClick={onClose}
            aria-label="Kembali ke Pustaka Digital"
          >
            <ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />
            <span className="nb-reader-btn-label">Pustaka</span>
          </button>

          <div className="nb-reader-title-wrap">
            <h2 className="nb-reader-title" title={item.title}>
              {item.title}
            </h2>
            <div className="nb-reader-subtitle-row">
              <span className="nb-reader-author">{item.author}</span>
              {item.isSimulation ? (
                <span className="nb-reader-mini-tag nb-reader-mini-tag--sim">
                  DATA SIMULASI
                </span>
              ) : (
                <span className="nb-reader-mini-tag">
                  <Lock size={11} strokeWidth={2.5} aria-hidden="true" />
                  <span>Privat</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="nb-reader-topbar-actions">
          {isLiveBook && (
            <div className="nb-reader-desktop-controls">
              <button
                type="button"
                className={`nb-reader-icon-btn ${
                  layoutMode === 'scroll' ? 'is-active' : ''
                }`.trim()}
                onClick={() => setLayoutMode('scroll')}
                aria-label="Mode gulir vertikal"
                aria-pressed={layoutMode === 'scroll'}
                title="Mode Gulir Vertikal"
              >
                <ScrollText size={18} strokeWidth={2.25} aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`nb-reader-icon-btn ${
                  layoutMode === 'single' ? 'is-active' : ''
                }`.trim()}
                onClick={() => setLayoutMode('single')}
                aria-label="Mode baca per halaman"
                aria-pressed={layoutMode === 'single'}
                title="Mode Per Halaman"
              >
                <Columns2 size={18} strokeWidth={2.25} aria-hidden="true" />
              </button>

              <span className="nb-reader-divider" aria-hidden="true" />

              <button
                type="button"
                className="nb-reader-icon-btn"
                onClick={handleZoomOut}
                disabled={fitMode === 'custom' && zoomFactor <= MIN_ZOOM}
                aria-label="Perkecil tampilan"
                title="Perkecil (-)"
              >
                <ZoomOut size={18} strokeWidth={2.25} aria-hidden="true" />
              </button>

              <span className="nb-reader-zoom-readout nb-mono" aria-live="polite">
                {displayZoomPercent}
              </span>

              <button
                type="button"
                className="nb-reader-icon-btn"
                onClick={handleZoomIn}
                disabled={fitMode === 'custom' && zoomFactor >= MAX_ZOOM}
                aria-label="Perbesar tampilan"
                title="Perbesar (+)"
              >
                <ZoomIn size={18} strokeWidth={2.25} aria-hidden="true" />
              </button>
            </div>
          )}

          <button
            type="button"
            className={`nb-reader-icon-btn ${isSettingsOpen ? 'is-active' : ''}`.trim()}
            onClick={() => setIsSettingsOpen((prev) => !prev)}
            aria-label="Pengaturan tampilan baca"
            aria-expanded={isSettingsOpen}
            title="Pengaturan Tampilan"
          >
            <SlidersHorizontal size={18} strokeWidth={2.25} aria-hidden="true" />
            <span className="nb-reader-btn-label">Tampilan</span>
          </button>

          <button
            type="button"
            className="nb-reader-icon-btn nb-reader-focus-desktop-btn"
            onClick={() => {
              setIsChromeHidden(true);
              setIsSettingsOpen(false);
            }}
            aria-label="Sembunyikan bilah alat untuk membaca fokus"
            title="Mode Fokus (H)"
          >
            <EyeOff size={18} strokeWidth={2.25} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`nb-reader-icon-btn ${
              isNativeFullscreen ? 'is-active' : ''
            }`.trim()}
            onClick={() => void handleToggleFullscreen()}
            aria-label={
              isNativeFullscreen
                ? 'Keluar dari layar penuh'
                : 'Masuk mode layar penuh'
            }
            title={isNativeFullscreen ? 'Keluar Layar Penuh (F)' : 'Layar Penuh (F)'}
          >
            {isNativeFullscreen ? (
              <Minimize2 size={18} strokeWidth={2.25} aria-hidden="true" />
            ) : (
              <Maximize2 size={18} strokeWidth={2.25} aria-hidden="true" />
            )}
            <span className="nb-reader-btn-label">
              {isNativeFullscreen ? 'Keluar' : 'Layar Penuh'}
            </span>
          </button>
        </div>
      </header>

      {/* Settings Popover */}
      {isSettingsOpen && !isChromeHidden && (
        <aside
          className="nb-reader-settings-popover"
          aria-label="Pengaturan pembaca e-book"
          data-reader-interactive="true"
        >
          <div className="nb-reader-settings-header">
            <span className="nb-label">Pengaturan Baca</span>
            <button
              type="button"
              className="nb-reader-icon-btn nb-reader-icon-btn--compact"
              onClick={() => setIsSettingsOpen(false)}
              aria-label="Tutup pengaturan baca"
            >
              <X size={16} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>

          <div className="nb-reader-settings-group">
            <span className="nb-reader-settings-label">Tema Permukaan</span>
            <div className="nb-reader-segment-3">
              <button
                type="button"
                className={`nb-reader-seg-btn ${theme === 'paper' ? 'is-active' : ''}`.trim()}
                onClick={() => setTheme('paper')}
                aria-pressed={theme === 'paper'}
              >
                <Sun size={15} strokeWidth={2.25} aria-hidden="true" />
                <span>Kertas</span>
              </button>
              <button
                type="button"
                className={`nb-reader-seg-btn ${theme === 'sepia' ? 'is-active' : ''}`.trim()}
                onClick={() => setTheme('sepia')}
                aria-pressed={theme === 'sepia'}
              >
                <BookOpen size={15} strokeWidth={2.25} aria-hidden="true" />
                <span>Sepia</span>
              </button>
              <button
                type="button"
                className={`nb-reader-seg-btn ${theme === 'dark' ? 'is-active' : ''}`.trim()}
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
              >
                <Moon size={15} strokeWidth={2.25} aria-hidden="true" />
                <span>Gelap</span>
              </button>
            </div>
          </div>

          {theme === 'dark' && isLiveBook && (
            <div className="nb-reader-settings-group">
              <label className="nb-reader-toggle-row">
                <input
                  type="checkbox"
                  checked={darkInvertPage}
                  onChange={(e) => setDarkInvertPage(e.target.checked)}
                />
                <span>Mode Malam Halaman PDF (kurangi silau putih)</span>
              </label>
            </div>
          )}

          {isLiveBook ? (
            <>
              <div className="nb-reader-settings-group">
                <span className="nb-reader-settings-label">Tata Letak Halaman</span>
                <div className="nb-reader-segment-2">
                  <button
                    type="button"
                    className={`nb-reader-seg-btn ${
                      layoutMode === 'scroll' ? 'is-active' : ''
                    }`.trim()}
                    onClick={() => setLayoutMode('scroll')}
                    aria-pressed={layoutMode === 'scroll'}
                  >
                    <ScrollText size={15} strokeWidth={2.25} aria-hidden="true" />
                    <span>Gulir Vertikal</span>
                  </button>
                  <button
                    type="button"
                    className={`nb-reader-seg-btn ${
                      layoutMode === 'single' ? 'is-active' : ''
                    }`.trim()}
                    onClick={() => setLayoutMode('single')}
                    aria-pressed={layoutMode === 'single'}
                  >
                    <Columns2 size={15} strokeWidth={2.25} aria-hidden="true" />
                    <span>Per Halaman</span>
                  </button>
                </div>
              </div>

              <div className="nb-reader-settings-group">
                <span className="nb-reader-settings-label">Ukuran &amp; Perbesaran</span>
                <div className="nb-reader-zoom-controls-row">
                  <button
                    type="button"
                    className="nb-reader-seg-btn"
                    onClick={handleZoomOut}
                    disabled={fitMode === 'custom' && zoomFactor <= MIN_ZOOM}
                    aria-label="Perkecil halaman"
                  >
                    <ZoomOut size={16} strokeWidth={2.25} aria-hidden="true" />
                  </button>
                  <span className="nb-mono nb-reader-zoom-pill">
                    {displayZoomPercent}
                  </span>
                  <button
                    type="button"
                    className="nb-reader-seg-btn"
                    onClick={handleZoomIn}
                    disabled={fitMode === 'custom' && zoomFactor >= MAX_ZOOM}
                    aria-label="Perbesar halaman"
                  >
                    <ZoomIn size={16} strokeWidth={2.25} aria-hidden="true" />
                  </button>
                </div>
                <div className="nb-reader-segment-2" style={{ marginTop: '8px' }}>
                  <button
                    type="button"
                    className={`nb-reader-seg-btn ${
                      fitMode === 'fit-width' ? 'is-active' : ''
                    }`.trim()}
                    onClick={() => handleResetFit('fit-width')}
                    aria-pressed={fitMode === 'fit-width'}
                  >
                    Pas Lebar
                  </button>
                  <button
                    type="button"
                    className={`nb-reader-seg-btn ${
                      fitMode === 'fit-page' ? 'is-active' : ''
                    }`.trim()}
                    onClick={() => handleResetFit('fit-page')}
                    aria-pressed={fitMode === 'fit-page'}
                  >
                    Pas Layar
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="nb-reader-settings-group">
              <span className="nb-reader-settings-label">Ukuran Teks Pratinjau</span>
              <div className="nb-reader-zoom-controls-row">
                <button
                  type="button"
                  className="nb-reader-seg-btn"
                  onClick={handleZoomOut}
                  disabled={simFontScale <= 0.85}
                  aria-label="Perkecil ukuran teks"
                >
                  A-
                </button>
                <span className="nb-mono nb-reader-zoom-pill">
                  {displayZoomPercent}
                </span>
                <button
                  type="button"
                  className="nb-reader-seg-btn"
                  onClick={handleZoomIn}
                  disabled={simFontScale >= 1.5}
                  aria-label="Perbesar ukuran teks"
                >
                  A+
                </button>
              </div>
            </div>
          )}

          <div className="nb-reader-settings-group">
            <button
              type="button"
              className="nb-reader-seg-btn nb-reader-seg-btn--full"
              onClick={() => {
                setIsChromeHidden(true);
                setIsSettingsOpen(false);
              }}
            >
              <EyeOff size={15} strokeWidth={2.25} aria-hidden="true" />
              <span>Sembunyikan Bilah (Mode Fokus)</span>
            </button>
          </div>

          <div className="nb-reader-settings-meta">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {item.isSimulation ? (
                <SimulationBadge />
              ) : (
                <Badge
                  tone="blue"
                  icon={<Lock size={13} strokeWidth={2.25} aria-hidden="true" />}
                >
                  Signed URL ({expiresIn} dtk)
                </Badge>
              )}
            </div>

            {isLiveBook && (
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setIsSettingsOpen(false);
                  setReloadNonce((n) => n + 1);
                }}
                disabled={
                  loadStatus === 'requesting-url' ||
                  loadStatus === 'downloading' ||
                  loadStatus === 'parsing'
                }
                leftIcon={<RefreshCw size={15} strokeWidth={2.25} aria-hidden="true" />}
              >
                Perbarui Signed URL &amp; Muat Ulang
              </Button>
            )}
          </div>
        </aside>
      )}

      {/* Main Reading Stage */}
      <div
        ref={stageRef}
        className={`nb-reader-stage ${
          layoutMode === 'single' ? 'nb-reader-stage--single' : ''
        }`.trim()}
        onClick={handleStageTap}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {item.isSimulation ? (
          <article
            className="nb-reader-sim-sheet"
            style={{ fontSize: `${simFontScale}rem` }}
          >
            <div className="nb-reader-sim-header">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <SimulationBadge />
              </div>
              <p className="nb-mono nb-reader-sim-meta">
                {item.categoryName} | {item.orderNumber}
              </p>
              <h1 className="nb-reader-sim-title">{item.title}</h1>
              <p className="nb-reader-sim-author">Oleh {item.author}</p>
            </div>

            <div className="nb-reader-sim-body">
              <p>{item.previewExcerpt}</p>
              <div className="nb-reader-sim-notice">
                <p>
                  <strong>Mode DATA SIMULASI:</strong> Tampilan layar penuh ini
                  menunjukkan ruang baca e-book BUKU KITA. Saat backend terhubung
                  dengan sesi pelanggan resmi, pembaca ini memuat seluruh halaman
                  berkas PDF dari bucket privat Supabase melalui{' '}
                  <code>GET /api/v1/ebooks/:id/access-url</code> dan merendernya
                  langsung ke kanvas agar nyaman dibaca pada handphone maupun
                  desktop.
                </p>
              </div>
            </div>
          </article>
        ) : loadStatus === 'requesting-url' ||
          loadStatus === 'downloading' ||
          loadStatus === 'parsing' ? (
          <div className="nb-reader-state-box" data-reader-interactive="true">
            <Spinner
              label={
                loadStatus === 'requesting-url'
                  ? 'Meminta tautan baca sementara dari bucket privat...'
                  : loadStatus === 'downloading'
                    ? downloadProgress !== null
                      ? `Mengunduh berkas e-book PDF (${downloadProgress}%)...`
                      : 'Mengunduh berkas e-book PDF...'
                    : 'Menyiapkan halaman e-book untuk ditampilkan...'
              }
            />
            {loadStatus === 'downloading' && downloadProgress !== null && (
              <div
                className="nb-reader-progress-track"
                role="progressbar"
                aria-valuenow={downloadProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progres unduhan PDF"
              >
                <div
                  className="nb-reader-progress-fill"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
            )}
          </div>
        ) : loadStatus === 'error' ? (
          <div
            role="alert"
            className="nb-reader-error-box"
            data-reader-interactive="true"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={22} strokeWidth={2.5} aria-hidden="true" />
              <h3 className="nb-h3">Gagal Membuka Berkas PDF Privat</h3>
            </div>
            <p className="nb-body-sm">{errorMessage}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <Button
                variant="primary"
                onClick={() => setReloadNonce((n) => n + 1)}
                leftIcon={<RefreshCw size={16} strokeWidth={2.25} aria-hidden="true" />}
              >
                Coba Muat Ulang E-Book
              </Button>
              <Button variant="secondary" onClick={onClose}>
                Kembali ke Pustaka
              </Button>
            </div>
          </div>
        ) : pdfDoc && numPages > 0 ? (
          layoutMode === 'scroll' ? (
            <div className="nb-reader-pages-stack">
              {Array.from({ length: numPages }, (_, index) => {
                const pageNum = index + 1;
                const dims = computedPageSizes[index] ?? {
                  width: 340,
                  height: 480,
                };
                return (
                  <PdfPageCanvas
                    key={`${reloadNonce}-${pageNum}`}
                    pdfDoc={pdfDoc}
                    pageNumber={pageNum}
                    displayWidth={dims.width}
                    displayHeight={dims.height}
                    shouldRender={visiblePages.has(pageNum)}
                    theme={theme}
                    darkInvertPage={darkInvertPage}
                    onRegisterElement={registerPageElement}
                  />
                );
              })}
            </div>
          ) : (
            <div className="nb-reader-single-wrap">
              {numPages > 1 && (
                <button
                  type="button"
                  className="nb-reader-side-arrow nb-reader-side-arrow--prev"
                  onClick={() => goToPage(currentPage - 1, false)}
                  disabled={currentPage <= 1}
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft size={24} strokeWidth={2.5} aria-hidden="true" />
                </button>
              )}

              <PdfPageCanvas
                key={`${reloadNonce}-single-${currentPage}`}
                pdfDoc={pdfDoc}
                pageNumber={currentPage}
                displayWidth={
                  computedPageSizes[currentPage - 1]?.width ?? 340
                }
                displayHeight={
                  computedPageSizes[currentPage - 1]?.height ?? 480
                }
                shouldRender
                theme={theme}
                darkInvertPage={darkInvertPage}
              />

              {numPages > 1 && (
                <button
                  type="button"
                  className="nb-reader-side-arrow nb-reader-side-arrow--next"
                  onClick={() => goToPage(currentPage + 1, false)}
                  disabled={currentPage >= numPages}
                  aria-label="Halaman berikutnya"
                >
                  <ChevronRight size={24} strokeWidth={2.5} aria-hidden="true" />
                </button>
              )}
            </div>
          )
        ) : null}
      </div>

      {/* Floating Restore Button when Focus Mode hides toolbars */}
      {isChromeHidden && (
        <button
          type="button"
          className="nb-reader-restore-chrome-btn"
          onClick={() => setIsChromeHidden(false)}
          aria-label="Tampilkan bilah kontrol pembaca"
        >
          <Eye size={18} strokeWidth={2.25} aria-hidden="true" />
          <span>Kontrol</span>
        </button>
      )}

      {/* Bottom Scrubber Navigation Bar (Google Books style) */}
      {isLiveBook && loadStatus === 'ready' && numPages > 0 && (
        <footer
          aria-hidden={isChromeHidden || undefined}
          className={`nb-reader-bottombar ${
            isChromeHidden ? 'nb-reader-bottombar--hidden' : ''
          }`.trim()}
          data-reader-interactive="true"
        >
          <button
            type="button"
            className="nb-reader-icon-btn"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft size={20} strokeWidth={2.5} aria-hidden="true" />
          </button>

          <div className="nb-reader-scrubber-wrap">
            <input
              type="range"
              min={1}
              max={numPages}
              value={currentPage}
              onChange={(e) => goToPage(Number(e.target.value), false)}
              className="nb-reader-scrubber"
              aria-label="Geser untuk berpindah halaman e-book"
              aria-valuetext={`Halaman ${currentPage} dari ${numPages}`}
            />
          </div>

          <button
            type="button"
            className="nb-reader-icon-btn"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= numPages}
            aria-label="Halaman berikutnya"
          >
            <ChevronRight size={20} strokeWidth={2.5} aria-hidden="true" />
          </button>

          <form
            className="nb-reader-page-jump"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(pageInputValue);
              if (Number.isFinite(parsed) && parsed >= 1) {
                goToPage(parsed);
              } else {
                setPageInputValue(String(currentPage));
              }
            }}
          >
            <label htmlFor="nb-reader-page-input" className="nb-sr-only">
              Lompat ke halaman
            </label>
            <input
              id="nb-reader-page-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={numPages}
              value={pageInputValue}
              onChange={(e) => setPageInputValue(e.target.value)}
              onBlur={() => {
                const parsed = Number(pageInputValue);
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= numPages) {
                  if (parsed !== currentPage) {
                    goToPage(parsed);
                  }
                } else {
                  setPageInputValue(String(currentPage));
                }
              }}
              className="nb-reader-page-input nb-mono"
            />
            <span className="nb-mono nb-reader-page-total">/ {numPages}</span>
            <span className="nb-mono nb-reader-progress-pct">
              ({progressPercent}%)
            </span>
          </form>
        </footer>
      )}
    </div>
  );

  return createPortal(readerOverlay, document.body);
}
