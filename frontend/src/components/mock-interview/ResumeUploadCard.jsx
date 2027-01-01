import { Upload, Loader2, X, CheckCircle2 } from "lucide-react";

export function ResumeUploadCard({
  resume,
  fileInputRef,
  isParsingFile,
  onFileUpload,
  onClearResume,
}) {
  return (
    <div className="lg:col-span-3 rounded-xl border bg-card p-5 shadow-card flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold text-base text-foreground">
          1. Upload Your Resume
        </h2>
        {resume.fileName && (
          <span className="inline-flex items-center rounded-full bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-semibold gap-1">
            {resume.fileName}
            <button
              type="button"
              onClick={onClearResume}
              aria-label="Remove uploaded resume"
              className="ml-1 hover:text-destructive"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
      </div>

      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file) onFileUpload(file);
        }}
        className={`flex-1 min-h-[200px] border-2 border-dashed rounded-xl p-6 text-center cursor-pointer flex flex-col items-center justify-center transition-colors ${
          resume.fileName
            ? "border-emerald-500/50 bg-emerald-500/[0.03] hover:border-emerald-500/70"
            : "hover:border-primary/60 hover:bg-primary/[0.02]"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileUpload(file);
            e.target.value = "";
          }}
        />
        {isParsingFile ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
            <span className="text-xs font-medium">Reading resume...</span>
          </div>
        ) : resume.fileName ? (
          <div className="flex flex-col items-center gap-2">
            <div className="h-10 w-10 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-foreground">
              Resume Uploaded
            </p>
            <p className="text-xs text-muted-foreground max-w-full truncate px-2">
              {resume.fileName}
            </p>
            <button
              type="button"
              onClick={onClearResume}
              className="mt-1 inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-destructive hover:border-destructive/50 transition-colors"
            >
              <X className="h-3 w-3" /> Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-foreground">
              Upload Your Resume
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
