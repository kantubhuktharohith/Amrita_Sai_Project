import { useState, useRef } from "react";
import { getGenericErrorMessage } from "@/lib/api";
import {
  Loader2,
  FileSpreadsheet,
  Upload,
  Download,
} from "lucide-react";
import { toast } from "sonner";

/**
 * Reusable Excel/CSV import modal shared across admin import dialogs.
 * Preserves per-dialog copy, template CSV, upload API, and result display.
 */
export function CsvImportDialog({
  open,
  onOpenChange,
  onSuccess,
  title,
  description,
  sampleCsv,
  templateFilename,
  maxSizeMb = 10,
  onImport,
  successFallbackMessage,
  closeOnFullSuccess = false,
  renderResult,
  submitLabel = "Upload & Import",
  submittingLabel,
  getCancelLabel = () => "Close",
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  const resetFileInput = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImportResult(null);
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([sampleCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", templateFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select an Excel (.xlsx, .xls) or CSV file.");
      return;
    }

    setUploading(true);
    setImportResult(null);
    try {
      const res = await onImport(selectedFile);
      setImportResult(res);
      toast.success(res.message || successFallbackMessage);
      onSuccess?.();
      if (!res.skippedCount) {
        resetFileInput();
        if (closeOnFullSuccess) {
          onOpenChange(false);
        }
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleClose = (nextOpen) => {
    if (!nextOpen) {
      resetFileInput();
      setImportResult(null);
    }
    onOpenChange(nextOpen);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur p-4"
      onClick={() => !uploading && handleClose(false)}
    >
      <div
        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col space-y-1.5 text-center sm:text-left mb-4">
          <h2 className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        <form onSubmit={handleUpload} className="space-y-4 py-1">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
            >
              <Download className="h-3.5 w-3.5" /> Download Sample Template
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/60 bg-muted/20 p-6 text-center transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {(selectedFile.size / 1024).toFixed(1)} KB — Click to change file
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Click to choose Excel or CSV file
                </p>
                <p className="text-xs text-muted-foreground">
                  Supports .xlsx, .xls, and .csv (max {maxSizeMb} MB)
                </p>
              </div>
            )}
          </div>

          {importResult && renderResult?.(importResult)}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-2">
            <button
              type="button"
              onClick={() => handleClose(false)}
              disabled={uploading}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 mt-2 sm:mt-0"
            >
              {getCancelLabel(importResult)}
            </button>
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {submittingLabel || submitLabel}
                </>
              ) : (
                submitLabel
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
