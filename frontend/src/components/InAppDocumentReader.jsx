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

const CTRL_BTN =
  "p-1.5 sm:p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition";
const MENU_ITEM =
  "w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-left";
const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp", "gif"];
const OFFICE_EXTS = ["doc", "ppt", "pptx", "xls", "xlsx"];

const getExtension = (raw, isUrl = false) => {
  if (!raw) return "";
  let target = String(raw).trim();
  if (isUrl) {
    try {
      target = new URL(target, window.location.origin).pathname.split("/").pop() || "";
    } catch {
      target = target.split(/[?#]/)[0];
    }
  }
  const dotIdx = target.lastIndexOf(".");
  return dotIdx !== -1 ? target.slice(dotIdx + 1).toLowerCase() : "";
};

const safeDestroy = (obj) => {
  try {
    Promise.resolve(obj?.destroy?.()).catch(() => {});
  } catch {
    // ignore destroy error
  }
};

const safeCancel = (task) => {
  try {
    task?.cancel?.();
  } catch {
    // ignore cancel error
  }
};

function PdfPageCanvas({ pdfDoc, pageNumber, scale, maxWidth, maxHeight, className = "" }) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [pageError, setPageError] = useState(false);

  useEffect(() => {
    if (!pdfDoc || !pageNumber || pageNumber < 1 || pageNumber > pdfDoc.numPages) return;
    let cancelled = false;
    setPageError(false);

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;
        safeCancel(renderTaskRef.current);

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(
          1.5,
          Math.max(
            0.05,
            Math.min(
              maxWidth ? maxWidth / baseViewport.width : 1.5,
              maxHeight ? maxHeight / baseViewport.height : 1.5,
            ),
          ),
        );
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: fitScale * scale });
        const canvas = canvasRef.current;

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
          if (!cancelled) setPageError(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      safeCancel(renderTaskRef.current);
    };
  }, [pdfDoc, pageNumber, scale, maxWidth, maxHeight]);

  if (pageError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-white text-neutral-500 p-6 min-h-[320px] min-w-[240px] gap-2 ${className}`}
      >
        <AlertCircle className="h-6 w-6" />
        <span className="text-xs text-center">Unable to render page {pageNumber}.</span>
      </div>
    );
  }
  return <canvas ref={canvasRef} className={`block bg-white shadow-sm ${className}`} />;
}

function DocxPageFrame({
  pageNode,
  pageWidth,
  pageHeight,
  offsetY = 0,
  scale,
  maxWidth,
  maxHeight,
}) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !pageNode) return;
    const cloned = pageNode.cloneNode(true);
    cloned.style.margin = "0";
    cloned.style.boxShadow = "none";
    host.replaceChildren(cloned);
    return () => host.replaceChildren();
  }, [pageNode]);

  const safeW = pageWidth || 794;
  const safeH = pageHeight || 1123;
  const fitScale = Math.min(maxWidth / safeW, maxHeight / safeH) * scale;

  return (
    <div
      className="bg-white overflow-hidden shrink-0"
      style={{
        width: Math.max(1, Math.floor(safeW * fitScale)),
        height: Math.max(1, Math.floor(safeH * fitScale)),
      }}
    >
      <div
        className="overflow-hidden"
        style={{
          width: safeW,
          height: safeH,
          transform: `scale(${fitScale})`,
          transformOrigin: "top left",
        }}
      >
        <div
          ref={hostRef}
          className="docx-book-frame text-black"
          style={{ width: safeW, transform: offsetY ? `translateY(-${offsetY}px)` : undefined }}
        />
      </div>
    </div>
  );
}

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
  const [pdfDoc, setPdfDoc] = useState(null);
  const [docxPages, setDocxPages] = useState([]);
  const [docxStyles, setDocxStyles] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [bookMode, setBookMode] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(null);
  const [pdfFailed, setPdfFailed] = useState(false);
  const [docxFailed, setDocxFailed] = useState(false);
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
      el && typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateSize) : null;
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
  const isPdf = normalizedFileType === "pdf" || urlExt === "pdf" || fileNameExt === "pdf";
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
    (OFFICE_EXTS.includes(effectiveExt) || OFFICE_EXTS.includes(normalizedFileType));

  // Load DOCX
  useEffect(() => {
    if (!url || !isDocx) return;
    let cancelled = false;
    const controller = new AbortController();
    const measureHost = document.createElement("div");
    Object.assign(measureHost.style, {
      position: "fixed",
      left: "-99999px",
      top: "0",
      visibility: "hidden",
      pointerEvents: "none",
    });
    document.body.appendChild(measureHost);

    setLoading(true);
    setLoadProgress(null);
    setDocxFailed(false);
    setLoadError(false);
    setDocxPages([]);
    setDocxStyles("");
    setPdfDoc(null);
    setNumPages(0);
    setCurrentPage(1);
    setZoom(1);

    (async () => {
      try {
        const [{ renderAsync }, res] = await Promise.all([
          import("docx-preview"),
          fetch(url, { signal: controller.signal }),
        ]);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const contentLength = Number(res.headers.get("content-length") || 0);
        let buffer;
        if (contentLength > 0 && res.body?.getReader) {
          const reader = res.body.getReader();
          const chunks = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.length;
            if (!cancelled)
              setLoadProgress(Math.min(99, Math.round((received / contentLength) * 100)));
          }
          const combined = new Uint8Array(received);
          let offset = 0;
          for (const chunk of chunks) {
            combined.set(chunk, offset);
            offset += chunk.length;
          }
          buffer = combined.buffer;
        } else {
          buffer = await res.arrayBuffer();
        }
        if (cancelled) return;

        const styleContainer = document.createElement("div");
        const bodyContainer = document.createElement("div");
        measureHost.append(styleContainer, bodyContainer);

        await renderAsync(buffer, bodyContainer, styleContainer, {
          className: "docx-book-page",
          inWrapper: false,
          breakPages: true,
          ignoreLastRenderedPageBreak: false,
          ignoreWidth: false,
          ignoreHeight: false,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
          useBase64URL: true,
        });
        if (cancelled) return;

        const cssText = Array.from(styleContainer.querySelectorAll("style"))
          .map((s) => s.textContent || "")
          .join("\n");
        const rawSections = Array.from(bodyContainer.querySelectorAll("section.docx-book-page"));
        const pages = [];

        for (const el of rawSections.length > 0 ? rawSections : [bodyContainer]) {
          const rect = el.getBoundingClientRect();
          const pageWidth = Math.max(Math.round(el.offsetWidth || rect.width || 794), 300);
          const rawHeight = Math.round(el.scrollHeight || el.offsetHeight || rect.height || 1123);
          const parsedMinHeight = parseFloat(window.getComputedStyle(el).minHeight || "0");
          const expectedH =
            parsedMinHeight >= pageWidth * 1.1 && parsedMinHeight <= pageWidth * 1.6
              ? Math.round(parsedMinHeight)
              : Math.round(pageWidth * 1.414);
          const clonedEl = el.cloneNode(true);

          if (rawHeight > expectedH * 1.15) {
            for (let i = 0; i < Math.ceil(rawHeight / expectedH); i++) {
              pages.push({
                node: clonedEl,
                width: pageWidth,
                height: expectedH,
                offsetY: i * expectedH,
              });
            }
          } else {
            pages.push({
              node: clonedEl,
              width: pageWidth,
              height: Math.max(rawHeight, 200),
              offsetY: 0,
            });
          }
        }

        setDocxStyles(cssText);
        setDocxPages(pages);
        setNumPages(pages.length);
        setLoading(false);
      } catch (err) {
        if (cancelled || err?.name === "AbortError") return;
        console.warn("DOCX book reader load failed:", err);
        toast.info("Book preview unavailable for this file. Opening viewer fallback.");
        setDocxFailed(true);
        setLoading(false);
      } finally {
        measureHost.remove();
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      measureHost.remove();
    };
  }, [url, isDocx]);

  // Load PDF (Range streaming)
  useEffect(() => {
    if (!url || isImage || isDocx || isOfficeDoc) {
      if (!isDocx) setLoading(false);
      return;
    }
    let cancelled = false;
    let loadingTask = null;
    let loadedDoc = null;
    setLoading(true);
    setLoadProgress(null);
    setPdfFailed(false);
    setDocxFailed(false);
    setLoadError(false);
    setPdfDoc(null);
    setDocxPages([]);
    setCurrentPage(1);
    setZoom(1);

    (async () => {
      try {
        const cdnBase = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || "6.5.438"}`;
        loadingTask = pdfjsLib.getDocument({
          url,
          withCredentials: false,
          rangeChunkSize: 1024 * 1024,
          disableAutoFetch: true,
          disableStream: false,
          cMapUrl: `${cdnBase}/cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `${cdnBase}/standard_fonts/`,
          wasmUrl: `${cdnBase}/wasm/`,
        });
        loadingTask.onProgress = ({ loaded, total }) => {
          if (!cancelled && total > 0)
            setLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
        };
        const doc = await loadingTask.promise;
        if (cancelled) return safeDestroy(doc);
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.warn("PDF.js streaming load failed:", err);
        setPdfFailed(true);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      safeDestroy(loadedDoc || loadingTask);
    };
  }, [url, isImage, isDocx, isOfficeDoc]);

  const isSpread = bookMode && !isMobile && numPages > 1;
  const step = isSpread ? 2 : 1;
  const perPageMaxWidth = isSpread
    ? Math.max(120, Math.floor((stageSize.width - 130) / 2))
    : Math.max(120, Math.floor(stageSize.width - (isMobile ? 32 : 120)));
  const perPageMaxHeight = Math.max(160, Math.floor(stageSize.height - 104));

  const goPrev = useCallback(() => setCurrentPage((p) => Math.max(1, p - step)), [step]);
  const goNext = useCallback(
    () => setCurrentPage((p) => (p + step <= numPages ? p + step : p)),
    [step, numPages],
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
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
        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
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

  // Office viewer fallback
  if (isOfficeDoc || (isDocx && docxFailed)) {
    const activeEmbedUrl =
      officeViewer === "office"
        ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`
        : `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`;
    const altViewerLabel =
      officeViewer === "office" ? "Switch to Google Viewer" : "Switch to Office Viewer";
    const downloadLabel = isDocx
      ? "Download DOCX"
      : effectiveExt === "doc" || normalizedFileType === "doc"
        ? "Download DOC"
        : "Download Document";
    const switchViewer = () => {
      setLoadError(false);
      setOfficeViewer((v) => (v === "office" ? "google" : "office"));
      setShowMore(false);
    };

    return (
      <div className={stageCls}>
        {loadError ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-4">
            <AlertCircle className="h-10 w-10 text-muted-foreground" />
            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-medium text-foreground">
                Unable to preview this document inline
              </p>
              <p className="text-xs text-muted-foreground">
                Try switching viewers, opening it in a new tab, or downloading it directly.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={switchViewer}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition"
              >
                {altViewerLabel}
              </button>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition"
              >
                Open in New Tab
              </a>
              <button
                type="button"
                onClick={() => onDownload?.()}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition"
              >
                {downloadLabel}
              </button>
            </div>
          </div>
        ) : (
          <iframe
            key={officeViewer}
            src={activeEmbedUrl}
            title={title}
            onError={() => setLoadError(true)}
            className="w-full h-full border-0 bg-white"
          />
        )}

        <div className={barCls}>
          <span className="px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium bg-neutral-100 dark:bg-neutral-700/70 rounded-md whitespace-nowrap uppercase">
            {effectiveExt || normalizedFileType || "DOC"}
          </span>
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
              <div className="absolute bottom-11 right-0 w-52 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl p-1.5 text-xs space-y-1">
                <button type="button" onClick={switchViewer} className={MENU_ITEM}>
                  <FileText className="h-3.5 w-3.5" /> {altViewerLabel}
                </button>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowMore(false)}
                  className={MENU_ITEM}
                >
                  <BookOpen className="h-3.5 w-3.5" /> Open in New Tab
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setShowMore(false);
                    onDownload?.();
                  }}
                  className={MENU_ITEM}
                >
                  <Download className="h-3.5 w-3.5" /> {downloadLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Fallback for PDFs that PDF.js could not load
  if (pdfFailed) {
    return (
      <div className="flex-1 min-h-0 w-full bg-[#f4f5f7] dark:bg-neutral-900 flex flex-col items-center justify-center p-6 text-center gap-4">
        <AlertCircle className="h-10 w-10 text-muted-foreground" />
        <div className="space-y-1 max-w-sm">
          <p className="text-sm font-medium text-foreground">Unable to render this PDF inline</p>
          <p className="text-xs text-muted-foreground">
            This file may be very large or use an unsupported encoding. You can open it directly in
            your browser or download it.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition"
          >
            Open in New Tab
          </a>
          <button
            type="button"
            onClick={() => onDownload?.()}
            className="px-4 py-2 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition"
          >
            Download PDF
          </button>
        </div>
      </div>
    );
  }

  const hasDocument = isDocx ? docxPages.length > 0 : Boolean(pdfDoc);
  const leftPage = currentPage;
  const rightPage = isSpread && currentPage + 1 <= numPages ? currentPage + 1 : null;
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
            disabled={currentPage + step > numPages && (!isSpread || currentPage >= numPages)}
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
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
              className={CTRL_BTN}
              title="Zoom In"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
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
                    <Download className="h-3.5 w-3.5" /> {isDocx ? "Download DOCX" : "Download PDF"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {showGrid && hasDocument && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[82vh] bg-white dark:bg-neutral-900 text-foreground rounded-2xl border shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <span className="text-sm font-semibold">Jump to Page ({numPages} pages)</span>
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
              {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNo) => {
                const isActive = pageNo === leftPage || (rightPage && pageNo === rightPage);
                return (
                  <button
                    key={pageNo}
                    type="button"
                    onClick={() => {
                      setCurrentPage(pageNo);
                      setShowGrid(false);
                    }}
                    className={`py-2.5 rounded-lg border text-xs font-semibold transition ${isActive ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted border-border"}`}
                  >
                    Page {pageNo}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
