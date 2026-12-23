import { useState, useEffect, lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  matchPath,
} from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { ThemeProvider } from "@/components/ThemeProvider";
import TopNavbar from "@/components/TopNavbar";
import Sidebar from "@/components/Sidebar";
import MobileBottomNav from "@/components/MobileBottomNav";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Toaster } from "sonner";
import { SpeedInsights } from "@vercel/speed-insights/react";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
const BrowsePage = lazy(() => import("./pages/BrowsePage"));
const BrowseExamPapersPage = lazy(() => import("./pages/BrowseExamPapersPage"));
const UploadPage = lazy(() => import("./pages/UploadPage"));
const UploadExamPaperPage = lazy(() => import("./pages/UploadExamPaperPage"));
const NoteDetailPage = lazy(() => import("./pages/NoteDetailPage"));
const ExamPaperDetailPage = lazy(() => import("./pages/ExamPaperDetailPage"));
const DocumentViewerPage = lazy(() => import("./pages/DocumentViewerPage"));
const MyUploadsPage = lazy(() => import("./pages/MyUploadsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const CareerGuidancePage = lazy(() => import("./pages/CareerGuidancePage"));
const InterviewPrepPage = lazy(() => import("./pages/InterviewPrepPage"));
const MockInterviewPage = lazy(() => import("./pages/MockInterviewPage"));
const MockInterviewSessionPage = lazy(
  () => import("./pages/MockInterviewSessionPage"),
);
const MockVivaPage = lazy(() => import("./pages/MockVivaPage"));
const ResumeBuilderPage = lazy(() => import("./pages/ResumeBuilderPage"));
const RoadmapDetailPage = lazy(() => import("./pages/RoadmapDetailPage"));
const TechNewsPage = lazy(() => import("./pages/TechNewsPage"));
const AdminPanelPage = lazy(() => import("./pages/AdminPanelPage"));
const AdminNotesPage = lazy(() => import("./pages/admin/AdminNotesPage"));
const AdminExamPapersPage = lazy(
  () => import("./pages/admin/AdminExamPapersPage"),
);
const AdminQuestionBankPage = lazy(
  () => import("./pages/admin/AdminQuestionBankPage"),
);
const AdminCoursesPage = lazy(() => import("./pages/admin/AdminCoursesPage"));
const AdminRoadmapsPage = lazy(() => import("./pages/admin/AdminRoadmapsPage"));
const AdminCollegeBooksPage = lazy(
  () => import("./pages/admin/AdminCollegeBooksPage"),
);
const AdminStudentPerksPage = lazy(
  () => import("./pages/admin/AdminStudentPerksPage"),
);
const AdminVisualRepresentPage = lazy(
  () => import("./pages/admin/AdminVisualRepresentPage"),
);
const AdminMockVivaPage = lazy(() => import("./pages/admin/AdminMockVivaPage"));
const AdminStudentSearchPage = lazy(
  () => import("./pages/admin/AdminStudentSearchPage"),
);
const AdminStudentDetailPage = lazy(
  () => import("./pages/AdminStudentDetailPage"),
);
const CoursesPage = lazy(() => import("./pages/CoursesPage"));
const CourseViewerPage = lazy(() => import("./pages/CourseViewerPage"));
const GuidedLabsPage = lazy(() => import("./pages/GuidedLabsPage"));
const VirtualLabsPage = lazy(() => import("./pages/VirtualLabsPage"));
const VisualRepresentPage = lazy(() => import("./pages/VisualRepresentPage"));
const TeachmintClassPage = lazy(() => import("./pages/TeachmintClassPage"));
const AcademicsPage = lazy(() => import("./pages/AcademicsPage"));
const ResourcesPage = lazy(() => import("./pages/ResourcesPage"));
const AiToolsPage = lazy(() => import("./pages/AiToolsPage"));
const LibraryPage = lazy(() => import("./pages/LibraryPage"));
const StudentPerksPage = lazy(() => import("./pages/StudentPerksPage"));
const TechJobsPage = lazy(() => import("./pages/TechJobsPage"));
const AnalysisPage = lazy(() => import("./pages/AnalysisPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

const SITE_ORIGIN = "https://amritasaiinteractive.vercel.app";

const ROUTE_META = [
  {
    path: "/",
    title: "Amrita Sai Interactive — CampusOrbit Student Portal",
    desc: "Access Amrita Sai Institute study notes, previous exam papers, free courses, digital library, and career roadmaps.",
  },
  {
    path: "/academics",
    title: "Academics | Amrita Sai Interactive",
    desc: "Access Class Notes and Teachmint Class live & recorded academic sessions.",
  },
  {
    path: "/resources",
    title: "Resources | Amrita Sai Interactive",
    desc: "Browse Exam Papers and Question Banks across engineering departments.",
  },
  {
    path: "/ai-tools",
    title: "AI Tools | Amrita Sai Interactive",
    desc: "Practice with Mock Lab Viva, Mock Interview, Resume Builder, and Resume Analyzer.",
  },
  {
    path: "/browse",
    title: "Browse Academic Notes | Amrita Sai Interactive",
    desc: "Browse and download semester-wise study notes and academic materials for Amrita Sai Institute.",
  },
  {
    path: "/teachmint-class",
    title: "Teachmint Class | Amrita Sai Interactive",
    desc: "Join Teachmint online classrooms, live lectures, and recorded academic sessions.",
  },
  {
    path: "/exam-papers",
    title: "Exam Papers Archive | Amrita Sai Interactive",
    desc: "Access previous year question papers and exam resources across engineering departments.",
  },
  {
    path: "/courses",
    title: "Free Courses | Amrita Sai Interactive",
    desc: "Explore structured video courses and track your learning progress.",
  },
  {
    path: "/guided-labs",
    title: "Guided Labs | Amrita Sai Interactive",
    desc: "Practice with interactive cloud sandboxes, AI notebooks, coding labs, and virtual electronics simulators.",
  },
  {
    path: "/virtual-labs",
    title: "Virtual Labs | Amrita Sai Interactive",
    desc: "Run engineering virtual labs, circuit simulators, IoT boards, and science experiments online.",
  },
  {
    path: "/visual-represent",
    title: "Visual Represent | Amrita Sai Interactive",
    desc: "Explore interactive visual diagrams, algorithm animations, and concept explainers.",
  },
  {
    path: "/technical-bodies",
    title: "Technical Bodies | Amrita Sai Interactive",
    desc: "Discover technical bodies, reference repositories, and campus resources.",
  },
  {
    path: "/student-perks",
    title: "Student Email Perks & Free AI Tools | Amrita Sai Interactive",
    desc: "Explore free AI tools, cloud credits, developer packs, and software perks unlocked with your student email.",
  },
  {
    path: "/tech-jobs",
    title: "Tech Jobs & Resume Matcher | Amrita Sai Interactive",
    desc: "Upload your resume to get matched tech job roles, skill gaps, and live software job openings.",
  },
  {
    path: "/roadmaps",
    title: "Course & Career Roadmaps | Amrita Sai Interactive",
    desc: "Follow step-by-step developer and engineering career roadmaps.",
  },
  {
    path: "/interview-prep",
    title: "Interview Preparation | Amrita Sai Interactive",
    desc: "Branch-wise campus placement preparation, recruiter insights, and technical interview questions.",
  },
  {
    path: "/mock-interview",
    title: "AI Mock Interviews | Amrita Sai Interactive",
    desc: "Practice realistic coding, system design, and behavioral mock interviews.",
  },
  {
    path: "/mock-viva",
    title: "Mock Viva Questions | Amrita Sai Interactive",
    desc: "Practice branch-wise lab viva and final year project questions with examiner tips.",
  },
  {
    path: "/resume-builder",
    title: "Resume Builder & ATS Analyzer | Amrita Sai Interactive",
    desc: "Build an ATS-friendly technical resume and get instant feedback.",
  },
  {
    path: "/live-news",
    title: "Live News | Amrita Sai Interactive",
    desc: "Stay updated with real-time engineering, AI, and technology news.",
  },
  {
    path: "/analysis",
    title: "Learning Analysis | Amrita Sai Interactive",
    desc: "Track your courses, study streak, downloads, and interview readiness.",
  },
  {
    path: "/login",
    title: "Sign In | Amrita Sai Interactive",
    desc: "Sign in to your CampusOrbit student account.",
  },
  {
    path: "/signup",
    title: "Create Account | Amrita Sai Interactive",
    desc: "Create a CampusOrbit student account at Amrita Sai Institute.",
  },
];

const RouteMetadataUpdater = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const match =
      ROUTE_META.find((r) => r.path === pathname) ||
      ROUTE_META.find((r) => r.path !== "/" && pathname.startsWith(r.path));

    const desc =
      match?.desc ||
      "A collaborative academic notes, exam papers, digital library, and career guidance platform for Amrita Sai Institute of Science and Technology students.";

    document.title = "Amrita Sai Interactive — CampusOrbit";

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute("content", desc);

    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute("href", `${SITE_ORIGIN}${pathname}`);
    }
  }, [pathname]);

  return null;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes in-memory cache to prevent spamming database
      gcTime: 10 * 60 * 1000, // Keep unused data in memory for 10 minutes
      refetchOnWindowFocus: false, // Prevent re-fetching when students switch tabs
      retry: 1, // Single retry on transient network errors
    },
  },
});

