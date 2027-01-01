import { useState, useEffect } from "react";
import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getStoredToken, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { fetchNotesWithProfiles, fetchExamPapersWithProfiles } from "@/lib/noteQueries";
import { coursesStore } from "@/lib/coursesStore";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { studentPerksStore } from "@/lib/studentPerksStore";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { AdminDeleteDialog } from "@/components/admin/AdminDeleteDialog";
import { Shield, FileText, BookOpen, Compass, Library, Award, Bot, Loader2 } from "lucide-react";
import { toast } from "sonner";

const ADMIN_TABS = new Set([
  "notes",
  "drive-links",
  "papers",
  "question-bank",
  "courses",
  "roadmaps",
  "college-books",
  "student-perks",
  "visual-represent",
  "mock-viva",
  "live-updates",
  "student-search",
]);

const AdminPanelPage = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [isTogglingGlobalAi, setIsTogglingGlobalAi] = useState(false);
  const [togglingYearAi, setTogglingYearAi] = useState(null);

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return (
      sessionStorage.getItem("campusorbit_admin_auth") === "true" &&
      !!getStoredToken()
    );
  });

  // Backwards-compatibility: redirect legacy /admin?tab=... URLs to their dedicated page route
  useEffect(() => {
    const rawTab = searchParams.get("tab");
    if (rawTab) {
      const targetTab = rawTab === "users" || !ADMIN_TABS.has(rawTab) ? "notes" : rawTab;
      navigate(`/admin/${targetTab}`, { replace: true });
    }
  }, [searchParams, navigate]);

  const pathSegment = location.pathname.replace(/^\/admin\/?/, "").split("/")[0];
  const activeTab = ADMIN_TABS.has(pathSegment) ? pathSegment : "notes";

  const handleTabChange = (value) => {
    navigate(`/admin/${value}`);
  };

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [collegeBooksList, setCollegeBooksList] = useState([]);
  const [collegeBooksTotal, setCollegeBooksTotal] = useState(0);

  // Database lists for courses & roadmaps
  const [coursesList, setCoursesList] = useState(() =>
    coursesStore.getCourses(),
  );
  const [roadmapsList, setRoadmapsList] = useState(() =>
    roadmapsStore.getRoadmaps(),
  );
  const [perksList, setPerksList] = useState(() =>
    studentPerksStore.getStudentPerks(),
  );

  useEffect(() => {
    if (isAuthenticated) {
      coursesStore.fetchCourses().then(setCoursesList);
      roadmapsStore.fetchRoadmaps().then(setRoadmapsList);
      studentPerksStore.fetchStudentPerks().then(setPerksList);
      api.library
        .getCollegeBooks({ limit: 100 })
        .then((res) => {
          if (res?.success) {
            setCollegeBooksList(res.data || []);
            setCollegeBooksTotal(res.total ?? (res.data?.length || 0));
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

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

  const { data: vivaBankData } = useQuery({
    queryKey: ["viva-questions-bank"],
    queryFn: async () => {
      const res = await api.viva.list();
      return {
        items: res?.data || [],
        maxCapacity: res?.maxCapacity || 100,
        sessionSize: res?.sessionSize || 5,
      };
    },
    enabled: isAuthenticated,
  });
  const vivaQuestionsList = vivaBankData?.items || [];
  const vivaMaxCapacity = vivaBankData?.maxCapacity || 100;
  const vivaSessionSize = vivaBankData?.sessionSize || 5;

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

  const { data: aiSettingsData } = useQuery({
    queryKey: ["admin-ai-settings"],
    queryFn: async () => {
      const res = await api.admin.getAiSettings();
      return (
        res?.data || {
          globalAiEnabled: true,
          yearAiEnabled: { 1: true, 2: true, 3: true, 4: true },
        }
      );
    },
    enabled: isAuthenticated,
  });
  const globalAiEnabled = aiSettingsData?.globalAiEnabled !== false;
  const yearAiEnabled = {
    1: aiSettingsData?.yearAiEnabled?.[1] ?? aiSettingsData?.yearAiEnabled?.["1"] ?? true,
    2: aiSettingsData?.yearAiEnabled?.[2] ?? aiSettingsData?.yearAiEnabled?.["2"] ?? true,
    3: aiSettingsData?.yearAiEnabled?.[3] ?? aiSettingsData?.yearAiEnabled?.["3"] ?? true,
    4: aiSettingsData?.yearAiEnabled?.[4] ?? aiSettingsData?.yearAiEnabled?.["4"] ?? true,
  };

  const handleToggleGlobalAi = async () => {
    const nextValue = !globalAiEnabled;
    setIsTogglingGlobalAi(true);
    try {
      const res = await api.admin.updateAiSettings({ globalAiEnabled: nextValue });
      queryClient.setQueryData(["admin-ai-settings"], (old) => ({
        globalAiEnabled: res?.data?.globalAiEnabled ?? nextValue,
        yearAiEnabled: res?.data?.yearAiEnabled || old?.yearAiEnabled || yearAiEnabled,
      }));
      toast.success(
        res?.message ||
          (nextValue
            ? "AI features turned ON for all eligible users."
            : "AI features turned OFF globally for all users."),
      );
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsTogglingGlobalAi(false);
    }
  };

  const handleToggleYearAi = async (year) => {
    const current = yearAiEnabled[year] !== false;
    const nextValue = !current;
    setTogglingYearAi(year);
    try {
      const res = await api.admin.updateAiSettings({ year, enabled: nextValue });
      queryClient.setQueryData(["admin-ai-settings"], (old) => ({
        globalAiEnabled: res?.data?.globalAiEnabled ?? old?.globalAiEnabled ?? globalAiEnabled,
        yearAiEnabled: res?.data?.yearAiEnabled || { ...yearAiEnabled, [year]: nextValue },
      }));
      toast.success(
        res?.message ||
          `AI features turned ${nextValue ? "ON" : "OFF"} for Year ${year} students.`,
      );
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setTogglingYearAi(null);
    }
  };

  const handleAdminLogout = async () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("campusorbit_admin_auth");
    await signOut();
  };

  // Show login gate if not authenticated
  if (!isAuthenticated) {
    return <AdminLoginGate onSuccess={() => setIsAuthenticated(true)} />;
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
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleGlobalAi}
            disabled={isTogglingGlobalAi}
            title="Master switch to enable or disable AI features for all users"
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border h-9 rounded-md px-3 ${
              globalAiEnabled
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                : "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
            }`}
          >
            {isTogglingGlobalAi ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bot className="h-4 w-4" />
            )}
            <span>Global AI: {globalAiEnabled ? "ON" : "OFF"}</span>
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

      {/* Year-wise AI Access Controls */}
      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-3">
        <div className="mr-2 flex items-center gap-2 text-sm font-medium text-foreground">
          <Bot className="h-4 w-4 text-primary" />
          <span>Year-wise AI Access:</span>
        </div>
        {[1, 2, 3, 4].map((yr) => {
          const isOn = yearAiEnabled[yr] !== false;
          const isLoading = togglingYearAi === yr;
          return (
            <button
              key={yr}
              type="button"
              onClick={() => handleToggleYearAi(yr)}
              disabled={isLoading}
              title={
                !globalAiEnabled
                  ? `Global AI is OFF. Turning Year ${yr} ${isOn ? "OFF" : "ON"} will apply once Global AI is turned back ON.`
                  : `Click to turn AI features ${isOn ? "OFF" : "ON"} for Year ${yr} students`
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                isOn
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                  : "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
              }`}
            >
              {isLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : null}
              <span>Year {yr}: {isOn ? "ON" : "OFF"}</span>
            </button>
          );
        })}
        {!globalAiEnabled && (
          <span className="ml-auto text-xs font-medium text-destructive">
            Global AI is OFF — paused for all years
          </span>
        )}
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
            <Compass className="h-4 w-4 text-emerald-500" /> Open Source & Software Repository
          </div>
          <p className="mt-1 text-2xl font-bold">{roadmapsList.length}</p>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("college-books")}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === "college-books"
              ? "border-primary ring-1 ring-primary/30"
              : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Library className="h-4 w-4 text-indigo-500" /> College Library
          </div>
          <p className="mt-1 text-2xl font-bold">{collegeBooksTotal}</p>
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
            { value: "drive-links", label: "Drive Links" },
            { value: "papers", label: `Resources (${examPapersList.length})` },
            {
              value: "question-bank",
              label: `Question Bank (${questionBanksList.length})`,
            },
            { value: "courses", label: `Free Courses (${coursesList.length})` },
            {
              value: "roadmaps",
              label: `Open Source & Software Repository (${roadmapsList.length})`,
            },
            {
              value: "college-books",
              label: `College Library (${collegeBooksTotal})`,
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
              label: `Mock Viva (${vivaQuestionsList.length})`,
            },
            {
              value: "live-updates",
              label: "Live Updates",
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

        <Outlet
          context={{
            allNotes,
            notesLoading,
            examPapersList,
            papersLoading,
            questionBanksList,
            questionBanksLoading,
            coursesList,
            setCoursesList,
            roadmapsList,
            setRoadmapsList,
            collegeBooksList,
            setCollegeBooksList,
            collegeBooksTotal,
            setCollegeBooksTotal,
            perksList,
            setPerksList,
            visualRepresentList,
            vivaQuestionsList,
            vivaMaxCapacity,
            vivaSessionSize,
            trackedStudents,
            studentsLoading,
            globalAiEnabled,
            yearAiEnabled,
            setDeleteConfirm,
          }}
        />
      </div>

      <AdminDeleteDialog
        deleteConfirm={deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
      />
    </div>
  );
};

export default AdminPanelPage;
