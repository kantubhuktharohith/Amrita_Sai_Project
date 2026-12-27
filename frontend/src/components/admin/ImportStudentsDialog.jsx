import { api } from "@/lib/api";
import { Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { ALLOWED_COLLEGE_EMAIL_DOMAIN } from "@/lib/collegeEmail";
import { CsvImportDialog } from "./CsvImportDialog";

const SAMPLE_CSV = [
  "Email,Password",
  `student1@${ALLOWED_COLLEGE_EMAIL_DOMAIN},Pass@123`,
  `student2@${ALLOWED_COLLEGE_EMAIL_DOMAIN},Pass@456`,
].join("\n");

export function ImportStudentsDialog({ open, onOpenChange, onSuccess }) {
  return (
    <CsvImportDialog
      open={open}
      onOpenChange={onOpenChange}
      onSuccess={onSuccess}
      title="Import Students from Excel"
      description={
        <>
          Upload an <strong>.xlsx</strong>, <strong>.xls</strong>, or{" "}
          <strong>.csv</strong> file with columns: <strong>Email</strong>{" "}
          and <strong>Password</strong> (must end with @
          {ALLOWED_COLLEGE_EMAIL_DOMAIN}, password min 6 chars).
        </>
      }
      sampleCsv={SAMPLE_CSV}
      templateFilename="students_template.csv"
      maxSizeMb={10}
      onImport={api.admin.importStudents}
      successFallbackMessage="Students imported successfully!"
      closeOnFullSuccess={true}
      submitLabel={
        <>
          <Upload className="h-4 w-4" /> Upload & Import
        </>
      }
      submittingLabel=" Importing..."
      getCancelLabel={(importResult) => (importResult ? "Done" : "Cancel")}
      renderResult={(importResult) => (
        <div className="rounded-lg border bg-muted/30 p-3 space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Imported {importResult.importedCount} student(s)
          </div>
          {importResult.skippedCount > 0 && (
            <div className="space-y-1 text-amber-600 dark:text-amber-400">
              <div className="flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-4 w-4" />
                Skipped {importResult.skippedCount} row(s):
              </div>
              <ul className="list-disc pl-5 space-y-0.5 max-h-24 overflow-y-auto text-muted-foreground">
                {importResult.skippedReasons?.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    />
  );
}
