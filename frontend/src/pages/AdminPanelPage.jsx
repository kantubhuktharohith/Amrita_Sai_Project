import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getStoredToken } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchNotesWithProfiles,
  fetchExamPapersWithProfiles,
} from "@/lib/noteQueries";
import { coursesStore } from "@/lib/coursesStore";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { libraryStore } from "@/lib/libraryStore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Loader2,
  Trash2,
  Shield,
  FileText,
  Users,
  Lock,
  Eye,
  EyeOff,
  Plus,
  BookOpen,
  Compass,
  Library,
  Image as ImageIcon,
  ImagePlus,
  UploadCloud,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Cpu,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const DEPARTMENTS = [
  "Computer Science & Engineering",
  "Computer Science & Engineering (AI & ML)",
  "Computer Science & Engineering (Data Science)",
  "Electronics & Communication",
  "Electrical & Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
  "Programming & Tech",
];

const AdminPanelPage = () => {
  const { refreshSession, signOut } = useAuth();
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return (
      sessionStorage.getItem("campusorbit_admin_auth") === "true" &&
      !!getStoredToken()
    );
  });
  const [adminId, setAdminId] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Modal open states
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [isAddPaperOpen, setIsAddPaperOpen] = useState(false);
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [isAddRoadmapOpen, setIsAddRoadmapOpen] = useState(false);
  const [addRoadmapMode, setAddRoadmapMode] = useState("ai");
  const [isAddLibraryOpen, setIsAddLibraryOpen] = useState(false);
  const [roadmapForImageUpload, setRoadmapForImageUpload] = useState(null);
  const [refreshingRoadmapId, setRefreshingRoadmapId] = useState(null);

  // Database lists for courses, roadmaps & library
  const [coursesList, setCoursesList] = useState(() =>
    coursesStore.getCourses(),
  );
  const [roadmapsList, setRoadmapsList] = useState(() =>
    roadmapsStore.getRoadmaps(),
  );
  const [libraryList, setLibraryList] = useState(() =>
    libraryStore.getLibraryItems(),
  );

  const queryClient = useQueryClient();

  useEffect(() => {
    if (isAuthenticated) {
      coursesStore.fetchCourses().then(setCoursesList);
      roadmapsStore.fetchRoadmaps().then(setRoadmapsList);
      libraryStore.fetchLibraryItems().then(setLibraryList);
    }
  }, [isAuthenticated]);

  const handleRefreshRoadmapWithAI = async (roadmap) => {
    setRefreshingRoadmapId(roadmap.id);
    try {
      const res = await api.career.generateRoadmap({
        topic: roadmap.title,
        category: roadmap.category,
      });
      const generated = res?.data;
      if (!generated) throw new Error("No roadmap data returned");

      await roadmapsStore.updateRoadmap(roadmap.id, {
        summary: generated.summary || roadmap.summary,
        primarySkills: generated.primarySkills || roadmap.primarySkills,
        secondarySkills: generated.secondarySkills || roadmap.secondarySkills,
        toolsAndFrameworks: generated.toolsAndFrameworks || roadmap.toolsAndFrameworks,
        topRecruiters: generated.topRecruiters || roadmap.topRecruiters,
        recommendedCoursesInCollege: generated.recommendedCoursesInCollege || [],
        projectIdeas: generated.projectIdeas || roadmap.projectIdeas,
        roadmapSteps: generated.roadmapSteps || [],
        analysisMode: generated.analysisMode || null,
      });

      const updated = await roadmapsStore.fetchRoadmaps();
      setRoadmapsList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
      toast.success(
        `Updated "${roadmap.title}" with ${generated.roadmapSteps?.length || 0} real-time skills stages (${generated.analysisMode})!`
      );
    } catch (err) {
      toast.error(err.message || "Failed to refresh roadmap with AI");
    } finally {
      setRefreshingRoadmapId(null);
    }
  };

  const { data: allNotes = [], isLoading: notesLoading } = useQuery({
    queryKey: ["admin-all-notes"],
    queryFn: () => fetchNotesWithProfiles(),
    enabled: isAuthenticated,
  });

  const { data: allPapers = [], isLoading: papersLoading } = useQuery({
    queryKey: ["admin-all-papers"],
    queryFn: () => fetchExamPapersWithProfiles(),
    enabled: isAuthenticated,
  });

  const { data: allProfiles = [], isLoading: profilesLoading } = useQuery({
    queryKey: ["admin-all-profiles"],
    queryFn: async () => {
      const res = await api.profiles.list();
      return res.data || [];
    },
    enabled: isAuthenticated,
  });

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    const enteredId = adminId.trim().toLowerCase();

    try {
      await api.auth.login({ email: enteredId, password: adminPassword });
      await refreshSession();
    } catch (err) {
      setIsLoggingIn(false);
      setLoginError(err.message || "Invalid admin email or password.");
      return;
    }

    try {
      const isAdmin = await api.auth.isAdmin();
      if (isAdmin) {
        setIsAuthenticated(true);
        sessionStorage.setItem("campusorbit_admin_auth", "true");
        toast.success("Welcome, Admin!");
        return;
      }
      setLoginError("This account does not have admin privileges in user_roles.");
    } catch {
      setLoginError("Failed to verify admin permissions. Please try again.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminLogout = async () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("campusorbit_admin_auth");
    setAdminId("");
    setAdminPassword("");
    await signOut();
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await api.notes.delete(noteId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-notes"] });
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["top-notes"] });
      toast.success("Note deleted.");
    } catch (err) {
      toast.error(err.message || "Failed to delete.");
    }
  };

  const handleDeletePaper = async (paperId) => {
    try {
      await api.examPapers.delete(paperId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-papers"] });
      queryClient.invalidateQueries({ queryKey: ["exam-papers"] });
      toast.success("Exam paper deleted.");
    } catch (err) {
      toast.error(err.message || "Failed to delete.");
    }
  };

  const handleDeleteCourse = async (courseId) => {
    await coursesStore.deleteCourse(courseId);
    const updated = await coursesStore.fetchCourses();
    setCoursesList(updated);
    queryClient.invalidateQueries({ queryKey: ["database-courses"] });
    toast.success("Course deleted successfully.");
  };

  const handleDeleteRoadmap = async (roadmapId) => {
    await roadmapsStore.deleteRoadmap(roadmapId);
    const updated = await roadmapsStore.fetchRoadmaps();
    setRoadmapsList(updated);
    queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
    toast.success("Roadmap deleted successfully.");
  };

  const handleDeleteLibraryItem = async (itemId) => {
    await libraryStore.deleteLibraryItem(itemId);
    const updated = await libraryStore.fetchLibraryItems();
    setLibraryList(updated);
    queryClient.invalidateQueries({ queryKey: ["database-library-items"] });
    toast.success("Library item deleted successfully.");
  };

  // Show login gate if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-xl space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Admin Login
              </h2>
              <p className="text-xs text-muted-foreground">
                Enter your admin credentials to access the panel
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="admin-id" className="text-sm font-medium">
                  Admin ID / Email
                </Label>
                <Input
                  id="admin-id"
                  type="text"
                  placeholder="Enter admin email or ID"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  className="h-10"
                  autoFocus
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-password" className="text-sm font-medium">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="h-10 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <p className="text-xs text-destructive font-medium bg-destructive/10 rounded-lg px-3 py-2">
                  {loginError}
                </p>
              )}

              <Button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-hero-gradient text-white font-semibold h-10"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4 mr-2" />
                    Login to Admin Panel
                  </>
                )}
              </Button>
            </form>

            <div className="text-center">
              <Link
                to="/"
                className="text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <Shield className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">
              Admin Management Hub
            </h1>
            <p className="text-sm text-muted-foreground">
              Add and manage Notes, Exam Papers, Courses, and Career Roadmaps
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleAdminLogout}>
            Logout
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <FileText className="h-4 w-4" /> Notes
          </div>
          <p className="mt-1 text-2xl font-bold">{allNotes.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <FileText className="h-4 w-4 text-amber-500" /> Exam Papers
          </div>
          <p className="mt-1 text-2xl font-bold">{allPapers.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <BookOpen className="h-4 w-4 text-primary" /> Courses
          </div>
          <p className="mt-1 text-2xl font-bold">{coursesList.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Compass className="h-4 w-4 text-emerald-500" /> Roadmaps
          </div>
          <p className="mt-1 text-2xl font-bold">{roadmapsList.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Library className="h-4 w-4 text-indigo-500" /> Library
          </div>
          <p className="mt-1 text-2xl font-bold">{libraryList.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Users className="h-4 w-4" /> Users
          </div>
          <p className="mt-1 text-2xl font-bold">{allProfiles.length}</p>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="notes">
        <TabsList className="mb-6 flex-wrap">
          <TabsTrigger value="notes">All Notes ({allNotes.length})</TabsTrigger>
          <TabsTrigger value="papers">
            All Papers ({allPapers.length})
          </TabsTrigger>
          <TabsTrigger value="courses">
            Courses ({coursesList.length})
          </TabsTrigger>
          <TabsTrigger value="roadmaps">
            Roadmaps ({roadmapsList.length})
          </TabsTrigger>
          <TabsTrigger value="library">
            Library ({libraryList.length})
          </TabsTrigger>
          <TabsTrigger value="users">Users ({allProfiles.length})</TabsTrigger>
        </TabsList>

        {/* All Notes Tab */}
        <TabsContent value="notes" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Uploaded Study Notes</h2>
            <Button
              size="sm"
              onClick={() => setIsAddNoteOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Upload Note
            </Button>
          </div>
          {notesLoading ? (
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          ) : (
            <ContentTable
              items={allNotes}
              type="notes"
              onDelete={handleDeleteNote}
            />
          )}
        </TabsContent>

        {/* All Papers Tab */}
        <TabsContent value="papers" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Previous Exam Papers</h2>
            <Button
              size="sm"
              onClick={() => setIsAddPaperOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Upload Exam Paper
            </Button>
          </div>
          {papersLoading ? (
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          ) : (
            <ContentTable
              items={allPapers}
              type="papers"
              onDelete={handleDeletePaper}
            />
          )}
        </TabsContent>

        {/* Courses Tab */}
        <TabsContent value="courses" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Curriculum & Technical Courses
            </h2>
            <Button
              size="sm"
              onClick={() => setIsAddCourseOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add New Course
            </Button>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course Code</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Semester</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coursesList.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono font-semibold text-primary">
                      {c.code || "—"}
                    </TableCell>
                    <TableCell className="font-medium max-w-[220px] truncate">
                      {c.title}
                    </TableCell>
                    <TableCell className="text-sm max-w-[200px] truncate">
                      {c.dept}
                    </TableCell>
                    <TableCell className="text-sm">
                      {c.semester ? `Sem ${c.semester}` : "—"}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                        {c.level || "Core"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Delete Course"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Delete "{c.title}"?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              This will remove this course from the courses
                              catalog.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteCourse(c.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Roadmaps Tab */}
        <TabsContent value="roadmaps" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                Career & Learning Roadmaps
              </h2>
              <p className="text-xs text-muted-foreground">
                Generate real-time skills roadmaps via AI or upload roadmap diagram images.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setAddRoadmapMode("image");
                  setIsAddRoadmapOpen(true);
                }}
                className="gap-1.5 text-xs"
              >
                <ImagePlus className="h-3.5 w-3.5" /> Add from Image
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setAddRoadmapMode("ai");
                  setIsAddRoadmapOpen(true);
                }}
                className="gap-1.5 text-xs bg-hero-gradient text-white"
              >
                <Sparkles className="h-3.5 w-3.5" /> AI Generate Roadmap
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Roadmap Image</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roadmapsList.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium max-w-[220px] truncate">
                      {r.title}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                        {r.category || "Engineering"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {r.file_url ? (
                        <div className="flex items-center gap-2.5">
                          <a
                            href={r.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="group relative h-9 w-12 shrink-0 rounded border bg-muted overflow-hidden flex items-center justify-center hover:ring-2 hover:ring-primary shadow-xs"
                            title="Click to view full image"
                          >
                            <img
                              src={r.file_url}
                              alt={r.title}
                              onError={(e) => {
                                e.target.style.display = "none";
                                if (e.target.nextSibling) {
                                  e.target.nextSibling.style.display = "flex";
                                }
                              }}
                              className="h-full w-full object-cover"
                            />
                            <div className="hidden h-full w-full items-center justify-center bg-muted text-[10px] text-muted-foreground font-medium">
                              <FileText className="h-4 w-4" />
                            </div>
                          </a>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-medium max-w-[150px] truncate">
                              {r.file_name || "Roadmap Image"}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setRoadmapForImageUpload(r)}
                                className="text-[11px] text-primary hover:underline text-left font-medium"
                              >
                                Change Image
                              </button>
                              {Array.isArray(r.roadmapSteps) && r.roadmapSteps.length > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  <Sparkles className="h-2.5 w-2.5" /> {r.roadmapSteps.length} Steps
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRoadmapForImageUpload(r)}
                            className="h-7 text-xs gap-1 border-dashed text-primary hover:bg-primary/5"
                          >
                            <ImagePlus className="h-3.5 w-3.5" /> Upload Image
                          </Button>
                          {Array.isArray(r.roadmapSteps) && r.roadmapSteps.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <Sparkles className="h-2.5 w-2.5" /> {r.roadmapSteps.length} Steps
                            </span>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={refreshingRoadmapId === r.id}
                          className="h-8 w-8 text-amber-600 hover:bg-amber-500/10"
                          title="Generate / Refresh Real-Time AI Skills Roadmap"
                          onClick={() => handleRefreshRoadmapWithAI(r)}
                        >
                          {refreshingRoadmapId === r.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                        </Button>
                        <Link to={`/roadmap/${r.id}`} target="_blank">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            title="View on Roadmaps Page"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary hover:bg-primary/10"
                          title="Upload or Change Roadmap Image & Generate Steps"
                          onClick={() => setRoadmapForImageUpload(r)}
                        >
                          <ImagePlus className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:bg-destructive/10"
                              title="Delete Roadmap"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete "{r.title}"?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove this roadmap from the career
                                guidance portal.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteRoadmap(r.id)}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Library Tab */}
        <TabsContent value="library" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Academic Library & Digital Resources
            </h2>
            <Button
              size="sm"
              onClick={() => setIsAddLibraryOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Library Resource
            </Button>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Author / Org</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Category / Badge</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead className="w-[80px]">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {libraryList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No library resources in database yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  libraryList.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium max-w-[220px] truncate">
                        {item.title}
                      </TableCell>
                      <TableCell className="text-sm max-w-[160px] truncate">
                        {item.author || "—"}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted">
                          {item.resource_type || item.resourceType || "book"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm max-w-[160px] truncate">
                        {item.department || "All Departments"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {item.badge || item.category || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-primary max-w-[150px] truncate">
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          {item.url}
                        </a>
                      </TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete Library Resource?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove &ldquo;{item.title}&rdquo; from the database library catalog.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleDeleteLibraryItem(item.id)}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users">
          {profilesLoading ? (
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Year</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allProfiles.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">
                        {p.full_name || "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {p.department || "—"}
                      </TableCell>
                      <TableCell>{p.year ? `Year ${p.year}` : "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {p.created_at
                          ? format(new Date(p.created_at), "dd MMM yyyy")
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ================= MODAL: ADD NOTE ================= */}
      <AddNoteDialog
        open={isAddNoteOpen}
        onOpenChange={setIsAddNoteOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-notes"] });
          queryClient.invalidateQueries({ queryKey: ["notes"] });
        }}
      />

      {/* ================= MODAL: ADD EXAM PAPER ================= */}
      <AddExamPaperDialog
        open={isAddPaperOpen}
        onOpenChange={setIsAddPaperOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-papers"] });
          queryClient.invalidateQueries({ queryKey: ["exam-papers"] });
        }}
      />

      {/* ================= MODAL: ADD COURSE ================= */}
      <AddCourseDialog
        open={isAddCourseOpen}
        onOpenChange={setIsAddCourseOpen}
        onSuccess={async () => {
          const updated = await coursesStore.fetchCourses();
          setCoursesList(updated);
          queryClient.invalidateQueries({ queryKey: ["database-courses"] });
        }}
      />

      {/* ================= MODAL: ADD ROADMAP ================= */}
      <AddRoadmapDialog
        open={isAddRoadmapOpen}
        initialMode={addRoadmapMode}
        onOpenChange={setIsAddRoadmapOpen}
        onSuccess={async () => {
          const updated = await roadmapsStore.fetchRoadmaps();
          setRoadmapsList(updated);
          queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
        }}
      />

      {/* ================= MODAL: UPLOAD ROADMAP IMAGE ================= */}
      <UploadRoadmapImageDialog
        roadmap={roadmapForImageUpload}
        open={Boolean(roadmapForImageUpload)}
        onOpenChange={(open) => !open && setRoadmapForImageUpload(null)}
        onSuccess={async () => {
          const updated = await roadmapsStore.fetchRoadmaps();
          setRoadmapsList(updated);
          queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
        }}
      />

      {/* ================= MODAL: ADD LIBRARY ================= */}
      <AddLibraryDialog
        open={isAddLibraryOpen}
        onOpenChange={setIsAddLibraryOpen}
        onSuccess={async () => {
          const updated = await libraryStore.fetchLibraryItems();
          setLibraryList(updated);
          queryClient.invalidateQueries({ queryKey: ["database-library-items"] });
        }}
      />
    </div>
  );
};

/* Reusable Content Table for Notes and Papers */
function ContentTable({ items, type, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Uploader</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium max-w-[220px] truncate">
                {item.title}
              </TableCell>
              <TableCell className="text-sm">{item.subject}</TableCell>
              <TableCell className="text-sm max-w-[150px] truncate">
                {item.department}
              </TableCell>
              <TableCell className="text-sm">
                {item.uploader_name || "Admin"}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {item.created_at
                  ? format(new Date(item.created_at), "dd MMM yyyy")
                  : "—"}
              </TableCell>
              <TableCell className="text-right">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Delete "{item.title}"?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete this{" "}
                        {type === "notes" ? "note" : "exam paper"} and its file.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => onDelete(item.id, item.file_url)}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/* Modal Form: Add Note */
function AddNoteDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [department, setDepartment] = useState(
    "Computer Science & Engineering",
  );
  const [semester, setSemester] = useState("3");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim() || !file) {
      toast.error("Please provide Title, Subject, and File.");
      return;
    }
    setLoading(true);
    try {
      const uploadRes = await api.upload.uploadFile(file, "notes");
      await api.notes.create({
        title: title.trim(),
        subject: subject.trim(),
        department,
        semester: Number(semester) || 1,
        description: description.trim() || null,
        file_url: uploadRes.url,
        file_name: file.name,
        file_type: uploadRes.fileType || "pdf",
      });
      toast.success("Note added successfully!");
      onOpenChange(false);
      setTitle("");
      setSubject("");
      setDescription("");
      setFile(null);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add note.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload New Note</DialogTitle>
          <DialogDescription>
            Add study materials, lecture summaries, or subject notes.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium">Title *</Label>
            <Input
              placeholder="e.g. Operating Systems Complete Unit 1-4"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Subject *</Label>
              <Input
                placeholder="e.g. Operating Systems"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Semester</Label>
              <Select value={semester} onValueChange={setSemester}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      Semester {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Department</Label>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Description</Label>
            <Textarea
              placeholder="Brief summary of topics covered in this note..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">File (PDF, Doc) *</Label>
            <Input
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Save & Publish Note
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* Modal Form: Add Exam Paper */
function AddExamPaperDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [department, setDepartment] = useState(
    "Computer Science & Engineering",
  );
  const [semester, setSemester] = useState("3");
  const [examType, setExamType] = useState("mid");
  const [year, setYear] = useState("2026");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim() || !file) {
      toast.error("Please provide Title, Subject, and File.");
      return;
    }
    setLoading(true);
    try {
      const uploadRes = await api.upload.uploadFile(file, "exam-papers");
      await api.examPapers.create({
        title: title.trim(),
        subject: subject.trim(),
        department,
        semester: Number(semester) || 1,
        exam_type: examType,
        year: Number(year) || new Date().getFullYear(),
        file_url: uploadRes.url,
        file_name: file.name,
        file_type: uploadRes.fileType || "pdf",
      });
      toast.success("Exam paper added successfully!");
      onOpenChange(false);
      setTitle("");
      setSubject("");
      setFile(null);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add exam paper.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload Exam Paper</DialogTitle>
          <DialogDescription>
            Add mid-term or semester previous question papers.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium">Paper Title *</Label>
            <Input
              placeholder="e.g. Mid-1 DBMS Question Paper 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Subject *</Label>
              <Input
                placeholder="e.g. DBMS"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Exam Type</Label>
              <Select value={examType} onValueChange={setExamType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mid">Mid Exam</SelectItem>
                  <SelectItem value="semester">Semester End Exam</SelectItem>
                  <SelectItem value="regular">Regular</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Semester</Label>
              <Select value={semester} onValueChange={setSemester}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      Semester {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Exam Year</Label>
              <Input
                type="number"
                placeholder="2026"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Department</Label>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Question Paper File *</Label>
            <Input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Exam Paper
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* Modal Form: Add Course */
function AddCourseDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState(
    "Computer Science & Engineering",
  );
  const [level, setLevel] = useState("Core Course");
  const [topics, setTopics] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);

  const handleGenerateModules = async () => {
    if (!youtubeUrl.trim() && !title.trim()) {
      toast.error("Enter a YouTube URL or Course Title first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await api.courses.generateModules({
        youtube_url: youtubeUrl.trim(),
        title: title.trim(),
        description: description.trim(),
        level,
      });
      const data = res?.data;
      if (data) {
        if (!title.trim() && data.title) setTitle(data.title);
        if (Array.isArray(data.topics) && data.topics.length > 0) {
          setTopics(data.topics.join(", "));
        }
        if (!description.trim() && data.description) {
          setDescription(data.description);
        }
        toast.success(`Generated ${data.topics?.length || 0} modules from video!`);
      }
    } catch (err) {
      toast.error(err.message || "Failed to generate modules");
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter Course Title.");
      return;
    }

    setSubmitting(true);
    try {
      const topicsArray = topics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      await coursesStore.addCourse({
        title: title.trim(),
        dept: department,
        level,
        topics:
          topicsArray.length > 0
            ? topicsArray
            : ["Foundations", "Core Units", "Practical Applications"],
        youtube_url: youtubeUrl.trim(),
        description:
          description.trim() ||
          `${title} course covering core curriculum concepts and practicals.`,
      });

      toast.success("Course saved to database catalog!");
      onOpenChange(false);
      setTitle("");
      setTopics("");
      setYoutubeUrl("");
      setDescription("");
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add course");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Course</DialogTitle>
          <DialogDescription>
            Add a new academic course to the syllabus directory.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium">Course Title *</Label>
            <Input
              placeholder="e.g. Artificial Intelligence & Expert Systems"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Level</Label>
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Core Course">Core Course</SelectItem>
                  <SelectItem value="Elective Course">
                    Elective Course
                  </SelectItem>
                  <SelectItem value="Advanced Course">
                    Advanced Course
                  </SelectItem>
                  <SelectItem value="Foundation">Foundation</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-medium">
                YouTube Video / Playlist URL
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateModules}
                disabled={generating}
                className="h-7 text-[11px] gap-1 text-primary border-primary/40 hover:bg-primary/10"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" />
                    Generate Modules (AI)
                  </>
                )}
              </Button>
            </div>
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=... or playlist URL"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">
              Key Topics (comma separated)
            </Label>
            <Input
              placeholder="Search Algorithms, Knowledge Rep, Machine Learning, Heuristics"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Description</Label>
            <Textarea
              placeholder="Overview of the course and objectives..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const readFileAsDataUrl = (file) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });

/* Modal Form: Add Roadmap */
function AddRoadmapDialog({ open, initialMode = "ai", onOpenChange, onSuccess }) {
  const [mode, setMode] = useState(initialMode);
  const [aiTopic, setAiTopic] = useState("");
  const [aiFocusArea, setAiFocusArea] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Software & IT");
  const [skills, setSkills] = useState("");
  const [summary, setSummary] = useState("");
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [generatedData, setGeneratedData] = useState(null);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode || "ai");
    }
  }, [open, initialMode]);

  const applyGeneratedResult = (data) => {
    if (!data) return;
    setGeneratedData(data);
    if (data.title) setTitle(data.title);
    if (data.category) setCategory(data.category);
    if (Array.isArray(data.primarySkills) && data.primarySkills.length > 0) {
      setSkills(data.primarySkills.join(", "));
    }
    if (data.summary) setSummary(data.summary);
  };

  const runRealtimeAiGeneration = async () => {
    const topicText = aiTopic.trim() || title.trim();
    if (!topicText) {
      toast.error("Enter a role or topic (e.g. 'Cloud & DevOps 2026' or 'GenAI Engineer').");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.career.generateRoadmap({
        topic: topicText,
        category,
        focusArea: aiFocusArea.trim() || undefined,
      });
      const data = res?.data;
      if (data) {
        applyGeneratedResult(data);
        const modeLabel = ["gemini", "groq", "openai", "openrouter"].includes(data.analysisMode)
          ? `AI Model (${data.analysisMode})`
          : "Curated Blueprint";
        toast.success(
          `Generated ${data.roadmapSteps?.length || 0} stages & real-time skills using ${modeLabel}!`
        );
      }
    } catch (err) {
      toast.error(err.message || "AI generation failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const runImageAnalysis = async ({ selectedFile, selectedUrl }) => {
    if (!selectedFile && !selectedUrl) {
      toast.error("Please upload an image or enter an image URL first.");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.career.analyzeRoadmapImage({
        file: selectedFile || undefined,
        imageUrl: !selectedFile ? selectedUrl : undefined,
        hintTitle: title.trim() || undefined,
        hintCategory: category || undefined,
      });
      const data = res?.data;
      if (data) {
        applyGeneratedResult(data);
        const modeLabel = ["gemini", "groq", "openai", "openrouter"].includes(data.analysisMode)
          ? `AI Vision (${data.analysisMode})`
          : "Smart Image OCR";
        toast.success(
          `Generated ${data.roadmapSteps?.length || 0} roadmap steps using ${modeLabel}! Review and publish.`
        );
      }
    } catch (err) {
      toast.error(err.message || "Could not analyze image automatically.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = async (e) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    if (f) {
      const dataUrl = await readFileAsDataUrl(f);
      setFilePreview(dataUrl);
      if (f.type.startsWith("image/")) {
        await runImageAnalysis({ selectedFile: f });
      }
    } else {
      setFilePreview(null);
      setGeneratedData(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let activeGenerated = generatedData;
    const candidateTopic = title.trim() || aiTopic.trim();

    if (!candidateTopic && !activeGenerated?.title) {
      toast.error("Please enter a role/topic or upload a roadmap image.");
      return;
    }

    setSubmitting(true);
    try {
      // If admin submitted in AI mode without clicking "Generate" first, generate automatically
      if (mode === "ai" && !activeGenerated && candidateTopic) {
        const genRes = await api.career.generateRoadmap({
          topic: candidateTopic,
          category,
          focusArea: aiFocusArea.trim() || undefined,
        });
        if (genRes?.data) {
          activeGenerated = genRes.data;
          applyGeneratedResult(genRes.data);
        }
      }

      const resolvedTitle = title.trim() || activeGenerated?.title || aiTopic.trim();
      let fileUrl = imageUrlInput.trim() || null;
      let fileName = imageUrlInput.trim() ? `${resolvedTitle} Roadmap` : null;
      let fileType = "image";
      let fileSize = null;

      if (file) {
        try {
          const uploadRes = await api.upload.uploadFile(file, "notes");
          if (uploadRes?.url) {
            fileUrl = uploadRes.url;
          }
        } catch (uploadErr) {
          console.warn("File upload fallback to data URL:", uploadErr.message);
        }
        if (!fileUrl || fileUrl.startsWith("blob:")) {
          fileUrl = filePreview || (await readFileAsDataUrl(file));
        }
        fileName = file.name;
        fileType = file.type.startsWith("image/") ? "image" : file.name.split(".").pop();
        fileSize = file.size;
      }

      const skillsArray = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await roadmapsStore.addRoadmap({
        title: resolvedTitle,
        category: activeGenerated?.category || category,
        summary:
          summary.trim() ||
          activeGenerated?.summary ||
          `Step-by-step career and skills roadmap for aspiring ${resolvedTitle}.`,
        coreSkills:
          skillsArray.length > 0
            ? skillsArray
            : activeGenerated?.primarySkills || ["Fundamentals", "Core Technologies", "Projects"],
        secondarySkills: activeGenerated?.secondarySkills || [],
        toolsAndFrameworks: activeGenerated?.toolsAndFrameworks || [],
        topRecruiters: activeGenerated?.topRecruiters || [
          "Industry Leaders",
          "Product Startups",
          "Global Tech Firms",
        ],
        recommendedCoursesInCollege: activeGenerated?.recommendedCoursesInCollege || [],
        projectIdeas: activeGenerated?.projectIdeas || [],
        roadmapSteps: activeGenerated?.roadmapSteps || [],
        analysisMode: activeGenerated?.analysisMode || null,
        file_url: fileUrl,
        file_name: fileName,
        file_type: fileType,
        file_size: fileSize,
      });

      toast.success("Career roadmap generated & published to Roadmaps page!");
      onOpenChange(false);
      setAiTopic("");
      setAiFocusArea("");
      setTitle("");
      setSkills("");
      setSummary("");
      setFile(null);
      setFilePreview(null);
      setImageUrlInput("");
      setGeneratedData(null);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to publish roadmap");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Generate & Publish Career Roadmap
          </DialogTitle>
          <DialogDescription>
            Generate real-time industry skills using an AI Model API or upload a roadmap diagram image.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => setMode("ai")}
              className={`rounded-md py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                mode === "ai"
                  ? "bg-background text-primary shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> AI Real-Time Skills
            </button>
            <button
              type="button"
              onClick={() => setMode("image")}
              className={`rounded-md py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                mode === "image"
                  ? "bg-background text-primary shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ImagePlus className="h-3.5 w-3.5" /> Upload Image
            </button>
          </div>

          {mode === "ai" ? (
            <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 space-y-2.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5 text-primary">
                <Cpu className="h-3.5 w-3.5" />
                AI Real-Time Industry Skills Generator
              </Label>
              <Input
                placeholder="Enter role or skill (e.g. GenAI Engineer, Full Stack Next.js, Kubernetes)"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                className="text-xs bg-background"
              />
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Optional focus (e.g. 2026 placement stack, system design, AWS)"
                  value={aiFocusArea}
                  onChange={(e) => setAiFocusArea(e.target.value)}
                  className="text-xs bg-background"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={analyzing}
                  onClick={runRealtimeAiGeneration}
                  className="shrink-0 text-xs gap-1.5 bg-hero-gradient text-white"
                >
                  {analyzing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {analyzing ? "Generating..." : "Generate"}
                </Button>
              </div>
              {analyzing && (
                <div className="flex items-center gap-2 text-xs text-primary font-medium py-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Querying AI model for real-time skills & roadmap stages...
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-semibold flex items-center gap-1.5 text-primary">
                  <UploadCloud className="h-3.5 w-3.5" />
                  Upload Roadmap Image (Auto-Generates Roadmap)
                </Label>
                {(file || imageUrlInput.trim()) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={analyzing}
                    onClick={() =>
                      runImageAnalysis({
                        selectedFile: file,
                        selectedUrl: imageUrlInput.trim(),
                      })
                    }
                    className="h-7 text-[11px] gap-1"
                  >
                    {analyzing ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3 text-primary" />
                    )}
                    {analyzing ? "Generating..." : "Regenerate"}
                  </Button>
                )}
              </div>
              <Input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="text-xs cursor-pointer bg-background"
              />
              {analyzing && (
                <div className="flex items-center gap-2 text-xs text-primary font-medium py-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing diagram image and generating roadmap structure...
                </div>
              )}
              {filePreview && (
                <div className="mt-2 rounded-lg border bg-background p-2 flex flex-col items-center">
                  <img
                    src={filePreview}
                    alt="Roadmap Preview"
                    className="max-h-36 object-contain rounded"
                  />
                </div>
              )}
              <div className="flex items-center gap-2 pt-1">
                <Input
                  placeholder="Or paste Image URL (https://example.com/roadmap.png)"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  className="text-xs bg-background"
                />
                {imageUrlInput.trim() && !file && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={analyzing}
                    onClick={() => runImageAnalysis({ selectedUrl: imageUrlInput.trim() })}
                    className="shrink-0 text-xs gap-1"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> Generate
                  </Button>
                )}
              </div>
            </div>
          )}

          {generatedData?.roadmapSteps?.length > 0 && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Generated {generatedData.roadmapSteps.length} Interactive Roadmap Stages
                </span>
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15">
                  {["gemini", "groq", "openai", "openrouter"].includes(generatedData.analysisMode)
                    ? `AI (${generatedData.analysisMode})`
                    : generatedData.analysisMode === "ocr"
                      ? "OCR Parser"
                      : "Blueprint"}
                </span>
              </div>
              <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                {generatedData.roadmapSteps.map((st, idx) => (
                  <div key={idx} className="text-[11px] bg-background/80 rounded border px-2.5 py-1.5">
                    <span className="font-semibold text-foreground">
                      {st.stepNumber || idx + 1}. {st.title}
                    </span>
                    {st.topics?.length > 0 && (
                      <span className="text-muted-foreground ml-1.5">
                        ({st.topics.slice(0, 4).map((t) => t.name).join(", ")}
                        {st.topics.length > 4 ? ` +${st.topics.length - 4}` : ""})
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Role / Roadmap Title *
              </Label>
              <Input
                placeholder="e.g. Cloud & DevOps Architect"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required={!aiTopic.trim()}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Software & IT">Software & IT</SelectItem>
                  <SelectItem value="AI & Data">AI & Data</SelectItem>
                  <SelectItem value="Cyber & Cloud">Cyber & Cloud</SelectItem>
                  <SelectItem value="Hardware & Core">
                    Hardware & Core
                  </SelectItem>
                  <SelectItem value="Civil & Structural">
                    Civil & Structural
                  </SelectItem>
                  <SelectItem value="Government & Higher Studies">
                    Government & Higher Studies
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">
              Key Skills (comma separated)
            </Label>
            <Input
              placeholder="Docker, Kubernetes, AWS, Terraform, CI/CD, Linux"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Role Summary</Label>
            <Textarea
              placeholder="Describe what an engineer in this role builds..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
            />
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || analyzing} className="gap-1.5">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Publishing..." : "Publish to Roadmaps Page"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* Modal Form: Upload / Change Roadmap Image */
function UploadRoadmapImageDialog({ roadmap, open, onOpenChange, onSuccess }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(roadmap?.file_url || null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [generatedData, setGeneratedData] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (roadmap) {
      setPreview(roadmap.file_url || null);
      setImageUrlInput(roadmap.file_url || "");
      setFile(null);
      setGeneratedData(null);
      setAutoGenerate(true);
    }
  }, [roadmap]);

  const runAnalysis = async ({ selectedFile, selectedUrl }) => {
    if (!selectedFile && !selectedUrl) return null;
    setAnalyzing(true);
    try {
      const res = await api.career.analyzeRoadmapImage({
        file: selectedFile || undefined,
        imageUrl: !selectedFile ? selectedUrl : undefined,
        hintTitle: roadmap?.title,
        hintCategory: roadmap?.category,
      });
      if (res?.data) {
        setGeneratedData(res.data);
        toast.success(`Generated ${res.data.roadmapSteps?.length || 0} roadmap steps from image!`);
        return res.data;
      }
    } catch (err) {
      toast.error(err.message || "Could not analyze image");
    } finally {
      setAnalyzing(false);
    }
    return null;
  };

  const handleFileChange = async (e) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      const dataUrl = await readFileAsDataUrl(f);
      setPreview(dataUrl);
      if (autoGenerate && f.type.startsWith("image/")) {
        await runAnalysis({ selectedFile: f });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!roadmap) return;
    setSubmitting(true);
    try {
      let finalUrl = imageUrlInput.trim() || roadmap.file_url || null;
      let fileName = roadmap.file_name || `${roadmap.title} Roadmap`;
      let fileType = "image";
      let fileSize = roadmap.file_size || null;

      if (file) {
        try {
          const uploadRes = await api.upload.uploadFile(file, "notes");
          if (uploadRes?.url) {
            finalUrl = uploadRes.url;
            fileName = file.name;
            fileType = file.type.startsWith("image/") ? "image" : file.name.split(".").pop();
            fileSize = file.size;
          }
        } catch (err) {
          console.warn("Upload fallback to local preview:", err.message);
          finalUrl = preview;
          fileName = file.name;
          fileType = file.type.startsWith("image/") ? "image" : file.name.split(".").pop();
          fileSize = file.size;
        }
      }

      if (!finalUrl) {
        toast.error("Please choose an image file or paste an image URL.");
        setSubmitting(false);
        return;
      }

      let resolvedGenerated = generatedData;
      if (autoGenerate && !resolvedGenerated) {
        resolvedGenerated = await runAnalysis({
          selectedFile: file,
          selectedUrl: !file ? finalUrl : undefined,
        });
      }

      const updatePayload = {
        file_url: finalUrl,
        file_name: fileName,
        file_type: fileType,
        file_size: fileSize,
      };

      if (autoGenerate && resolvedGenerated) {
        updatePayload.summary = resolvedGenerated.summary || roadmap.summary;
        updatePayload.primarySkills = resolvedGenerated.primarySkills?.length
          ? resolvedGenerated.primarySkills
          : roadmap.primarySkills;
        updatePayload.secondarySkills = resolvedGenerated.secondarySkills || roadmap.secondarySkills;
        updatePayload.toolsAndFrameworks = resolvedGenerated.toolsAndFrameworks?.length
          ? resolvedGenerated.toolsAndFrameworks
          : roadmap.toolsAndFrameworks;
        updatePayload.topRecruiters = resolvedGenerated.topRecruiters?.length
          ? resolvedGenerated.topRecruiters
          : roadmap.topRecruiters;
        updatePayload.recommendedCoursesInCollege = resolvedGenerated.recommendedCoursesInCollege || [];
        updatePayload.projectIdeas = resolvedGenerated.projectIdeas || roadmap.projectIdeas;
        updatePayload.roadmapSteps = resolvedGenerated.roadmapSteps || [];
        updatePayload.analysisMode = resolvedGenerated.analysisMode || null;
      }

      await roadmapsStore.updateRoadmap(roadmap.id, updatePayload);

      toast.success(
        resolvedGenerated
          ? `Image & ${resolvedGenerated.roadmapSteps?.length || 0} generated roadmap steps updated for "${roadmap.title}"!`
          : `Roadmap image updated for "${roadmap.title}"!`
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to update roadmap image");
    } finally {
      setSubmitting(false);
    }
  };

  if (!roadmap) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-primary" /> Upload Image & Generate Roadmap
          </DialogTitle>
          <DialogDescription>
            Upload or replace the diagram image for{" "}
            <strong className="text-foreground">{roadmap.title}</strong> to automatically update its roadmap steps on the Roadmaps page.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {preview && (
            <div className="relative rounded-lg border bg-muted/30 p-2 flex flex-col items-center justify-center overflow-hidden">
              <img
                src={preview}
                alt="Preview"
                className="max-h-48 max-w-full rounded object-contain shadow-xs border bg-background"
                onError={() => {}}
              />
              <span className="text-[11px] text-muted-foreground mt-1.5">
                Current Image Preview
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Choose Image File</Label>
            <Input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              className="text-xs cursor-pointer"
            />
            <p className="text-[10px] text-muted-foreground">
              PNG, JPG, JPEG, WebP diagrams — automatically extracts stages & skills
            </p>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-border"></div>
            <span className="flex-shrink mx-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              Or Image URL
            </span>
            <div className="flex-grow border-t border-border"></div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Direct Image URL</Label>
            <div className="flex items-center gap-2">
              <Input
                placeholder="https://example.com/roadmap-diagram.png"
                value={imageUrlInput}
                onChange={(e) => {
                  setImageUrlInput(e.target.value);
                  if (e.target.value.trim().startsWith("http")) {
                    setPreview(e.target.value.trim());
                  }
                }}
                className="text-xs"
              />
              {(file || imageUrlInput.trim()) && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={analyzing}
                  onClick={() =>
                    runAnalysis({
                      selectedFile: file,
                      selectedUrl: !file ? imageUrlInput.trim() : undefined,
                    })
                  }
                  className="shrink-0 text-xs gap-1"
                >
                  {analyzing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                  )}
                  Generate
                </Button>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border bg-primary/5 border-primary/20 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={autoGenerate}
              onChange={(e) => setAutoGenerate(e.target.checked)}
              className="mt-0.5 rounded border-primary text-primary"
            />
            <div className="text-xs">
              <span className="font-semibold text-foreground block">
                Auto-generate & update roadmap steps from image
              </span>
              <span className="text-muted-foreground text-[11px]">
                Extracts skills, summary, and interactive stages to update on the Roadmaps page.
              </span>
            </div>
          </label>

          {analyzing && (
            <div className="flex items-center gap-2 text-xs text-primary font-medium">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing image and generating roadmap stages...
            </div>
          )}

          {generatedData?.roadmapSteps?.length > 0 && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-1.5">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Ready: {generatedData.roadmapSteps.length} generated stages ({generatedData.primarySkills?.slice(0, 4).join(", ")})
              </div>
              <div className="max-h-24 overflow-y-auto space-y-1">
                {generatedData.roadmapSteps.map((st, idx) => (
                  <div key={idx} className="text-[11px] text-muted-foreground truncate">
                    {st.stepNumber || idx + 1}. <strong className="text-foreground">{st.title}</strong> — {st.topics?.map((t) => t.name).join(", ")}
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || analyzing} className="gap-1.5">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Updating..." : "Save & Update Roadmap"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* Modal Form: Add Library Resource */
function AddLibraryDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [resourceType, setResourceType] = useState("book");
  const [department, setDepartment] = useState("All Departments");
  const [badge, setBadge] = useState("Standard Textbook");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      toast.error("Please enter Resource Title and Access URL.");
      return;
    }

    setSubmitting(true);
    try {
      await libraryStore.addLibraryItem({
        title: title.trim(),
        author: author.trim(),
        resource_type: resourceType,
        department,
        category: "General",
        badge: badge.trim(),
        url: url.trim(),
        description: description.trim() || `${title} educational reference resource.`,
      });

      toast.success("Library resource saved to database!");
      onOpenChange(false);
      setTitle("");
      setAuthor("");
      setUrl("");
      setDescription("");
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add library resource");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Library Resource</DialogTitle>
          <DialogDescription>
            Add an academic book, national digital portal, or open research repository to the database.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium">Resource Title *</Label>
            <Input
              placeholder="e.g. Introduction to Algorithms (CLRS)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Author / Institution</Label>
              <Input
                placeholder="e.g. Cormen, Leiserson or IIT Kharagpur"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Resource Type</Label>
              <Select value={resourceType} onValueChange={setResourceType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="book">Textbook / Book</SelectItem>
                  <SelectItem value="portal">National / Global Portal</SelectItem>
                  <SelectItem value="paper">Research Paper / Journal</SelectItem>
                  <SelectItem value="syllabus">Curriculum Handout</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Departments">All Departments</SelectItem>
                  {DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Badge / Tag</Label>
              <Input
                placeholder="e.g. Govt of India, Recommended"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Access / Reading URL *</Label>
            <Input
              type="url"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Description</Label>
            <Textarea
              placeholder="Brief description of the textbook or digital repository..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save to Database"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminPanelPage;
