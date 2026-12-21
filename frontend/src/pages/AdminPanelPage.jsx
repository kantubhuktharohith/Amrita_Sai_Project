import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage, getStoredToken } from "@/lib/api";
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
import { AddQuestionBankDialog } from "@/components/admin/AddQuestionBankDialog";
import { AddCourseDialog } from "@/components/admin/AddCourseDialog";
import { AddRoadmapDialog } from "@/components/admin/AddRoadmapDialog";
import { AddLibraryDialog } from "@/components/admin/AddLibraryDialog";
import { AddStudentPerkDialog } from "@/components/admin/AddStudentPerkDialog";
import { ImportStudentsDialog } from "@/components/admin/ImportStudentsDialog";
import { AddUserDialog } from "@/components/admin/AddUserDialog";
import { AddVisualRepresentDialog } from "@/components/admin/AddVisualRepresentDialog";
import { AddVivaDumpDialog } from "@/components/admin/AddVivaDumpDialog";
import { DEPARTMENTS } from "@/components/admin/adminConstants";
import {
  Loader2,
  Trash2,
  Shield,
  FileText,
  Lock,
  Eye,
  EyeOff,
  Plus,
  BookOpen,
  Compass,
  Library,
  ExternalLink,
  RefreshCw,
  Search,
  X,
  FileSpreadsheet,
  TrendingUp,
  UserPlus,
  Presentation,
  Mic,
  Award,
} from "lucide-react";
import { toast } from "sonner";

