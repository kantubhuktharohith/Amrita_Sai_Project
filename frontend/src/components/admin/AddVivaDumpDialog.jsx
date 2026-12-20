import { useState, useMemo } from "react";
import { api, getGenericErrorMessage } from "@/lib/api";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { Loader2, Mic, Upload, FileJson, PlusCircle } from "lucide-react";
import { toast } from "sonner";

const SAMPLE_JSON = `[
  {
    "branch": "Computer Science & Engineering",
    "subject": "Data Structures Lab",
    "difficulty": "Basic",
    "question": "What is the difference between a stack and a queue?",
    "answer": "A stack follows LIFO while a queue follows FIFO.",
    "tip": "Mention real-world examples like function call stack and CPU scheduling."
  }
]`;

function parseBulkText(raw, defaultBranch, defaultSubject, defaultDifficulty) {
  const text = String(raw || "").trim();
  if (!text) return { items: [], error: null };

  // Try JSON first
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const items = arr
        .map((q) => ({
          branch: String(q?.branch || defaultBranch || "General / All Branches").trim(),
          subject: String(q?.subject || defaultSubject || "General Lab Viva").trim(),
          difficulty: String(q?.difficulty || defaultDifficulty || "Basic").trim(),
          question: String(q?.question || "").trim(),
          answer: String(q?.answer || "").trim(),
          tip: String(q?.tip || "").trim(),
        }))
        .filter((q) => q.question && q.answer);
      return { items, error: items.length === 0 ? "No valid items with both question and answer found." : null };
    } catch {
      return { items: [], error: "Invalid JSON format. Check brackets, quotes, and commas." };
    }
  }

  // Fallback: pipe-delimited lines -> question | answer | subject | branch | difficulty | tip
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  const items = lines
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      const [question = "", answer = "", subject = "", branch = "", difficulty = "", tip = ""] = parts;
      return {
        question,
        answer,
        subject: subject || defaultSubject || "General Lab Viva",
        branch: branch || defaultBranch || "General / All Branches",
        difficulty: difficulty || defaultDifficulty || "Basic",
        tip,
      };
    })
    .filter((q) => q.question && q.answer);

  return {
    items,
    error:
      items.length === 0
        ? "Use JSON array or one line per question: Question | Answer | Subject | Branch | Difficulty | Tip"
        : null,
  };
}