const RequireAuth = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading && !user) {
    return (
      <div
        className="flex min-h-[60vh] items-center justify-center"
        role="status"
        aria-label="Checking authentication"
      >
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

const KNOWN_ROUTES = [
  "/",
  "/login",
  "/signup",
  "/auth/callback",
  { path: "/admin", caseSensitive: true },
  { path: "/admin/notes", caseSensitive: true },
  { path: "/admin/papers", caseSensitive: true },
  { path: "/admin/question-bank", caseSensitive: true },
  { path: "/admin/courses", caseSensitive: true },
  { path: "/admin/roadmaps", caseSensitive: true },
  { path: "/admin/college-books", caseSensitive: true },
  { path: "/admin/student-perks", caseSensitive: true },
  { path: "/admin/visual-represent", caseSensitive: true },
  { path: "/admin/mock-viva", caseSensitive: true },
  { path: "/admin/student-search", caseSensitive: true },
  { path: "/admin/students/:studentId", caseSensitive: true },
  "/academics",
  "/resources",
  "/ai-tools",
  "/browse",
  "/teachmint-class",
  "/guided-labs",
  "/virtual-labs",
  "/visual-represent",
  "/technical-bodies",
  "/library",
  "/exam-papers",
  "/courses",
  "/watch/:id",
  "/analysis",
  "/upload",
  "/upload-exam-paper",
  "/note/:id",
  "/exam-paper/:id",
  "/view/:type/:id",
  "/my-uploads",
  "/profile",
  "/profile/:userId",
  "/roadmaps",
  "/roadmap/:id",
  "/interview-prep",
  "/mock-interview",
  "/mock-interview/session",
  "/mock-viva",
  "/resume-builder",
  "/student-perks",
  "/tech-jobs",
  "/live-news",
  "/tech-news",
];

const AppContent = () => {
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const isKnownRoute = KNOWN_ROUTES.some((route) =>
    matchPath(route, location.pathname),
  );
  const isAdminRoute =
    location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const isAuthRoute =
    location.pathname === "/login" ||
    location.pathname === "/signup" ||
    location.pathname === "/auth/callback";
  const hideShell =
    !isKnownRoute ||
    isAdminRoute ||
    isAuthRoute ||
    (!authLoading && !user) ||
    location.pathname.startsWith("/view/") ||
    location.pathname.startsWith("/watch/");
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => {
        const next = !prev;
        try {
          localStorage.setItem("sidebar_collapsed", String(next));
        } catch {
          /* ignore storage errors */
        }
        return next;
      });
    }
  };

  if (!adminLoading && isAdmin && !isAdminRoute) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>
      {!hideShell && (
        <TopNavbar isCollapsed={collapsed} onToggleSidebar={toggleSidebar} />
      )}
      <div className="flex flex-1 min-h-0">
        {!hideShell && (
          <Sidebar
            isCollapsed={collapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />
        )}
        <div
          className={`flex flex-1 flex-col min-w-0 ${hideShell ? "" : "pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] md:pb-0"}`}
        >
          <main id="main-content" className="flex-1">
            <ErrorBoundary key={location.pathname}>
              <Suspense
                fallback={
                  <div
                    className="flex min-h-[80vh] items-center justify-center"
                    role="status"
                    aria-label="Loading page"
                  >
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                }
              >
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route
                    path="/signup"
                    element={<Navigate to="/login" replace />}
                  />
                  <Route
                    path="/auth/callback"
                    element={<Navigate to="/login" replace />}
                  />
                  <Route
                    path="/admin"
                    caseSensitive
                    element={<AdminPanelPage />}
                  >
                    <Route index element={<AdminNotesPage />} />
                    <Route path="notes" element={<AdminNotesPage />} />
                    <Route path="papers" element={<AdminExamPapersPage />} />
                    <Route
                      path="question-bank"
                      element={<AdminQuestionBankPage />}
                    />
                    <Route path="courses" element={<AdminCoursesPage />} />
                    <Route path="roadmaps" element={<AdminRoadmapsPage />} />
                    <Route
                      path="college-books"
                      element={<AdminCollegeBooksPage />}
                    />
                    <Route
                      path="student-perks"
                      element={<AdminStudentPerksPage />}
                    />
                    <Route
                      path="visual-represent"
                      element={<AdminVisualRepresentPage />}
                    />
                    <Route path="mock-viva" element={<AdminMockVivaPage />} />
                    <Route
                      path="student-search"
                      element={<AdminStudentSearchPage />}
                    />
                  </Route>

                  <Route element={<RequireAuth />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/academics" element={<AcademicsPage />} />
                    <Route path="/resources" element={<ResourcesPage />} />
                    <Route path="/ai-tools" element={<AiToolsPage />} />
                    <Route path="/browse" element={<BrowsePage />} />
                    <Route
                      path="/teachmint-class"
                      element={<TeachmintClassPage />}
                    />
                    <Route path="/guided-labs" element={<GuidedLabsPage />} />
                    <Route path="/virtual-labs" element={<VirtualLabsPage />} />
                    <Route
                      path="/visual-represent"
                      element={<VisualRepresentPage />}
                    />
                    <Route path="/technical-bodies" element={<LibraryPage />} />
                    <Route
                      path="/library"
                      element={<Navigate to="/technical-bodies" replace />}
                    />
                    <Route
                      path="/exam-papers"
                      element={<BrowseExamPapersPage />}
                    />
                    <Route path="/courses" element={<CoursesPage />} />
                    <Route path="/watch/:id" element={<CourseViewerPage />} />
                    <Route path="/analysis" element={<AnalysisPage />} />
                    <Route path="/upload" element={<UploadPage />} />
                    <Route
                      path="/upload-exam-paper"
                      element={<UploadExamPaperPage />}
                    />
                    <Route path="/note/:id" element={<NoteDetailPage />} />
                    <Route
                      path="/exam-paper/:id"
                      element={<ExamPaperDetailPage />}
                    />
                    <Route
                      path="/view/:type/:id"
                      element={<DocumentViewerPage />}
                    />
                    <Route path="/my-uploads" element={<MyUploadsPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/profile/:userId" element={<ProfilePage />} />
                    <Route path="/roadmaps" element={<CareerGuidancePage />} />
                    <Route
                      path="/roadmap/:id"
                      element={<RoadmapDetailPage />}
                    />
                    <Route
                      path="/interview-prep"
                      element={<InterviewPrepPage />}
                    />
                    <Route
                      path="/mock-interview"
                      element={<MockInterviewPage />}
                    />
                    <Route
                      path="/mock-interview/session"
                      element={<MockInterviewSessionPage />}
                    />
                    <Route path="/mock-viva" element={<MockVivaPage />} />
                    <Route
                      path="/resume-builder"
                      element={<ResumeBuilderPage />}
                    />
                    <Route
                      path="/student-perks"
                      element={<StudentPerksPage />}
                    />
                    <Route path="/tech-jobs" element={<TechJobsPage />} />
                    <Route path="/live-news" element={<TechNewsPage />} />
                    <Route
                      path="/tech-news"
                      element={<Navigate to="/live-news" replace />}
                    />
                    <Route
                      path="/admin/students/:studentId"
                      caseSensitive
                      element={<AdminStudentDetailPage />}
                    />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </main>
          {!hideShell && <MobileBottomNav />}
        </div>
      </div>
    </div>
  );
};

const App = () => (
  <ErrorBoundary message="The application encountered an unexpected error. Please try again or reload the page.">
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Toaster richColors position="top-right" />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <RouteMetadataUpdater />
            <AppContent />
          </BrowserRouter>
          <SpeedInsights />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
