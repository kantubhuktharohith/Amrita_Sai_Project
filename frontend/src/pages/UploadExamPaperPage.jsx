import { useState, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Upload, FileText, Loader2, X } from "lucide-react";
import { SEMESTERS } from "@/data/academicConstants";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";

const UploadExamPaperPage = () => {
  const { user } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [department] = useState(
    "Computer Science & Engineering",
  );
  const [semester, setSemester] = useState("1");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (user && !adminLoading && !isAdmin) {
      toast.error("Only administrators are permitted to upload exam papers.");
    }
  }, [user, adminLoading, isAdmin]);
  if (!user) return <Navigate to="/login" replace />;
  if (!adminLoading && !isAdmin) {
    return <Navigate to="/" replace />;
  }
  const getFileType = (fileName) => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (ext === "pdf") return "pdf";
    if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext || ""))
      return "image";
    return "doc";
  };
  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a title for the exam paper.");
      return;
    }
    if (!subject.trim()) {
      toast.error("Please enter the subject name.");
      return;
    }
    if (!semester) {
      toast.error("Please select a semester.");
      return;
    }
    if (!file) {
      toast.error("Please select a PDF, image, or document file to upload.");
      return;
    }
    setUploading(true);
    try {
      // Upload to backend storage
      const uploadRes = await api.upload.uploadFile(file, "exam-papers");
      const semNum = Number(semester) || 1;
      const calendarYear = new Date().getFullYear();

      // Insert record into exam_papers table via Express backend
      await api.examPapers.create({
        title: title.trim(),
        subject: subject.trim(),
        department,
        semester: semNum,
        year: calendarYear,
        description: description.trim() || null,
        file_url: uploadRes.url,
        file_name: file.name,
        file_type: getFileType(file.name),
        file_size: file.size,
        status: "approved",
      });
      // Invalidate relevant queries so new paper appears everywhere immediately
      queryClient.invalidateQueries({ queryKey: ["exam-papers"] });
      queryClient.invalidateQueries({ queryKey: ["my-exam-papers"] });
      toast.success("Exam paper uploaded successfully!");
      navigate("/my-uploads");
    } catch (err) {
      console.error("Exam paper upload error:", err);
      const error = err;
      toast.error(getGenericErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className="container max-w-2xl py-8 px-4">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold mb-1 text-foreground">
          Upload Exam Paper
        </h1>
        <p className="text-sm text-muted-foreground">
          Share previous mid, semester, or supplementary question papers with
          juniors.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border bg-card p-5 sm:p-6 shadow-card"
      >
        {/* Title */}
        <div className="space-y-2">
          <label htmlFor="title" className="text-sm font-medium leading-none">
            Title *
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Subject */}
        <div className="space-y-2">
          <label htmlFor="subject" className="text-sm font-medium leading-none">
            Subject *
          </label>
          <input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Academic Details: Semester, Exam Type, Exam Year */}
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Semester */}
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Semester *</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={String(s)}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium leading-none">
            Description / Notes (optional)
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* File Selection */}
        <div className="space-y-2">
          <label className="text-sm font-medium leading-none">Question Paper File *</label>
          {file ? (
            <div className="flex items-center justify-between p-4 rounded-lg border bg-primary/5 border-primary/20">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-md bg-primary/10 text-primary shrink-0">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate text-foreground">
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(file.size)} •{" "}
                    {getFileType(file.name).toUpperCase()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                onClick={() => setFile(null)}
                title="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-background p-8 transition-colors hover:border-primary/50">
              <div className="p-3 rounded-full bg-muted/60 text-muted-foreground">
                <Upload className="h-6 w-6 text-primary" />
              </div>
              <div className="text-center">
                <span className="text-sm font-medium text-foreground">
                  Click to select Question Paper
                </span>
                <p className="text-xs text-muted-foreground mt-1">
                  Supported formats: PDF, DOC, DOCX, PNG, JPG, JPEG, WEBP
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full bg-hero-gradient text-primary-foreground hover:opacity-90 h-11 text-sm font-semibold"
          disabled={uploading}
        >
          {uploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading Exam
              Paper...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" /> Upload Exam Paper
            </>
          )}
        </button>
      </form>
    </div>
  );
};
export default UploadExamPaperPage;
