import {
  AlertCircle,
  BookOpen,
  Download,
  FileText,
  MoreHorizontal,
  X,
} from "lucide-react";

export function OfficeViewerFallback({
  url,
  title,
  stageCls,
  barCls,
  ctrlBtnCls,
  menuItemCls,
  effectiveExt,
  normalizedFileType,
  isDocx,
  officeViewer,
  setOfficeViewer,
  loadError,
  setLoadError,
  showMore,
  setShowMore,
  commonControls,
  onDownload,
}) {
  const activeEmbedUrl =
    officeViewer === "office"
      ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`
      : `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`;
  const altViewerLabel =
    officeViewer === "office"
      ? "Switch to Google Viewer"
      : "Switch to Office Viewer";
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
              Try switching viewers, opening it in a new tab, or downloading it
              directly.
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
            className={ctrlBtnCls}
            title="More options"
            aria-label="More options"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {showMore && (
            <div className="absolute bottom-11 right-0 w-52 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl p-1.5 text-xs space-y-1">
              <button
                type="button"
                onClick={switchViewer}
                className={menuItemCls}
              >
                <FileText className="h-3.5 w-3.5" /> {altViewerLabel}
              </button>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShowMore(false)}
                className={menuItemCls}
              >
                <BookOpen className="h-3.5 w-3.5" /> Open in New Tab
              </a>
              <button
                type="button"
                onClick={() => {
                  setShowMore(false);
                  onDownload?.();
                }}
                className={menuItemCls}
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

export function PdfFailedFallback({ url, onDownload }) {
  return (
    <div className="flex-1 min-h-0 w-full bg-[#f4f5f7] dark:bg-neutral-900 flex flex-col items-center justify-center p-6 text-center gap-4">
      <AlertCircle className="h-10 w-10 text-muted-foreground" />
      <div className="space-y-1 max-w-sm">
        <p className="text-sm font-medium text-foreground">
          Unable to render this PDF inline
        </p>
        <p className="text-xs text-muted-foreground">
          This file may be very large or use an unsupported encoding. You can
          open it directly in your browser or download it.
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

export function PageGridModal({
  numPages,
  leftPage,
  rightPage,
  onJumpToPage,
  onClose,
}) {
  return (
    <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[82vh] bg-white dark:bg-neutral-900 text-foreground rounded-2xl border shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="text-sm font-semibold">
            Jump to Page ({numPages} pages)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md hover:bg-muted"
            aria-label="Close page grid"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
          {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNo) => {
            const isActive =
              pageNo === leftPage || (rightPage && pageNo === rightPage);
            return (
              <button
                key={pageNo}
                type="button"
                onClick={() => {
                  onJumpToPage(pageNo);
                  onClose();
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
  );
}
