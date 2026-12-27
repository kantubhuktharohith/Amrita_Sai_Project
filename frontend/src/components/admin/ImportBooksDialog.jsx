import { api } from "@/lib/api";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { CsvImportDialog } from "./CsvImportDialog";

const SAMPLE_CSV = [
  "S.No:,Accession number,Title,Author,Department",
  "1,001,ELECTRONIC DEVICES AND CIRCUITS,S.SALIVAHANAN,ECE",
  "2,002,ROBOTICS AND CONTROL,R.K.MITTAL,CSE",
  "3,003,EFFECTIVE TECHNICAL COMMUNICATION,M.ASHRAF RIZVI,SCI/HUM",
].join("\n");

export function ImportBooksDialog({ open, onOpenChange, onSuccess }) {
  return (
    <CsvImportDialog
      open={open}
      onOpenChange={onOpenChange}
      onSuccess={onSuccess}
      title="Import Library Books (Excel)"
      description={
        <>
          Upload an <strong>.xlsx</strong>, <strong>.xls</strong>, or{" "}
          <strong>.csv</strong> file with columns:{" "}
          <strong>S.No:</strong>, <strong>Accession number</strong>,{" "}
          <strong>Title</strong>, <strong>Author</strong>,{" "}
          <strong>Department</strong>.
        </>
      }
      sampleCsv={SAMPLE_CSV}
      templateFilename="college_books_template.csv"
      maxSizeMb={20}
      onImport={api.library.importCollegeBooks}
      successFallbackMessage="Books imported successfully!"
      closeOnFullSuccess={false}
      submitLabel="Import Books"
      getCancelLabel={() => "Close"}
      renderResult={(importResult) => (
        <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Imported {importResult.importedCount} book(s)
          </div>
          {importResult.skippedCount > 0 && (
            <div className="flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-4 w-4" />
              Skipped {importResult.skippedCount} row(s) missing accession number or title.
            </div>
          )}
        </div>
      )}
    />
  );
}
