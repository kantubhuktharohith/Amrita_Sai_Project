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
} from "lucide-react";
import { toast } from "sonner";
import {
  DocxPageFrame,
  PdfPageCanvas,
} from "./document-reader/readerRenderers";
import {
  IMAGE_EXTS,
  OFFICE_EXTS,
  getExtension,
} from "@/lib/readerUtils";
import { useDocumentLoader } from "@/hooks/useDocumentLoader";
import {
  OfficeViewerFallback,
  PdfFailedFallback,
  PageGridModal,
} from "./document-reader/DocumentFallbackViews";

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

const CTRL_BTN =
  "p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition";
const MENU_ITEM =
  "w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-left";

export function InAppDocumentReader({
  url,
  title,
  fileName,
  fileType,
  onDownload,
  isFullscreen,
  onToggleFullscreen,
  fullHeight = false,
}) {
  const stageRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [bookMode, setBookMode] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );
  const [loadError, setLoadError] = useState(false);
  const [officeViewer, setOfficeViewer] = useState("office");
  const [showGrid, setShowGrid] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [stageSize, setStageSize] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1024,
    height: typeof window !== "undefined" ? window.innerHeight : 768,
  }));

  const isMobile = stageSize.width < 768;

  useEffect(() => {
    const el = stageRef.current;
    const updateSize = () => {
      const target = stageRef.current;
      setStageSize({
        width: target?.clientWidth || window.innerWidth,
        height: target?.clientHeight || window.innerHeight,
      });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    const observer =
      el && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateSize)
        : null;
    observer?.observe(el);
    return () => {
      window.removeEventListener("resize", updateSize);
      observer?.disconnect();
    };
  }, []);

  const normalizedFileType = (fileType || "").toLowerCase();
  const urlExt = getExtension(url, true);
  const fileNameExt = getExtension(fileName);
  const effectiveExt = urlExt || fileNameExt;
  const isPdf =
    normalizedFileType === "pdf" || urlExt === "pdf" || fileNameExt === "pdf";
  const isImage =
    !isPdf &&
    (normalizedFileType === "image" ||
      IMAGE_EXTS.includes(urlExt) ||
      IMAGE_EXTS.includes(fileNameExt));
  const isDocx =
    !isPdf &&
    !isImage &&
    (normalizedFileType === "docx" ||
      normalizedFileType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      urlExt === "docx" ||
      fileNameExt === "docx");
  const isOfficeDoc =
    !isPdf &&
    !isImage &&
    !isDocx &&
    (OFFICE_EXTS.includes(effectiveExt) ||
      OFFICE_EXTS.includes(normalizedFileType));

  const {
    pdfDoc,
    docxPages,
    docxStyles,
    numPages,
    loading,
    loadProgress,
    pdfFailed,
    docxFailed,
    resetKey,
  } = useDocumentLoader({ url, isImage, isDocx, isOfficeDoc });

  useEffect(() => {
    setLoadError(false);
    setCurrentPage(1);
    setZoom(1);
  }, [resetKey]);

  const isSpread = bookMode && !isMobile && numPages > 1;
  const step = isSpread ? 2 : 1;
  const perPageMaxWidth = isSpread
    ? Math.max(120, Math.floor((stageSize.width - 130) / 2))
    : Math.max(120, Math.floor(stageSize.width - (isMobile ? 32 : 120)));
  const perPageMaxHeight = Math.max(160, Math.floor(stageSize.height - 104));

  const goPrev = useCallback(
    () => setCurrentPage((p) => Math.max(1, p - step)),
    [step],
  );
  const goNext = useCallback(
    () => setCurrentPage((p) => (p + step <= numPages ? p + step : p)),
    [step, numPages],
  );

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
        return await navigator.share({ title, url: shareUrl });
      } catch {
        // fallback to copy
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

  const stageCls = `flex-1 min-h-0 w-full bg-[#f4f5f7] dark:bg-neutral-900 relative overflow-hidden ${fullHeight ? "" : "min-h-[78vh] rounded-2xl border border-border/80"}`;
  const barCls =
    "absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow-lg px-1 sm:px-1.5 py-1 gap-0.5 max-w-[95vw]";

  const commonControls = (
    <>
      <button
        type="button"
        onClick={onToggleFullscreen}
        className={CTRL_BTN}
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
        className={CTRL_BTN}
        title="Share"
        aria-label="Share"
      >
        <Share2 className="h-4 w-4" />
      </button>
    </>
  );

  if (isOfficeDoc || (isDocx && docxFailed)) {
    return (
      <OfficeViewerFallback
        url={url}
        title={title}
        stageCls={stageCls}
        barCls={barCls}
        ctrlBtnCls={CTRL_BTN}
        menuItemCls={MENU_ITEM}
        effectiveExt={effectiveExt}
        normalizedFileType={normalizedFileType}
        isDocx={isDocx}
        officeViewer={officeViewer}
        setOfficeViewer={setOfficeViewer}
        loadError={loadError}
        setLoadError={setLoadError}
        showMore={showMore}
        setShowMore={setShowMore}
        commonControls={commonControls}
        onDownload={onDownload}
      />
    );
  }

  if (pdfFailed) {
    return <PdfFailedFallback url={url} onDownload={onDownload} />;
  }

  const hasDocument = isDocx ? docxPages.length > 0 : Boolean(pdfDoc);
  const leftPage = currentPage;
  const rightPage =
    isSpread && currentPage + 1 <= numPages ? currentPage + 1 : null;
  const leftDocxPage = isDocx ? docxPages[leftPage - 1] : null;
  const rightDocxPage = isDocx && rightPage ? docxPages[rightPage - 1] : null;
  const arrowCls =
    "absolute top-1/2 -translate-y-1/2 h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-white/90 dark:bg-neutral-800/90 border border-neutral-200 dark:border-neutral-700 shadow-md flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-white hover:scale-105 transition disabled:opacity-30 disabled:pointer-events-none";

  return (
    <div
      ref={stageRef}
      className={`${stageCls} flex flex-col items-center justify-center select-none`}
    >
      {isDocx && docxStyles && (
        <style>{`${docxStyles}\n.docx-book-frame > section.docx-book-page { margin: 0 !important; box-shadow: none !important; }`}</style>
      )}

      {loading && (
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-xs font-medium">
            {loadProgress !== null
              ? `Loading book pages... ${loadProgress}%`
              : "Opening book pages..."}
          </span>
        </div>
      )}

      {!loading && hasDocument && (
        <>
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden px-3 sm:px-14 pt-3 pb-20">
            <div className="inline-flex items-stretch shadow-[0_12px_40px_rgba(0,0,0,0.14)] rounded-sm overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white">
              {isDocx ? (
                <>
                  {leftDocxPage && (
                    <DocxPageFrame
                      pageNode={leftDocxPage.node}
                      pageWidth={leftDocxPage.width}
                      pageHeight={leftDocxPage.height}
                      offsetY={leftDocxPage.offsetY}
                      scale={zoom}
                      maxWidth={perPageMaxWidth}
                      maxHeight={perPageMaxHeight}
                    />
                  )}
                  {rightDocxPage && (
                    <>
                      <div className="w-[2px] bg-gradient-to-r from-neutral-300 via-neutral-200 to-neutral-300 shrink-0" />
                      <DocxPageFrame
                        pageNode={rightDocxPage.node}
                        pageWidth={rightDocxPage.width}
                        pageHeight={rightDocxPage.height}
                        offsetY={rightDocxPage.offsetY}
                        scale={zoom}
                        maxWidth={perPageMaxWidth}
                        maxHeight={perPageMaxHeight}
                      />
                    </>
                  )}
                </>
              ) : (
                <>
                  <PdfPageCanvas
                    pdfDoc={pdfDoc}
                    pageNumber={leftPage}
                    scale={zoom}
                    maxWidth={perPageMaxWidth}
                    maxHeight={perPageMaxHeight}
                  />
                  {rightPage && (
                    <>
                      <div className="w-[2px] bg-gradient-to-r from-neutral-300 via-neutral-200 to-neutral-300 shrink-0" />
                      <PdfPageCanvas
                        pdfDoc={pdfDoc}
                        pageNumber={rightPage}
                        scale={zoom}
                        maxWidth={perPageMaxWidth}
                        maxHeight={perPageMaxHeight}
                      />
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={goPrev}
            disabled={currentPage <= 1}
            aria-label="Previous page"
            className={`${arrowCls} left-1.5 sm:left-4`}
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={
              currentPage + step > numPages &&
              (!isSpread || currentPage >= numPages)
            }
            aria-label="Next page"
            className={`${arrowCls} right-1.5 sm:right-4`}
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <div className={barCls}>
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
              className={CTRL_BTN}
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
              className={CTRL_BTN}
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
              className={CTRL_BTN}
              title="Zoom Out"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            {commonControls}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                className={CTRL_BTN}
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
                      className={MENU_ITEM}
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
                    className={MENU_ITEM}
                  >
                    <Download className="h-3.5 w-3.5" />{" "}
                    {isDocx ? "Download DOCX" : "Download PDF"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {showGrid && hasDocument && (
        <PageGridModal
          numPages={numPages}
          leftPage={leftPage}
          rightPage={rightPage}
          onJumpToPage={setCurrentPage}
          onClose={() => setShowGrid(false)}
        />
      )}
    </div>
  );
}
