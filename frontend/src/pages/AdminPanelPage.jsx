import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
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
import { studentPerksStore } from "@/lib/studentPerksStore";
import { ContentTable } from "@/components/admin/ContentTable";
import { AddNoteDialog } from "@/components/admin/AddNoteDialog";
import { AddExamPaperDialog } from "@/components/admin/AddExamPaperDialog";
import { AddCourseDialog } from "@/components/admin/AddCourseDialog";
import { AddRoadmapDialog } from "@/components/admin/AddRoadmapDialog";
import { AddLibraryDialog } from "@/components/admin/AddLibraryDialog";
import { AddStudentPerkDialog } from "@/components/admin/AddStudentPerkDialog";
import { ImportStudentsDialog } from "@/components/admin/ImportStudentsDialog";
import { AddUserDialog } from "@/components/admin/AddUserDialog";
import { AddVisualRepresentDialog } from "@/components/admin/AddVisualRepresentDialog";
import { DEPARTMENTS } from "@/components/admin/adminConstants";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  ExternalLink,
  Sparkles,
  RefreshCw,
  Search,
  X,
  FileSpreadsheet,
  TrendingUp,
  UserPlus,
  Presentation,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const AdminPanelPage = () => {
  const { refreshSession, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "notes";
  const handleTabChange = (value) => {
    setSearchParams({ tab: value }, { replace: true });
  };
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
  const [isAddLibraryOpen, setIsAddLibraryOpen] = useState(false);
  const [isAddPerkOpen, setIsAddPerkOpen] = useState(false);
  const [isImportStudentsOpen, setIsImportStudentsOpen] = useState(false);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isAddVisualOpen, setIsAddVisualOpen] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentDeptFilter, setStudentDeptFilter] = useState("all");
  const [studentYearFilter, setStudentYearFilter] = useState("all");
  const [studentSourceFilter, setStudentSourceFilter] = useState("all");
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
  const [perksList, setPerksList] = useState(() =>
    studentPerksStore.getStudentPerks(),
  );

  const queryClient = useQueryClient();

  useEffect(() => {
    if (isAuthenticated) {
      coursesStore.fetchCourses().then(setCoursesList);
      roadmapsStore.fetchRoadmaps().then(setRoadmapsList);
      libraryStore.fetchLibraryItems().then(setLibraryList);
      studentPerksStore.fetchStudentPerks().then(setPerksList);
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
        toolsAndFrameworks:
          generated.toolsAndFrameworks || roadmap.toolsAndFrameworks,
        topRecruiters: generated.topRecruiters || roadmap.topRecruiters,
        recommendedCoursesInCollege:
          generated.recommendedCoursesInCollege || [],
        projectIdeas: generated.projectIdeas || roadmap.projectIdeas,
        roadmapSteps: generated.roadmapSteps || [],
        analysisMode: generated.analysisMode || null,
      });

      const updated = await roadmapsStore.fetchRoadmaps();
      setRoadmapsList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
      toast.success(
        `Updated "${roadmap.title}" with ${generated.roadmapSteps?.length || 0} real-time skills stages (${generated.analysisMode})!`,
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

  const { data: visualRepresentList = [] } = useQuery({
    queryKey: ["visual-represent-items"],
    queryFn: async () => {
      const res = await api.visualRepresent.list();
      return res?.data || [];
    },
    enabled: isAuthenticated,
  });

  const handleDeleteVisualItem = async (itemId) => {
    try {
      await api.visualRepresent.delete(itemId);
      queryClient.invalidateQueries({ queryKey: ["visual-represent-items"] });
      toast.success("Visual representation deleted.");
    } catch (err) {
      toast.error(err.message || "Failed to delete visual representation.");
    }
  };

  const { data: allProfiles = [], isLoading: profilesLoading } = useQuery({
    queryKey: ["admin-all-profiles"],
    queryFn: async () => {
      const res = await api.profiles.list();
      return res.data || [];
    },
    enabled: isAuthenticated,
  });

  const { data: trackedStudents = [], isLoading: studentsLoading } = useQuery({
    queryKey: ["admin-student-tracking"],
    queryFn: async () => {
      try {
        const res = await api.admin.getStudentTracking();
        if (Array.isArray(res?.data)) return res.data;
      } catch (err) {
        console.warn("Falling back to profiles + students list:", err?.message);
      }
      const [profilesRes, studentsRes] = await Promise.allSettled([
        api.profiles.list(),
        api.admin.getStudents(),
      ]);
      const profiles =
        profilesRes.status === "fulfilled" ? profilesRes.value?.data || [] : [];
      const students =
        studentsRes.status === "fulfilled" ? studentsRes.value?.data || [] : [];
      const profileEmails = new Set(
        profiles
          .map((p) => String(p.email || "").trim().toLowerCase())
          .filter(Boolean)
      );
      const mappedProfiles = profiles.map((p) => ({
        id: p.user_id || p.id,
        profile_id: p.id,
        user_id: p.user_id,
        source: "profile",
        full_name: p.full_name || "Student Member",
        email: p.email || "",
        department: p.department || "",
        year: p.year || null,
        avatar_url: p.avatar_url || null,
        bio: p.bio || "",
        skills: Array.isArray(p.skills) ? p.skills : [],
        github_url: p.github_url || "",
        linkedin_url: p.linkedin_url || "",
        twitter_url: p.twitter_url || "",
        website_url: p.website_url || "",
        enrolled_courses: [],
        tracking: {
          profileCompletion: 0,
          completedFieldsCount: 0,
          totalFieldsCount: 10,
          performanceScore: 0,
          performanceTier: "Needs Attention",
        },
      }));
      const mappedStudents = students
        .filter((s) => {
          const semail = String(s.email_id || s.email || "").trim().toLowerCase();
          return !semail || !profileEmails.has(semail);
        })
        .map((s) => ({
          id: `dir_${s.id || s.email_id}`,
          student_id: s.id || s.email_id,
          source: "directory",
          roll_number: s.roll_number || "",
          full_name: s.full_name || "Student",
          email: s.email_id || s.email || "",
          phone_number: s.phone_number || "",
          department: s.department || "",
          year: s.year || null,
          enrolled_courses: Array.isArray(s.enrolled_courses) ? s.enrolled_courses : [],
          tracking: {
            profileCompletion: 0,
            completedFieldsCount: 0,
            totalFieldsCount: 10,
            performanceScore: 0,
            performanceTier: "Needs Attention",
          },
        }));
      return [...mappedProfiles, ...mappedStudents];
    },
    enabled: isAuthenticated,
  });

  const filteredStudents = trackedStudents.filter((s) => {
    const query = studentSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      (s.roll_number || "").toLowerCase().includes(query) ||
      (s.full_name || "").toLowerCase().includes(query) ||
      (s.email || "").toLowerCase().includes(query) ||
      (s.phone_number || "").toLowerCase().includes(query) ||
      (s.department || "").toLowerCase().includes(query) ||
      (s.year ? `year ${s.year}` : "").includes(query) ||
      (s.bio || "").toLowerCase().includes(query) ||
      (s.github_url || "").toLowerCase().includes(query) ||
      (s.linkedin_url || "").toLowerCase().includes(query) ||
      (s.twitter_url || "").toLowerCase().includes(query) ||
      (s.website_url || "").toLowerCase().includes(query) ||
      (Array.isArray(s.skills) &&
        s.skills.some((sk) => String(sk).toLowerCase().includes(query))) ||
      (Array.isArray(s.enrolled_courses) &&
        s.enrolled_courses.some((c) =>
          String(c).toLowerCase().includes(query),
        ));

    const matchesDept =
      studentDeptFilter === "all" || s.department === studentDeptFilter;

    const matchesYear =
      studentYearFilter === "all" || String(s.year || "") === studentYearFilter;

    const matchesSource =
      studentSourceFilter === "all" ||
      (studentSourceFilter === "profile" && s.source !== "directory") ||
      (studentSourceFilter === "directory" && s.source === "directory");

    return matchesSearch && matchesDept && matchesYear && matchesSource;
  });

  const hasStudentFilters =
    studentSearch.trim() !== "" ||
    studentDeptFilter !== "all" ||
    studentYearFilter !== "all" ||
    studentSourceFilter !== "all";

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
      setLoginError(
        "This account does not have admin privileges in user_roles.",
      );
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
    try {
      await coursesStore.deleteCourse(courseId);
      setCoursesList((prev) => prev.filter((c) => c.id !== courseId));
      const updated = await coursesStore.fetchCourses();
      setCoursesList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-courses"] });
      toast.success("Course deleted successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to delete course.");
    }
  };

  const handleDeleteRoadmap = async (roadmapId) => {
    try {
      await roadmapsStore.deleteRoadmap(roadmapId);
      setRoadmapsList((prev) => prev.filter((r) => r.id !== roadmapId));
      const updated = await roadmapsStore.fetchRoadmaps();
      setRoadmapsList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
      toast.success("Roadmap deleted successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to delete roadmap.");
    }
  };

  const handleDeleteLibraryItem = async (itemId) => {
    try {
      await libraryStore.deleteLibraryItem(itemId);
      setLibraryList((prev) => prev.filter((item) => item.id !== itemId));
      const updated = await libraryStore.fetchLibraryItems();
      setLibraryList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-library-items"] });
      toast.success("Library item deleted successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to delete library item.");
    }
  };

  const handleDeleteStudentPerk = async (perkId) => {
    try {
      await studentPerksStore.deleteStudentPerk(perkId);
      setPerksList((prev) => prev.filter((p) => p.id !== perkId));
      const updated = await studentPerksStore.fetchStudentPerks();
      setPerksList(updated);
      queryClient.invalidateQueries({ queryKey: ["student-perks"] });
      toast.success("Student perk deleted successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to delete student perk");
    }
  };

  const handleDeleteStudent = async (studentId) => {
    try {
      await api.admin.deleteStudent(studentId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-students"] });
      queryClient.invalidateQueries({ queryKey: ["admin-student-tracking"] });
      toast.success("Student deleted successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to delete student.");
    }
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
          <Button
            variant={activeTab === "student-search" ? "default" : "outline"}
            size="sm"
            onClick={() => handleTabChange("student-search")}
            className="gap-1.5"
          >
            <Search className="h-3.5 w-3.5" />
            Student Search
          </Button>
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
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="mb-6 flex-wrap h-auto min-h-10 gap-1 justify-start">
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
          <TabsTrigger value="student-perks">
            Student Perks ({perksList.length})
          </TabsTrigger>
          <TabsTrigger value="visual-represent">
            Visual Represent ({visualRepresentList.length})
          </TabsTrigger>
          <TabsTrigger value="student-search">
            Student Search ({trackedStudents.length})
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">
                Curriculum & Technical Courses
              </h2>
              <p className="text-xs text-muted-foreground">
                Select &quot;NPTEL Video Course&quot; as the level when adding a
                course to list it under NPTEL Video Courses.
              </p>
            </div>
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
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          `${c.title || ""} ${c.provider || ""} ${c.level || ""}`
                            .toLowerCase()
                            .includes("nptel")
                            ? "bg-primary/15 text-primary"
                            : "bg-muted"
                        }`}
                      >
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
                Generate real-time skills roadmaps via AI.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => setIsAddRoadmapOpen(true)}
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
                  <TableHead>Roadmap Steps</TableHead>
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
                      {Array.isArray(r.roadmapSteps) &&
                      r.roadmapSteps.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <Sparkles className="h-3 w-3" />{" "}
                          {r.roadmapSteps.length} Steps
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No steps yet
                        </span>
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
                    <TableCell
                      colSpan={7}
                      className="text-center py-8 text-muted-foreground"
                    >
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
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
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
                                This will remove &ldquo;{item.title}&rdquo; from
                                the database library catalog.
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

        {/* Student Perks Tab */}
        <TabsContent value="student-perks" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Student Email Perks &amp; Free AI Tools
            </h2>
            <Button
              size="sm"
              onClick={() => setIsAddPerkOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Student Perk
            </Button>
          </div>
          <div className="rounded-xl border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tool / Offer</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Badge</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {perksList.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center py-8 text-muted-foreground text-sm"
                    >
                      No student perks in database yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  perksList.map((perk) => (
                    <TableRow key={perk.id}>
                      <TableCell>
                        <div className="font-medium text-sm">{perk.name}</div>
                        {perk.provider && (
                          <div className="text-xs text-muted-foreground">
                            {perk.provider}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium uppercase">
                          {perk.category || "ai"}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {perk.badge || "Free for Students"}
                      </TableCell>
                      <TableCell>
                        <a
                          href={perk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </TableCell>
                      <TableCell className="text-right">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete Student Perk?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove &ldquo;{perk.name}&rdquo; from
                                the Student Email Perks page.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleDeleteStudentPerk(perk.id)}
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

        {/* Visual Represent Tab */}
        <TabsContent value="visual-represent" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Presentation className="h-5 w-5 text-primary" />
              Visual Represent Resources
            </h2>
            <Button
              size="sm"
              onClick={() => setIsAddVisualOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Visual
            </Button>
          </div>
          <div className="rounded-xl border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Resource URL</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visualRepresentList.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="text-center py-8 text-muted-foreground text-sm"
                    >
                      No visual representations added yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  visualRepresentList.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="font-medium text-sm">{item.title}</div>
                      </TableCell>
                      <TableCell>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline max-w-xs truncate"
                        >
                          <span className="truncate">{item.url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </TableCell>
                      <TableCell className="text-right">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete Visual Representation?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove &ldquo;{item.title}&rdquo; from
                                the Visual Represent page.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleDeleteVisualItem(item.id)}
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

        {/* Student Search Tab */}
        <TabsContent value="student-search" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                Student Search & Tracking
              </h2>
              <p className="text-xs text-muted-foreground">
                Search students across all profile inputs (name, department,
                year, bio, skills, GitHub/LinkedIn/portfolio) & directory
                records, and view complete performance tracking below their
                profile.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <Button
                size="sm"
                onClick={() => setIsAddUserOpen(true)}
                className="gap-1.5"
              >
                <UserPlus className="h-4 w-4" /> Create User
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsImportStudentsOpen(true)}
                className="gap-1.5"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Import
                Excel
              </Button>
            </div>
          </div>

          {/* Student Search & Filters */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, roll no, skills, bio, department, GitHub, LinkedIn, email, or courses..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="pl-9 pr-9"
              />
              {studentSearch && (
                <button
                  type="button"
                  onClick={() => setStudentSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <Select
              value={studentDeptFilter}
              onValueChange={setStudentDeptFilter}
            >
              <SelectTrigger className="w-full md:w-[210px]">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={studentYearFilter}
              onValueChange={setStudentYearFilter}
            >
              <SelectTrigger className="w-full md:w-[130px]">
                <SelectValue placeholder="All Years" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                <SelectItem value="1">Year 1</SelectItem>
                <SelectItem value="2">Year 2</SelectItem>
                <SelectItem value="3">Year 3</SelectItem>
                <SelectItem value="4">Year 4</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={studentSourceFilter}
              onValueChange={setStudentSourceFilter}
            >
              <SelectTrigger className="w-full md:w-[160px]">
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Students</SelectItem>
                <SelectItem value="profile">Registered Profiles</SelectItem>
                <SelectItem value="directory">Directory Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasStudentFilters && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Showing {filteredStudents.length} of {trackedStudents.length}{" "}
                students
              </span>
              <button
                type="button"
                onClick={() => {
                  setStudentSearch("");
                  setStudentDeptFilter("all");
                  setStudentYearFilter("all");
                  setStudentSourceFilter("all");
                }}
                className="text-primary hover:underline font-medium"
              >
                Clear filters
              </button>
            </div>
          )}

          {studentsLoading ? (
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          ) : (
            <div className="space-y-6">
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Department & Year</TableHead>
                      <TableHead>Skills & Bio</TableHead>
                      <TableHead>Profile Inputs</TableHead>
                      <TableHead>Performance</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStudents.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center py-8 text-muted-foreground"
                        >
                          {hasStudentFilters
                            ? "No students match your search criteria."
                            : 'No student profiles or records found yet. Students appear here as they register or when you click "Import Excel".'}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredStudents.map((s) => {
                        const studentDetailUrl = `/admin/students/${encodeURIComponent(s.id)}`;
                        const initials = (s.full_name || "ST")
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()
                          .slice(0, 2);
                        return (
                          <TableRow
                            key={s.id}
                            onClick={() => navigate(studentDetailUrl)}
                            className="cursor-pointer transition-colors hover:bg-muted/40"
                          >
                            <TableCell>
                              <div className="flex items-center gap-3 min-w-[200px]">
                                <Avatar className="h-9 w-9 border">
                                  <AvatarImage
                                    src={s.avatar_url || undefined}
                                    className="object-cover"
                                  />
                                  <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                                    {initials}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <div className="font-medium truncate">
                                    {s.full_name || "—"}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground truncate">
                                    {s.roll_number ? (
                                      <span className="font-mono text-primary mr-1.5">
                                        {s.roll_number}
                                      </span>
                                    ) : null}
                                    {s.email ||
                                      (s.source === "directory"
                                        ? "Directory record"
                                        : "Registered user")}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm max-w-[200px]">
                              <div className="truncate">
                                {s.department || "—"}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {s.year ? `Year ${s.year}` : "Year not set"}
                              </div>
                            </TableCell>
                            <TableCell className="max-w-[240px]">
                              {Array.isArray(s.skills) &&
                              s.skills.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {s.skills.slice(0, 3).map((skill) => (
                                    <span
                                      key={skill}
                                      className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium"
                                    >
                                      {skill}
                                    </span>
                                  ))}
                                  {s.skills.length > 3 && (
                                    <span className="text-[11px] text-muted-foreground">
                                      +{s.skills.length - 3}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground truncate block">
                                  {s.bio || "—"}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <Badge
                                variant="outline"
                                className="text-xs font-medium"
                              >
                                {s.tracking?.profileCompletion ?? 0}% (
                                {s.tracking?.completedFieldsCount ?? 0}/
                                {s.tracking?.totalFieldsCount ?? 10})
                              </Badge>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <TrendingUp className="h-3.5 w-3.5 text-primary" />
                                <span className="font-semibold text-sm tabular-nums">
                                  {s.tracking?.performanceScore ?? 0}/100
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  {s.tracking?.performanceTier ||
                                    "Needs Attention"}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell
                              className="text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs px-2.5"
                                  onClick={() => navigate(studentDetailUrl)}
                                >
                                  Profile &amp; Track
                                </Button>
                                {s.student_id && (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                        title="Delete Directory Record"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>
                                          Delete "{s.full_name}" (
                                          {s.roll_number})?
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                          This will remove this student
                                          directory record from Student Search.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>
                                          Cancel
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                          onClick={() =>
                                            handleDeleteStudent(s.student_id)
                                          }
                                        >
                                          Delete
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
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
        onOpenChange={setIsAddRoadmapOpen}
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
          queryClient.invalidateQueries({
            queryKey: ["database-library-items"],
          });
        }}
      />

      {/* ================= MODAL: ADD STUDENT PERK ================= */}
      <AddStudentPerkDialog
        open={isAddPerkOpen}
        onOpenChange={setIsAddPerkOpen}
        onSuccess={async () => {
          const updated = await studentPerksStore.fetchStudentPerks();
          setPerksList(updated);
          queryClient.invalidateQueries({ queryKey: ["student-perks"] });
        }}
      />

      {/* ================= MODAL: IMPORT STUDENTS EXCEL ================= */}
      <ImportStudentsDialog
        open={isImportStudentsOpen}
        onOpenChange={setIsImportStudentsOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-students"] });
          queryClient.invalidateQueries({
            queryKey: ["admin-student-tracking"],
          });
        }}
      />

      {/* ================= MODAL: CREATE STUDENT USER ================= */}
      <AddUserDialog
        open={isAddUserOpen}
        onOpenChange={setIsAddUserOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-profiles"] });
          queryClient.invalidateQueries({ queryKey: ["admin-all-students"] });
          queryClient.invalidateQueries({
            queryKey: ["admin-student-tracking"],
          });
        }}
      />

      {/* ================= MODAL: ADD VISUAL REPRESENT ================= */}
      <AddVisualRepresentDialog
        open={isAddVisualOpen}
        onOpenChange={setIsAddVisualOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["visual-represent-items"] });
        }}
      />
    </div>
  );
};

export default AdminPanelPage;
