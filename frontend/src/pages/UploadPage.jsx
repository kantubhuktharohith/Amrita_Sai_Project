import { useState, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Upload, FileText, Loader2 } from "lucide-react";
import { SEMESTERS } from "@/data/academicConstants";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { api, getGenericErrorMessage } from "@/lib/api";
const UploadPage = () => {
  const { user } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [department] = useState("");
  const [semester, setSemester] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (user && !adminLoading && !isAdmin) {
      toast.error("Only administrators are permitted to upload study notes.");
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
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim() || !file) {
      toast.error("Please enter Title, Subject/Language, and select a file.");
      return;
    }
    setUploading(true);
    try {
      // Upload file through Express Backend API
      const uploadRes = await api.upload.uploadFile(file, "notes");

      // Default to "Programming & Tech" if department is left blank
      const finalDepartment = department.trim() || "Programming & Tech";
      // Default to 0 (Skill / Non-Syllabus) if semester is left blank or set to 0
      const finalSemester =
        semester && semester !== "all" ? Number(semester) : 0;

      // Insert note record through Express Backend API
      await api.notes.create({
        title: title.trim(),
        subject: subject.trim(),
        department: finalDepartment,
        semester: finalSemester,
        description: description.trim() || null,
        file_url: uploadRes.url,
        file_name: file.name,
        file_type: getFileType(file.name),
        file_size: file.size,
      });

      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success("Notes uploaded successfully!");
      navigate("/my-uploads");
    } catch (err) {
      const error = err;
      toast.error(getGenericErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className="container max-w-2xl py-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold mb-1">
          Upload Notes & Study Materials
        </h1>
        <p className="text-sm text-muted-foreground">
          Share college syllabus notes, programming language guides.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-lg border bg-card p-6 shadow-card"
      >
        {/* Title */}
        <div className="space-y-2">
          <label htmlFor="title" className="text-sm font-medium leading-none">Title *</label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        {/* Subject / Language */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="subject" className="text-sm font-medium leading-none">Subject / Programming Language *</label>
          </div>
          <input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Semester - Optional for Non-syllabus/programming */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium leading-none">Semester (optional)</label>
          </div>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">Optional (Non-Syllabus)</option>
            <option value="0">Skill / Non-Syllabus (None)</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium leading-none">Description (optional)</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief overview of the material, covered topics, or installation guide..."
            rows={3}
            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* File Upload */}
        <div className="space-y-2">
          <label className="text-sm font-medium leading-none">File *</label>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-background p-8 transition-colors hover:border-primary/50">
            {file ? (
              <div className="flex items-center gap-2 text-sm font-medium text-primary">
                <FileText className="h-5 w-5 text-primary" />
                <span>{file.name}</span>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Click to upload PDF, image, or document
                </span>
                <span className="text-xs text-muted-foreground/70">
                  Supported formats: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, PNG, JPG, WEBP
                </span>
              </>
            )}
            <input
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full bg-hero-gradient text-primary-foreground hover:opacity-90 font-medium py-2.5"
          disabled={uploading}
        >
          {uploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" /> Upload Notes
            </>
          )}
        </button>
      </form>
    </div>
  );
};
export default UploadPage;
