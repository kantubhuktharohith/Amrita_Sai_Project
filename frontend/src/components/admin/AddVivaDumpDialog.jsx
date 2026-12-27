import { useState, useMemo, useRef, useEffect } from "react";
import { api, getGenericErrorMessage } from "@/lib/api";
import { extractLinesFromPdf } from "@/lib/resumeParser";
import { BRANCH_PILLS, YEARS, SEMESTERS } from "@/data/academicConstants";
import { Loader2, Upload, FileText, X, CheckCircle2, Eye } from "lucide-react";
import { toast } from "sonner";

function parseVivaText(raw, department, subject, year = "All", semester = "All") {
  const text = String(raw || "").trim();
  if (!text) return [];

  const base = {
    subject: subject || "General Lab Viva",
    branch: department || "General / All Branches",
    year: year || "All",
    semester: semester || "All",
  };

  // 1. JSON array / object
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr
        .map((q) => ({
          branch: String(q?.branch || base.branch).trim(),
          subject: String(q?.subject || base.subject).trim(),
          year: String(q?.year || base.year).trim(),
          semester: String(q?.semester || base.semester).trim(),
          question: String(q?.question || "").trim(),
          answer: String(q?.answer || "").trim(),
          tip: String(q?.tip || "").trim(),
        }))
        .filter((q) => q.question && q.answer);
    } catch {
      return [];
    }
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  // 2. Pipe-delimited lines: Question | Answer | Subject | Branch | Tip
  const pipeItems = lines
    .filter((l) => l.includes("|"))
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      const [
        question = "",
        answer = "",
        rowSubject = "",
        rowBranch = "",
        tip = "",
      ] = parts;
      return {
        question,
        answer,
        subject: rowSubject || base.subject,
        branch: rowBranch || base.branch,
        year: base.year,
        semester: base.semester,
        tip,
      };
    })
    .filter((q) => q.question && q.answer);
  if (pipeItems.length > 0) return pipeItems;

  // 3. Explicit Q / Ans format (PDF / TXT):
  //    Supports BOTH same-line ("Q: ... – A: ...") AND multi-line ("Q1. ...\nAns: ...")
  //    plus wrapped continuation lines (e.g. "+ r (0 <= r\n< b)").
  const qaItems = [];
  let current = null;
  let field = null;
  for (const line of lines) {
    // Same-line pattern: Q: <question> [–—-] A: <answer (may wrap to next line)>
    const sameLineMatch = line.match(
      /^(?:Question\s*\d*|Q\.?\s*\d*|\d+)\s*[.:)-]\s*(.+?)\s*(?:[–—-]\s*)?(?:Ans(?:wer)?|Solution|A)\s*[.:)-]\s*(.*)$/i,
    );
    const aMatch = line.match(/^(?:Ans(?:wer)?|Solution|A)\s*[.:)-]\s*(.+)/i);
    const tMatch = line.match(/^(?:Examiner\s+)?Tip\s*[.:)-]\s*(.+)/i);
    const qMatch = line.match(/^(?:Question\s*\d*|Q\.?\s*\d*|\d+)\s*[.:)-]\s*(.+)/i);

    if (sameLineMatch) {
      if (current && current.question && current.answer) {
        qaItems.push(current);
      }
      current = {
        ...base,
        question: sameLineMatch[1].trim(),
        answer: sameLineMatch[2].trim(),
        tip: "",
      };
      field = "answer";
    } else if (aMatch && current) {
      current.answer = current.answer
        ? `${current.answer} ${aMatch[1].trim()}`
        : aMatch[1].trim();
      field = "answer";
    } else if (tMatch && current) {
      current.tip = tMatch[1].trim();
      field = "tip";
    } else if (qMatch && !aMatch) {
      if (current && current.question && current.answer) {
        qaItems.push(current);
      }
      current = {
        ...base,
        question: qMatch[1].trim(),
        answer: "",
        tip: "",
      };
      field = "question";
    } else if (current && field) {
      current[field] = `${current[field]} ${line}`.trim();
    }
  }
  if (current && current.question && current.answer) qaItems.push(current);
  if (qaItems.length > 0) return qaItems;

  // 4. Smart fallback for plain PDFs where questions end with "?" (no "Ans:" label)
  const smartItems = [];
  let active = null;
  for (const line of lines) {
    const cleaned = line.replace(/^(?:Question\s*\d*|Q\.?\s*\d*|\d+)\s*[.:)-]\s*/i, "").trim();
    const looksLikeQuestion =
      cleaned.length > 8 &&
      (cleaned.endsWith("?") ||
        /^(?:Question\s*\d+|Q\.?\s*\d+|\d+\s*[.)])\s+/i.test(line));

    if (looksLikeQuestion) {
      if (active && active.question && active.answer) {
        smartItems.push(active);
      }
      active = {
        ...base,
        question: cleaned,
        answer: "",
        tip: "",
      };
    } else if (active) {
      const ansText = line.replace(/^(?:Ans(?:wer)?|A|Solution)\s*[.:)-]\s*/i, "").trim();
      active.answer = active.answer ? `${active.answer} ${ansText}` : ansText;
    }
  }
  if (active && active.question && active.answer) smartItems.push(active);
  return smartItems;
}