export function AddVivaDumpDialog({
  open,
  onOpenChange,
  onSuccess,
  currentCount = 0,
  maxCapacity = 50,
}) {
  const [mode, setMode] = useState("bulk"); // "bulk" | "single"
  const [bulkText, setBulkText] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [defaultBranch, setDefaultBranch] = useState("General / All Branches");
  const [defaultSubject, setDefaultSubject] = useState("General Lab Viva");
  const [defaultDifficulty, setDefaultDifficulty] = useState("Basic");

  // Single question fields
  const [singleQuestion, setSingleQuestion] = useState("");
  const [singleAnswer, setSingleAnswer] = useState("");
  const [singleTip, setSingleTip] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const parsedBulk = useMemo(
    () =>
      parseBulkText(
        bulkText,
        defaultBranch,
        defaultSubject,
        defaultDifficulty,
      ),
    [bulkText, defaultBranch, defaultSubject, defaultDifficulty],
  );

  const resetForm = () => {
    setBulkText("");
    setSingleQuestion("");
    setSingleAnswer("");
    setSingleTip("");
    setReplaceExisting(true);
  };

  const handleClose = () => {
    if (!submitting) {
      resetForm();
      onOpenChange(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setBulkText(content);
      toast.success(`Loaded "${file.name}"`);
    } catch {
      toast.error("Could not read file.");
    }
    e.target.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "bulk") {
        if (parsedBulk.items.length === 0) {
          toast.error(parsedBulk.error || "Please paste valid questions first.");
          setSubmitting(false);
          return;
        }
        const res = await api.viva.bulkDump({
          questions: parsedBulk.items.slice(0, maxCapacity),
          replace: replaceExisting,
        });
        toast.success(
          res?.message || `Dumped ${parsedBulk.items.length} questions!`,
        );
      } else {
        if (!singleQuestion.trim() || !singleAnswer.trim()) {
          toast.error("Both question and answer are required.");
          setSubmitting(false);
          return;
        }
        await api.viva.create({
          branch: defaultBranch,
          subject: defaultSubject.trim() || "General Lab Viva",
          difficulty: defaultDifficulty,
          question: singleQuestion.trim(),
          answer: singleAnswer.trim(),
          tip: singleTip.trim(),
        });
        toast.success("Viva question added!");
      }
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
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col space-y-1.5 text-center sm:text-left mb-4">
          <h2 className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
            <Mic className="h-5 w-5 text-primary" />
            Manage Mock Lab Viva Bank ({currentCount}/{maxCapacity})
          </h2>
          <p className="text-sm text-muted-foreground">
            Dump up to {maxCapacity} questions. Students filter this bank and get 5 random questions per session.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="inline-flex rounded-md bg-muted p-1 mb-4">
          <button
            type="button"
            onClick={() => setMode("bulk")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-all ${
              mode === "bulk"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileJson className="h-3.5 w-3.5" />
            Bulk Dump (Up to {maxCapacity})
          </button>
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-all ${
              mode === "single"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Single Question
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Defaults / Single metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {mode === "bulk" ? "Default Branch" : "Branch"}
              </label>
              <select
                value={defaultBranch}
                onChange={(e) => setDefaultBranch(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="General / All Branches">General / All Branches</option>
                {BRANCH_PILLS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {mode === "bulk" ? "Default Subject" : "Subject"}
              </label>
              <input
                value={defaultSubject}
                onChange={(e) => setDefaultSubject(e.target.value)}
                placeholder="e.g. DBMS Lab"
                className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {mode === "bulk" ? "Default Difficulty" : "Difficulty"}
              </label>
              <select
                value={defaultDifficulty}
                onChange={(e) => setDefaultDifficulty(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="Basic">Basic</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          {mode === "bulk" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium">
                  Paste JSON Array or Pipe-Separated Lines
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkText(SAMPLE_JSON)}
                    className="text-xs text-primary hover:underline"
                  >
                    Load JSON example
                  </button>
                  <label className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-2.5 py-1 text-xs font-medium hover:bg-accent cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    Upload File
                    <input
                      type="file"
                      accept=".json,.txt,.csv"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <textarea
                rows={8}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`Paste JSON array of up to 50 questions, OR one per line:\nWhat is deadlock? | Four conditions: mutual exclusion, hold & wait, no preemption, circular wait. | OS Lab | Computer Science & Engineering | Intermediate | Mention Banker's Algorithm`}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {parsedBulk.items.length > 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    {parsedBulk.items.length} valid question{parsedBulk.items.length === 1 ? "" : "s"} parsed
                    {parsedBulk.items.length > maxCapacity
                      ? ` (only first ${maxCapacity} will be saved)`
                      : ""}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    {bulkText.trim()
                      ? parsedBulk.error
                      : "Supports JSON [{question, answer, subject, branch, difficulty, tip}] or | delimited lines."}
                  </span>
                )}

                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="rounded border-input"
                  />
                  <span>Replace existing bank</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Question *</label>
                <textarea
                  rows={2}
                  value={singleQuestion}
                  onChange={(e) => setSingleQuestion(e.target.value)}
                  placeholder="Enter the viva question..."
                  required
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Model Answer *</label>
                <textarea
                  rows={3}
                  value={singleAnswer}
                  onChange={(e) => setSingleAnswer(e.target.value)}
                  placeholder="Enter the expected answer..."
                  required
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Examiner Tip (optional)</label>
                <input
                  value={singleTip}
                  onChange={(e) => setSingleTip(e.target.value)}
                  placeholder="e.g. Give a real-world example."
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 mt-2 sm:mt-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                (mode === "bulk" && parsedBulk.items.length === 0)
              }
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 h-10 px-4 py-2"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "bulk"
                ? `Dump ${Math.min(parsedBulk.items.length, maxCapacity) || ""} Questions`
                : "Add Question"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