const AdminPanelPage = () => {
  const { refreshSession, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") || "notes";
  const activeTab = rawTab === "users" ? "notes" : rawTab;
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
  const [isAddQuestionBankOpen, setIsAddQuestionBankOpen] = useState(false);
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [isAddRoadmapOpen, setIsAddRoadmapOpen] = useState(false);
  const [isAddLibraryOpen, setIsAddLibraryOpen] = useState(false);
  const [isAddPerkOpen, setIsAddPerkOpen] = useState(false);
  const [isImportStudentsOpen, setIsImportStudentsOpen] = useState(false);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isAddVisualOpen, setIsAddVisualOpen] = useState(false);
  const [isAddVivaOpen, setIsAddVivaOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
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
      toast.error(getGenericErrorMessage(err));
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

  const { data: questionBanksList = [], isLoading: questionBanksLoading } =
    useQuery({
      queryKey: ["question-banks"],
      queryFn: async () => {
        const res = await api.questionBanks.list();
        return res?.data || [];
      },
      enabled: isAuthenticated,
    });

  const examPapersList = allPapers;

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
      toast.error(getGenericErrorMessage(err));
    }
  };

  const { data: vivaBankData } = useQuery({
    queryKey: ["viva-questions-bank"],
    queryFn: async () => {
      const res = await api.viva.list();
      return {
        items: res?.data || [],
        maxCapacity: res?.maxCapacity || 50,
      };
    },
    enabled: isAuthenticated,
  });
  const vivaQuestionsList = vivaBankData?.items || [];
  const vivaMaxCapacity = vivaBankData?.maxCapacity || 50;

  const handleDeleteVivaQuestion = async (id) => {
    try {
      await api.viva.delete(id);
      queryClient.invalidateQueries({ queryKey: ["viva-questions-bank"] });
      toast.success("Viva question deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleClearVivaBank = async () => {
    try {
      await api.viva.clearAll();
      queryClient.invalidateQueries({ queryKey: ["viva-questions-bank"] });
      toast.success("Mock Viva question bank cleared.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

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
          .map((p) =>
            String(p.email || "")
              .trim()
              .toLowerCase(),
          )
          .filter(Boolean),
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
          const semail = String(s.email_id || s.email || "")
            .trim()
            .toLowerCase();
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
          enrolled_courses: Array.isArray(s.enrolled_courses)
            ? s.enrolled_courses
            : [],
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
      const res = await api.auth.adminLogin({
        identifier: enteredId,
        password: adminPassword,
      });
      if (res?.success && res?.session?.access_token) {
        await refreshSession();
        setIsAuthenticated(true);
        sessionStorage.setItem("campusorbit_admin_auth", "true");
        toast.success("Welcome, Admin!");
        return;
      }
      setLoginError("Invalid admin credentials.");
    } catch (err) {
      setLoginError(getGenericErrorMessage(err));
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
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleDeletePaper = async (paperId) => {
    try {
      await api.examPapers.delete(paperId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-papers"] });
      queryClient.invalidateQueries({ queryKey: ["exam-papers"] });
      toast.success("Exam paper deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleDeleteQuestionBank = async (id) => {
    try {
      await api.questionBanks.delete(id);
      queryClient.invalidateQueries({ queryKey: ["question-banks"] });
      toast.success("Question bank deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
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
      toast.error(getGenericErrorMessage(err));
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
      toast.error(getGenericErrorMessage(err));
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
      toast.error(getGenericErrorMessage(err));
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
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleDeleteStudent = async (studentId) => {
    try {
      await api.admin.deleteStudent(studentId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-students"] });
      queryClient.invalidateQueries({ queryKey: ["admin-student-tracking"] });
      toast.success("Student deleted successfully.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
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
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                Admin Login
              </h2>
              <p className="text-xs text-muted-foreground">
                Enter your admin credentials to access the panel
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="admin-id"
                  className="text-sm font-medium leading-none"
                >
                  Admin ID / Email
                </label>
                <input
                  id="admin-id"
                  type="text"
                  placeholder="Enter admin email or ID"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  autoFocus
                  required
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="admin-password"
                  className="text-sm font-medium leading-none"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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

              <button
                type="submit"
                disabled={isLoggingIn}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 px-4 py-2 w-full bg-hero-gradient text-white font-semibold h-10"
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
              </button>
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
            <h1 className="font-display text-2xl font-semibold">
              Admin Management Hub
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage Academics, Resources, Question Bank, Free Courses, Course
              Roadmaps, Technical Bodies, Student Perks, Visual Represent, and
              Mock Viva
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleTabChange("student-search")}
            className={`inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 rounded-md px-3 gap-1.5 ${
              activeTab === "student-search"
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Student Search
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => handleTabChange("notes")}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === "notes" ? "border-primary ring-1 ring-primary/30" : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <FileText className="h-4 w-4" /> Academics
          </div>
          <p className="mt-1 text-2xl font-bold">{allNotes.length}</p>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("papers")}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === "papers" ? "border-primary ring-1 ring-primary/30" : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <FileText className="h-4 w-4 text-amber-500" /> Resources
          </div>
          <p className="mt-1 text-2xl font-bold">{examPapersList.length}</p>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("courses")}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === "courses" ? "border-primary ring-1 ring-primary/30" : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <BookOpen className="h-4 w-4 text-primary" /> Free Courses
          </div>
          <p className="mt-1 text-2xl font-bold">{coursesList.length}</p>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("roadmaps")}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === "roadmaps" ? "border-primary ring-1 ring-primary/30" : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Compass className="h-4 w-4 text-emerald-500" /> Course Roadmaps
          </div>
          <p className="mt-1 text-2xl font-bold">{roadmapsList.length}</p>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("library")}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === "library" ? "border-primary ring-1 ring-primary/30" : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Library className="h-4 w-4 text-indigo-500" /> Technical Bodies
          </div>
          <p className="mt-1 text-2xl font-bold">{libraryList.length}</p>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("student-perks")}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === "student-perks"
              ? "border-primary ring-1 ring-primary/30"
              : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Award className="h-4 w-4 text-violet-500" /> Student Perks
          </div>
          <p className="mt-1 text-2xl font-bold">{perksList.length}</p>
        </button>
      </div>

      {/* Main Tabs */}
      <div>
        <div
          role="tablist"
          className="inline-flex items-center rounded-md bg-muted p-1 text-muted-foreground mb-6 flex-wrap h-auto min-h-10 gap-1 justify-start"
        >
          {[
            { value: "notes", label: `Academics (${allNotes.length})` },
            { value: "papers", label: `Resources (${examPapersList.length})` },
            {
              value: "question-bank",
              label: `Question Bank (${questionBanksList.length})`,
            },
            { value: "courses", label: `Free Courses (${coursesList.length})` },
            {
              value: "roadmaps",
              label: `Course Roadmaps (${roadmapsList.length})`,
            },
            {
              value: "library",
              label: `Technical Bodies (${libraryList.length})`,
            },
            {
              value: "student-perks",
              label: `Student Perks (${perksList.length})`,
            },
            {
              value: "visual-represent",
              label: `Visual Represent (${visualRepresentList.length})`,
            },
            {
              value: "mock-viva",
              label: `Mock Viva (${vivaQuestionsList.length}/${vivaMaxCapacity})`,
            },
            {
              value: "student-search",
              label: `Student Search (${trackedStudents.length})`,
            },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.value}
              onClick={() => handleTabChange(tab.value)}
              className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeTab === tab.value
                  ? "bg-background text-foreground shadow-sm"
                  : "hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Academics (Notes) Tab */}
        {activeTab === "notes" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">Academics — Notes</h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">Academics</span>{" "}
                  (`/academics` &amp; `/browse`)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddNoteOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Upload Note
                </button>
              </div>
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
          </div>
        )}

        {/* Resources (Exam Papers) Tab */}
        {activeTab === "papers" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">
                  Resources — Exam Papers
                </h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">Resources</span>{" "}
                  (`/resources` &amp; `/exam-papers`)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddPaperOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Upload Exam Paper
                </button>
              </div>
            </div>
            {papersLoading ? (
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            ) : (
              <ContentTable
                items={examPapersList}
                type="papers"
                onDelete={handleDeletePaper}
              />
            )}
          </div>
        )}

        {/* Question Bank Tab */}
        {activeTab === "question-bank" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-primary" />
                  Question Bank
                </h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">
                    Resources → Question Bank
                  </span>{" "}
                  (`/resources?tab=question-bank`)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddQuestionBankOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Upload Question Bank
                </button>
              </div>
            </div>
            {questionBanksLoading ? (
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            ) : (
              <ContentTable
                items={questionBanksList}
                type="papers"
                onDelete={handleDeleteQuestionBank}
              />
            )}
          </div>
        )}

        {/* Free Courses Tab */}
        {activeTab === "courses" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">Free Courses</h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">
                    Free Courses
                  </span>{" "}
                  (`/courses`). Select &quot;NPTEL Video Course&quot; as the
                  level to list it under NPTEL Video Courses.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCourseOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Add New Course
                </button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Course Code
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Title
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Department
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Semester
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Level
                    </th>
                    <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {coursesList.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b transition-colors hover:bg-muted/50"
                    >
                      <td className="p-4 align-middle font-mono font-semibold text-primary">
                        {c.code || "—"}
                      </td>
                      <td className="p-4 align-middle font-medium max-w-[220px] truncate">
                        {c.title}
                      </td>
                      <td className="p-4 align-middle text-sm max-w-[200px] truncate">
                        {c.dept}
                      </td>
                      <td className="p-4 align-middle text-sm">
                        {c.semester ? `Sem ${c.semester}` : "—"}
                      </td>
                      <td className="p-4 align-middle">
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
                      </td>
                      <td className="p-4 align-middle text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              title: `Delete "${c.title}"?`,
                              description:
                                "This will remove this course from the courses catalog.",
                              destructive: false,
                              onConfirm: () => handleDeleteCourse(c.id),
                            })
                          }
                          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-destructive hover:bg-destructive/10"
                          title="Delete Course"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Course Roadmaps Tab */}
        {activeTab === "roadmaps" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Course Roadmaps</h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">
                    Course Roadmaps
                  </span>{" "}
                  (`/roadmaps`). Generate real-time skills roadmaps via AI.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddRoadmapOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5 text-xs bg-hero-gradient text-white"
                >
                  AI Generate Roadmap
                </button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Role Title
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Category
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Roadmap Steps
                    </th>
                    <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {roadmapsList.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b transition-colors hover:bg-muted/50"
                    >
                      <td className="p-4 align-middle font-medium max-w-[220px] truncate">
                        {r.title}
                      </td>
                      <td className="p-4 align-middle text-sm">
                        <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                          {r.category || "Engineering"}
                        </span>
                      </td>
                      <td className="p-4 align-middle text-sm">
                        {Array.isArray(r.roadmapSteps) &&
                        r.roadmapSteps.length > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {r.roadmapSteps.length} Steps
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No steps yet
                          </span>
                        )}
                      </td>
                      <td className="p-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={refreshingRoadmapId === r.id}
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-amber-600 hover:bg-amber-500/10"
                            title="Generate / Refresh Real-Time AI Skills Roadmap"
                            onClick={() => handleRefreshRoadmapWithAI(r)}
                          >
                            {refreshingRoadmapId === r.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </button>
                          <Link
                            to={`/roadmap/${r.id}`}
                            target="_blank"
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-8 w-8 text-muted-foreground hover:text-foreground"
                            title="View on Roadmaps Page"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                title: `Delete "${r.title}"?`,
                                description:
                                  "This will remove this roadmap from the career guidance portal.",
                                destructive: false,
                                onConfirm: () => handleDeleteRoadmap(r.id),
                              })
                            }
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Delete Roadmap"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Technical Bodies Tab */}
        {activeTab === "library" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">Technical Bodies</h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">
                    Technical Bodies
                  </span>{" "}
                  (`/technical-bodies`)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddLibraryOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Add Resource
                </button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Title
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Author / Org
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Type
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Department
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Category / Badge
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      URL
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground w-[80px]">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {libraryList.length === 0 ? (
                    <tr className="border-b transition-colors hover:bg-muted/50">
                      <td
                        colSpan={7}
                        className="p-4 align-middle text-center py-8 text-muted-foreground"
                      >
                        No library resources in database yet.
                      </td>
                    </tr>
                  ) : (
                    libraryList.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b transition-colors hover:bg-muted/50"
                      >
                        <td className="p-4 align-middle font-medium max-w-[220px] truncate">
                          {item.title}
                        </td>
                        <td className="p-4 align-middle text-sm max-w-[160px] truncate">
                          {item.author || "—"}
                        </td>
                        <td className="p-4 align-middle">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted">
                            {item.resource_type || item.resourceType || "book"}
                          </span>
                        </td>
                        <td className="p-4 align-middle text-sm max-w-[160px] truncate">
                          {item.department || "All Departments"}
                        </td>
                        <td className="p-4 align-middle text-sm">
                          {item.badge || item.category || "—"}
                        </td>
                        <td className="p-4 align-middle text-xs text-primary max-w-[150px] truncate">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline"
                          >
                            {item.url}
                          </a>
                        </td>
                        <td className="p-4 align-middle">
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                title: "Delete Library Resource?",
                                description: `This will remove "${item.title}" from the database library catalog.`,
                                destructive: true,
                                onConfirm: () =>
                                  handleDeleteLibraryItem(item.id),
                              })
                            }
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-10 w-10 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Student Perks Tab */}
        {activeTab === "student-perks" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">Student Perks</h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">
                    Student Perks
                  </span>{" "}
                  (`/student-perks`)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddPerkOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Add Student Perk
                </button>
              </div>
            </div>
            <div className="rounded-xl border bg-card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Tool / Offer
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Category
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Badge
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      URL
                    </th>
                    <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {perksList.length === 0 ? (
                    <tr className="border-b transition-colors hover:bg-muted/50">
                      <td
                        colSpan={5}
                        className="p-4 align-middle text-center py-8 text-muted-foreground text-sm"
                      >
                        No student perks in database yet.
                      </td>
                    </tr>
                  ) : (
                    perksList.map((perk) => (
                      <tr
                        key={perk.id}
                        className="border-b transition-colors hover:bg-muted/50"
                      >
                        <td className="p-4 align-middle">
                          <div className="font-medium text-sm">{perk.name}</div>
                          {perk.provider && (
                            <div className="text-xs text-muted-foreground">
                              {perk.provider}
                            </div>
                          )}
                        </td>
                        <td className="p-4 align-middle">
                          <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium uppercase">
                            {perk.category || "ai"}
                          </span>
                        </td>
                        <td className="p-4 align-middle text-xs text-muted-foreground">
                          {perk.badge || "Free for Students"}
                        </td>
                        <td className="p-4 align-middle">
                          <a
                            href={perk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                        <td className="p-4 align-middle text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                title: "Delete Student Perk?",
                                description: `This will remove "${perk.name}" from the Student Email Perks page.`,
                                destructive: true,
                                onConfirm: () =>
                                  handleDeleteStudentPerk(perk.id),
                              })
                            }
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Visual Represent Tab */}
        {activeTab === "visual-represent" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Presentation className="h-5 w-5 text-primary" />
                  Visual Represent
                </h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">
                    Visual Represent
                  </span>{" "}
                  (`/visual-represent`)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddVisualOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Add Visual
                </button>
              </div>
            </div>
            <div className="rounded-xl border bg-card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Title
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Resource URL
                    </th>
                    <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visualRepresentList.length === 0 ? (
                    <tr className="border-b transition-colors hover:bg-muted/50">
                      <td
                        colSpan={3}
                        className="p-4 align-middle text-center py-8 text-muted-foreground text-sm"
                      >
                        No visual representations added yet.
                      </td>
                    </tr>
                  ) : (
                    visualRepresentList.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b transition-colors hover:bg-muted/50"
                      >
                        <td className="p-4 align-middle">
                          <div className="font-medium text-sm">
                            {item.title}
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline max-w-xs truncate"
                          >
                            <span className="truncate">{item.url}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </td>
                        <td className="p-4 align-middle text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                title: "Delete Visual Representation?",
                                description: `This will remove "${item.title}" from the Visual Represent page.`,
                                destructive: true,
                                onConfirm: () =>
                                  handleDeleteVisualItem(item.id),
                              })
                            }
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Mock Viva Tab */}
        {activeTab === "mock-viva" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Mic className="h-5 w-5 text-primary" />
                  AI Tools — Mock Viva ({vivaQuestionsList.length}/{vivaMaxCapacity})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Connected to{" "}
                  <span className="font-medium text-foreground">AI Tools</span>{" "}
                  (`/ai-tools` &amp; `/mock-viva`). Dump up to {vivaMaxCapacity}{" "}
                  questions; students receive 5 random questions per viva session.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {vivaQuestionsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteConfirm({
                        title: "Clear All Viva Questions?",
                        description: `This will remove all ${vivaQuestionsList.length} questions from the Mock Lab Viva bank.`,
                        destructive: true,
                        onConfirm: handleClearVivaBank,
                      })
                    }
                    className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors border border-input bg-background hover:bg-accent text-destructive h-9 rounded-md px-3 gap-1.5"
                  >
                    <Trash2 className="h-4 w-4" /> Clear Bank
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAddVivaOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Dump / Add Questions
                </button>
              </div>
            </div>
            <div className="rounded-xl border bg-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                      #
                    </th>
                    <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                      Question
                    </th>
                    <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                      Subject
                    </th>
                    <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                      Branch
                    </th>
                    <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                      Difficulty
                    </th>
                    <th className="h-11 px-4 align-middle font-medium text-muted-foreground text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {vivaQuestionsList.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-muted-foreground text-sm"
                      >
                        No admin viva questions dumped yet. Click{" "}
                        <strong>Dump / Add Questions</strong> to upload up to{" "}
                        {vivaMaxCapacity} questions.
                      </td>
                    </tr>
                  ) : (
                    vivaQuestionsList.map((item, idx) => (
                      <tr
                        key={item.id}
                        className="border-b transition-colors hover:bg-muted/50"
                      >
                        <td className="p-4 align-middle font-mono text-xs text-muted-foreground">
                          {idx + 1}
                        </td>
                        <td className="p-4 align-middle max-w-md">
                          <div className="font-medium text-xs sm:text-sm line-clamp-2">
                            {item.question}
                          </div>
                        </td>
                        <td className="p-4 align-middle text-xs whitespace-nowrap">
                          {item.subject}
                        </td>
                        <td className="p-4 align-middle text-xs text-muted-foreground whitespace-nowrap">
                          {item.branch}
                        </td>
                        <td className="p-4 align-middle">
                          <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                            {item.difficulty}
                          </span>
                        </td>
                        <td className="p-4 align-middle text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                title: "Delete Viva Question?",
                                description: `This will remove "${item.question.slice(0, 80)}" from the Mock Viva bank.`,
                                destructive: true,
                                onConfirm: () =>
                                  handleDeleteVivaQuestion(item.id),
                              })
                            }
                            className="inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Student Search Tab */}
        {activeTab === "student-search" && (
          <div className="space-y-4">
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
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
                >
                  <UserPlus className="h-4 w-4" /> Create User
                </button>
                <button
                  type="button"
                  onClick={() => setIsImportStudentsOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 gap-1.5"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />{" "}
                  Import Excel
                </button>
              </div>
            </div>

            {/* Student Search & Filters */}
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  placeholder="Search by name, roll no, skills, bio, department, GitHub, LinkedIn, email, or courses..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 pr-9 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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

              <select
                value={studentDeptFilter}
                onChange={(e) => setStudentDeptFilter(e.target.value)}
                aria-label="Filter by department"
                className="flex h-10 w-full md:w-[210px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="all">All Departments</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              <select
                value={studentYearFilter}
                onChange={(e) => setStudentYearFilter(e.target.value)}
                aria-label="Filter by year"
                className="flex h-10 w-full md:w-[130px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="all">All Years</option>
                <option value="1">Year 1</option>
                <option value="2">Year 2</option>
                <option value="3">Year 3</option>
                <option value="4">Year 4</option>
              </select>

              <select
                value={studentSourceFilter}
                onChange={(e) => setStudentSourceFilter(e.target.value)}
                aria-label="Filter by source"
                className="flex h-10 w-full md:w-[160px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="all">All Students</option>
                <option value="profile">Registered Profiles</option>
                <option value="directory">Directory Only</option>
              </select>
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
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b transition-colors hover:bg-muted/50">
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                          Student
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                          Department & Year
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                          Skills & Bio
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                          Profile Inputs
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                          Performance
                        </th>
                        <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.length === 0 ? (
                        <tr className="border-b transition-colors hover:bg-muted/50">
                          <td
                            colSpan={6}
                            className="p-4 align-middle text-center py-8 text-muted-foreground"
                          >
                            {hasStudentFilters
                              ? "No students match your search criteria."
                              : 'No student profiles or records found yet. Students appear here as they register or when you click "Import Excel".'}
                          </td>
                        </tr>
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
                            <tr
                              key={s.id}
                              onClick={() => navigate(studentDetailUrl)}
                              className="border-b cursor-pointer transition-colors hover:bg-muted/40"
                            >
                              <td className="p-4 align-middle">
                                <div className="flex items-center gap-3 min-w-[200px]">
                                  <div className="relative flex shrink-0 overflow-hidden rounded-full h-9 w-9 border">
                                    {s.avatar_url ? (
                                      <img
                                        src={s.avatar_url}
                                        alt={s.full_name || "Student"}
                                        className="aspect-square h-full w-full object-cover"
                                      />
                                    ) : (
                                      <span className="flex h-full w-full items-center justify-center rounded-full text-xs font-semibold bg-primary/10 text-primary">
                                        {initials}
                                      </span>
                                    )}
                                  </div>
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
                              </td>
                              <td className="p-4 align-middle text-sm max-w-[200px]">
                                <div className="truncate">
                                  {s.department || "—"}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {s.year ? `Year ${s.year}` : "Year not set"}
                                </div>
                              </td>
                              <td className="p-4 align-middle max-w-[240px]">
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
                              </td>
                              <td className="p-4 align-middle whitespace-nowrap">
                                <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors text-foreground text-xs font-medium">
                                  {s.tracking?.profileCompletion ?? 0}% (
                                  {s.tracking?.completedFieldsCount ?? 0}/
                                  {s.tracking?.totalFieldsCount ?? 10})
                                </span>
                              </td>
                              <td className="p-4 align-middle whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <TrendingUp className="h-3.5 w-3.5 text-primary" />
                                  <span className="font-semibold text-sm tabular-nums">
                                    {s.tracking?.performanceScore ?? 0}/100
                                  </span>
                                  <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors border-transparent bg-secondary text-secondary-foreground text-[10px]">
                                    {s.tracking?.performanceTier ||
                                      "Needs Attention"}
                                  </span>
                                </div>
                              </td>
                              <td
                                className="p-4 align-middle text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md h-7 text-xs px-2.5"
                                    onClick={() => navigate(studentDetailUrl)}
                                  >
                                    Profile &amp; Track
                                  </button>
                                  {s.student_id && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteConfirm({
                                          title: `Delete "${s.full_name}" (${s.roll_number})?`,
                                          description:
                                            "This will remove this student directory record from Student Search.",
                                          destructive: true,
                                          onConfirm: () =>
                                            handleDeleteStudent(s.student_id),
                                        })
                                      }
                                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-destructive hover:bg-destructive/10"
                                      title="Delete Directory Record"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur p-4"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-foreground">
                {deleteConfirm.title}
              </h3>
              <p className="text-sm text-muted-foreground">
                {deleteConfirm.description}
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 gap-2 sm:gap-0">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const confirmFn = deleteConfirm.onConfirm;
                  setDeleteConfirm(null);
                  confirmFn();
                }}
                className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 ${
                  deleteConfirm.destructive
                    ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
                }`}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD NOTE ================= */}
      <AddNoteDialog
        open={isAddNoteOpen}
        onOpenChange={setIsAddNoteOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-notes"] });
          queryClient.invalidateQueries({ queryKey: ["notes"] });
          queryClient.invalidateQueries({ queryKey: ["top-notes"] });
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

      {/* ================= MODAL: ADD QUESTION BANK ================= */}
      <AddQuestionBankDialog
        open={isAddQuestionBankOpen}
        onOpenChange={setIsAddQuestionBankOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["question-banks"] });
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
          queryClient.invalidateQueries({
            queryKey: ["visual-represent-items"],
          });
        }}
      />

      {/* ================= MODAL: MOCK VIVA BULK DUMP ================= */}
      <AddVivaDumpDialog
        open={isAddVivaOpen}
        onOpenChange={setIsAddVivaOpen}
        currentCount={vivaQuestionsList.length}
        maxCapacity={vivaMaxCapacity}
        onSuccess={() => {
          queryClient.invalidateQueries({
            queryKey: ["viva-questions-bank"],
          });
        }}
      />
    </div>
  );
};

export default AdminPanelPage;