export function AddVivaDumpDialog({
  open,
  onOpenChange,
  onSuccess,
  existingQuestions = [],
  maxCapacity = 100,
  defaultSessionSize = 5,
}) {
  const [department, setDepartment] = useState("General / All Branches");
  const [year, setYear] = useState("All");
  const [semester, setSemester] = useState("All");
  const [subject, setSubject] = useState("");
  const [questionsPerStudent, setQuestionsPerStudent] = useState(
    String(defaultSessionSize),
  );
  const [rawText, setRawText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [readingFile, setReadingFile] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuestionsPerStudent(String(defaultSessionSize));
    }
  }, [open, defaultSessionSize]);

  const labCount = useMemo(() => {
    const targetBranch = String(department || "General / All Branches")
      .trim()
      .toLowerCase();
    const targetSubject = String(subject.trim() || "General Lab Viva")
      .trim()
      .toLowerCase();
    const targetYear = String(year || "All").trim().toLowerCase();
    const targetSem = String(semester || "All").trim().toLowerCase();
    return existingQuestions.filter(
      (q) =>
        String(q?.branch || "General / All Branches")
          .trim()
          .toLowerCase() === targetBranch &&
        String(q?.subject || "General Lab Viva")
          .trim()
          .toLowerCase() === targetSubject &&
        String(q?.year || "All").trim().toLowerCase() === targetYear &&
        String(q?.semester || "All").trim().toLowerCase() === targetSem,
    ).length;
  }, [existingQuestions, department, subject, year, semester]);

  const parsedQuestions = useMemo(
    () =>
      parseVivaText(
        rawText,
        department,
        subject.trim() || "General Lab Viva",
        year,
        semester,
      ),
    [rawText, department, subject, year, semester],
  );

  const resetForm = () => {
    setRawText("");
    setSelectedFile(null);
    setShowPreview(false);
    setReplaceExisting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    if (!submitting && !readingFile) {
      resetForm();
      onOpenChange(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setReadingFile(true);
    try {
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      if (isPdf) {
        const lines = await extractLinesFromPdf(file, { maxPages: 50 });
        const text = lines.join("\n").trim();
        if (!text) {
          toast.error("No readable text found in this PDF (it may be a scanned image).");
          setRawText("");
          setShowPreview(false);
        } else {
          setRawText(text);
          const found = parseVivaText(
            text,
            department,
            subject.trim() || "General Lab Viva",
            year,
            semester,
          );
          if (found.length === 0) {
            setShowPreview(true);
            toast.warning("PDF loaded, but no Q&A pairs were auto-detected. Check preview below.");
          } else {
            toast.success(`Found ${found.length} question(s) in "${file.name}".`);
          }
        }
      } else {
        const content = await file.text();
        setRawText(content);
      }
    } catch (err) {
      console.error("Viva file read error:", err);
      toast.error("Could not read the selected file.");
      setRawText("");
    } finally {
      setReadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim()) {
      toast.error("Please enter a subject.");
      return;
    }
    if (parsedQuestions.length === 0) {
      toast.error(
        "No valid questions found in the file. Click Preview to inspect the extracted text.",
      );
      return;
    }

    const perStudentNum = Math.floor(Number(questionsPerStudent));
    if (
      !Number.isFinite(perStudentNum) ||
      perStudentNum < 1 ||
      perStudentNum > maxCapacity
    ) {
      toast.error(
        `Questions per student must be between 1 and ${maxCapacity}.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const [res] = await Promise.all([
        api.viva.bulkDump({
          questions: parsedQuestions.slice(0, maxCapacity),
          replace: replaceExisting,
        }),
        api.viva.updateSettings({ questionsPerStudent: perStudentNum }),
      ]);
      toast.success(
        res?.message || `Uploaded ${parsedQuestions.length} viva question(s)!`,
      );
      resetForm();
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur p-4"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
              Mock Lab Viva
            </h2>
            <p className="text-sm text-muted-foreground">
              Select department and lab/subject, then upload up to {maxCapacity}{" "}
              questions for this lab. ({labCount}/{maxCapacity} stored)
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Department (matches student page) */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Department
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="General / All Branches">All Departments</option>
              {BRANCH_PILLS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          {/* Year & Semester */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Year
              </label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="All">All Years</option>
                {YEARS.map((y) => (
                  <option key={y} value={String(y)}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="All">All Semesters</option>
                {SEMESTERS.map((s) => (
                  <option key={s} value={String(s)}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Subject (matches student page) */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Subject
            </label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Data Structures Lab"
              required
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Questions Per Student & Parsed Count */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="dialog-per-student"
                className="text-xs font-medium text-foreground"
              >
                Questions Per Student
              </label>
              <input
                id="dialog-per-student"
                type="number"
                min={1}
                max={maxCapacity}
                value={questionsPerStudent}
                onChange={(e) => setQuestionsPerStudent(e.target.value)}
                required
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Questions Found
              </label>
              <div className="flex h-10 w-full items-center rounded-md border border-input bg-muted/40 px-3 text-sm text-foreground">
                {readingFile ? (
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading...
                  </span>
                ) : (
                  <span>
                    {parsedQuestions.length} Question
                    {parsedQuestions.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Upload PDF / Document Dropzone */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              Questions File (PDF, TXT, CSV, JSON)
            </label>
            {selectedFile ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-5 w-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {readingFile
                          ? "Extracting questions..."
                          : parsedQuestions.length > 0
                            ? `${parsedQuestions.length} valid question(s) ready`
                            : "No valid Q&A pairs detected — check preview"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {rawText && (
                      <button
                        type="button"
                        onClick={() => setShowPreview((p) => !p)}
                        className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-2 py-1 text-[11px] font-medium hover:bg-accent"
                      >
                        <Eye className="h-3 w-3" />
                        {showPreview ? "Hide" : "Preview"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetForm}
                      aria-label="Remove file"
                      className="rounded-md p-1.5 text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Compact parsed questions preview */}
                {parsedQuestions.length > 0 && !showPreview && (
                  <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5 text-xs">
                    {parsedQuestions.slice(0, 3).map((q, i) => (
                      <p key={i} className="truncate text-foreground/90">
                        <strong className="text-muted-foreground mr-1">
                          Q{i + 1}.
                        </strong>
                        {q.question}
                      </p>
                    ))}
                    {parsedQuestions.length > 3 && (
                      <p className="text-muted-foreground">
                        + {parsedQuestions.length - 3} more question(s)
                      </p>
                    )}
                  </div>
                )}

                {/* Editable extracted text preview when toggled or 0 parsed */}
                {showPreview && (
                  <div className="space-y-1">
                    <textarea
                      rows={6}
                      value={rawText}
                      onChange={(e) => setRawText(e.target.value)}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Tip: Format each item as <code>Q1. ...</code> and{" "}
                      <code>Ans: ...</code> (or end questions with <code>?</code>).
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/60 bg-muted/20 p-6 text-center transition-colors">
                <Upload className="h-7 w-7 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  Click to upload PDF or document
                </span>
                <span className="text-xs text-muted-foreground">
                  Supports .pdf, .txt, .csv, .json
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.csv,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="rounded border-input"
            />
            <span>Replace existing questions for this department &amp; lab only</span>
          </label>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent text-sm font-medium h-10 px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || readingFile || parsedQuestions.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-hero-gradient text-white text-sm font-semibold h-10 px-6 shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Upload Viva
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
