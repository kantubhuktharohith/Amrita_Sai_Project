import { useEffect, useRef, useState, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Share2,
  MoreHorizontal,
  Download,
  BookOpen,
  FileText,
  Loader2,
  X,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

if (typeof Promise.withResolvers === "undefined") {
  Promise.withResolvers = function () {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  scale,
  maxWidth,
  className = "",
}) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);

  useEffect(() => {
    if (
      !pdfDoc ||
      !pageNumber ||
      pageNumber < 1 ||
      pageNumber > pdfDoc.numPages
    ) {
      return;
    }

    let cancelled = false;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore cancel error
          }
        }

        const baseViewport = page.getViewport({ scale: 1 });
        const widthFit = maxWidth ? maxWidth / baseViewport.width : 1.5;
        const heightFit = 640 / baseViewport.height;
        const fitScale = Math.min(
          1.5,
          Math.max(0.35, Math.min(widthFit, heightFit)),
        );
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: fitScale * scale });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (err?.name !== "RenderingCancelledException") {
          console.warn("PDF page render error:", err);
        }
      }
    };

    render();
    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, scale, maxWidth]);

  return (
    <canvas
      ref={canvasRef}
      className={`block bg-white shadow-sm ${className}`}
    />
  );
}

export function InAppDocumentReader({
  url,
  title,
  fileType,
  onDownload,
  isFullscreen,
  onToggleFullscreen,
  fullHeight = false,
}) {
  const stageRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [bookMode, setBookMode] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );
  const [loading, setLoading] = useState(true);
  const [useGviewFallback, setUseGviewFallback] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [stageWidth, setStageWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1024,
  );
  const isMobile = stageWidth < 768;

  useEffect(() => {
    const updateWidth = () => {
      const w = stageRef.current?.clientWidth || window.innerWidth;
      setStageWidth(w);
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const fileUrlLower = (url || "").toLowerCase();
  const isImage =
    fileType === "image" ||
    ["png", "jpg", "jpeg", "webp", "gif"].some((ext) =>
      fileUrlLower.includes(`.${ext}`),
    );
  const isOfficeDoc = ["doc", "docx", "ppt", "pptx", "xls", "xlsx"].some(
    (ext) => fileUrlLower.includes(`.${ext}`),
  );

  useEffect(() => {
    if (!url || isImage || isOfficeDoc) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setUseGviewFallback(false);
    setLoadError(false);
    setPdfDoc(null);
    setCurrentPage(1);

    const loadPdf = async () => {
      try {
        let taskOptions = {
          cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || "5.4.149"}/cmaps/`,
          cMapPacked: true,
        };
        try {
          const response = await fetch(url);
          if (response.ok) {
            const buffer = await response.arrayBuffer();
            taskOptions = { ...taskOptions, data: buffer };
          } else {
            taskOptions = { ...taskOptions, url, withCredentials: false };
          }
        } catch {
          taskOptions = { ...taskOptions, url, withCredentials: false };
        }

        const doc = await pdfjsLib.getDocument(taskOptions).promise;
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        console.warn(
          "PDF.js failed, switching to Google Docs in-app viewer:",
          err,
        );
        if (!cancelled) {
          setUseGviewFallback(true);
          setLoading(false);
        }
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [url, isImage, isOfficeDoc]);

  const isSpread = bookMode && !isMobile && numPages > 1;
  const step = isSpread ? 2 : 1;

  // Max width per page so mobile fits 100% cleanly without horizontal overflow
  const perPageMaxWidth = isSpread
    ? Math.max(260, Math.floor((stageWidth - 130) / 2))
    : Math.max(260, Math.floor(stageWidth - (isMobile ? 32 : 120)));

  const goPrev = useCallback(() => {
    setCurrentPage((p) => Math.max(1, p - step));
  }, [step]);

  const goNext = useCallback(() => {
    setCurrentPage((p) => {
      const next = p + step;
      return next <= numPages ? next : p;
    });
  }, [step, numPages]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
        return;
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch {
        // user cancelled or unsupported; fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.info("Copy link from your browser address bar.");
    }
  };

  if (isImage) {
    return (
      <div className="flex-1 min-h-0 w-full bg-[#f4f5f7] dark:bg-neutral-900 flex items-center justify-center p-4 overflow-auto">
        <img
          src={url}
          alt={title}
          className="max-w-full max-h-full object-contain rounded-md shadow-md"
        />
      </div>
    );
  }

  // Use Google Docs Viewer for Office docs OR as PDF fallback (never raw PDF iframe, which triggers mobile download!)
  if (isOfficeDoc || useGviewFallback) {
    const gviewUrl = `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`;
    return (
      <div className="flex-1 min-h-0 w-full bg-white dark:bg-neutral-900 relative">
        {loadError ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-3">
            <AlertCircle className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Unable to preview this document inline.
            </p>
            <button
              type="button"
              onClick={() => onDownload?.()}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
            >
              Download PDF
            </button>
          </div>
        ) : (
          <iframe
            src={gviewUrl}
            title={title}
            onError={() => setLoadError(true)}
            className="w-full h-full border-0"
          />
        )}
      </div>
    );
  }

  const leftPage = currentPage;
  const rightPage =
    isSpread && currentPage + 1 <= numPages ? currentPage + 1 : null;

  return (
    <div
      ref={stageRef}
      className={`relative flex-1 min-h-0 w-full bg-[#f4f5f7] dark:bg-neutral-900 flex flex-col items-center justify-center overflow-hidden select-none ${
        fullHeight ? "" : "min-h-[78vh] rounded-2xl border border-border/80"
      }`}
    >
      {/* Loading State */}
      {loading && (
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-xs font-medium">Opening book pages...</span>
        </div>
      )}

      {/* Book Spread Canvas Area */}
      {!loading && pdfDoc && (
        <div className="relative w-full h-full flex items-center justify-center overflow-auto px-3 sm:px-14 pt-3 pb-20">
          <div className="inline-flex items-stretch shadow-[0_12px_40px_rgba(0,0,0,0.14)] rounded-sm overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white">
            <PdfPageCanvas
              pdfDoc={pdfDoc}
              pageNumber={leftPage}
              scale={zoom}
              maxWidth={perPageMaxWidth}
            />
            {rightPage && (
              <>
                <div className="w-[2px] bg-gradient-to-r from-neutral-300 via-neutral-200 to-neutral-300 shrink-0" />
                <PdfPageCanvas
                  pdfDoc={pdfDoc}
                  pageNumber={rightPage}
                  scale={zoom}
                  maxWidth={perPageMaxWidth}
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* Left Flip Arrow */}
      {!loading && pdfDoc && (
        <button
          type="button"
          onClick={goPrev}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="absolute left-1.5 sm:left-4 top-1/2 -translate-y-1/2 h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-white/90 dark:bg-neutral-800/90 border border-neutral-200 dark:border-neutral-700 shadow-md flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-white hover:scale-105 transition disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      )}

      {/* Right Flip Arrow */}
      {!loading && pdfDoc && (
        <button
          type="button"
          onClick={goNext}
          disabled={
            currentPage + step > numPages &&
            (!isSpread || currentPage >= numPages)
          }
          aria-label="Next page"
          className="absolute right-1.5 sm:right-4 top-1/2 -translate-y-1/2 h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-white/90 dark:bg-neutral-800/90 border border-neutral-200 dark:border-neutral-700 shadow-md flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-white hover:scale-105 transition disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      )}

      {/* Floating Bottom Control Bar */}
      {!loading && pdfDoc && (
        <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow-lg px-1 sm:px-1.5 py-1 gap-0.5 max-w-[95vw]">
          <button
            type="button"
            onClick={() => setShowGrid(true)}
            className="px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium bg-neutral-100 dark:bg-neutral-700/70 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700 transition tabular-nums whitespace-nowrap"
            title="View all pages"
          >
            {rightPage ? `${leftPage}-${rightPage}` : leftPage}/{numPages}
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className="p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
            title="Page Grid"
            aria-label="Toggle page grid"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))
            }
            className="p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
            title="Zoom In"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))
            }
            className="p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
            title="Zoom Out"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
            title="Share"
            aria-label="Share"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className="p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
              title="More options"
              aria-label="More options"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {showMore && (
              <div className="absolute bottom-11 right-0 w-48 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl p-1.5 text-xs space-y-1">
                {!isMobile && (
                  <button
                    type="button"
                    onClick={() => {
                      setBookMode((b) => !b);
                      setShowMore(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-left"
                  >
                    {bookMode ? (
                      <>
                        <FileText className="h-3.5 w-3.5" /> Single Page View
                      </>
                    ) : (
                      <>
                        <BookOpen className="h-3.5 w-3.5" /> 2-Page Book View
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowMore(false);
                    onDownload?.();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-left"
                >
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Page Grid Overlay */}
      {showGrid && pdfDoc && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[82vh] bg-white dark:bg-neutral-900 text-foreground rounded-2xl border shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <span className="text-sm font-semibold">
                Jump to Page ({numPages} pages)
              </span>
              <button
                type="button"
                onClick={() => setShowGrid(false)}
                className="p-1 rounded-md hover:bg-muted"
                aria-label="Close page grid"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {Array.from({ length: numPages }, (_, i) => i + 1).map(
                (pageNo) => {
                  const isActive =
                    pageNo === leftPage || (rightPage && pageNo === rightPage);
                  return (
                    <button
                      key={pageNo}
                      type="button"
                      onClick={() => {
                        setCurrentPage(pageNo);
                        setShowGrid(false);
                      }}
                      className={`py-2.5 rounded-lg border text-xs font-semibold transition ${
                        isActive
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card hover:bg-muted border-border"
                      }`}
                    >
                      Page {pageNo}
                    </button>
                  );
                },
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
