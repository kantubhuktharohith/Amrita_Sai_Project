/**
 * Application root: global providers, React Query cache defaults, and route table.
 *
 * Route groups:
 * - Public routes: `/login` (signup & OAuth callback redirect back to `/login`)
 * - Admin portals: `/admin/*` (main admin) and `/library-admin` (librarian only)
 * - Student routes: wrapped in `<RequireAuth />` (redirects to `/login` when signed out)
 *
 * Note: When adding a new student page, also add its path to `KNOWN_ROUTES`
 * in `src/routes/routeMeta.js` so `AppShell` renders the navbar and sidebar.
 */

import { lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import ErrorBoundary from "@/components/ErrorBoundary";
import RouteMetadataUpdater from "@/components/RouteMetadataUpdater";
import AppShell from "@/components/AppShell";
import RequireAuth from "@/components/RequireAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Toaster } from "sonner";
import { SpeedInsights } from "@vercel/speed-insights/react";

const RequireAdminRoute = ({ children }) => {
  const { isAdmin, isLoading } = useIsAdmin();
  if (isLoading) return null;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
};

// Eagerly loaded entry pages (keeps first paint fast)
import HomePage from "@/pages/HomePage";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import AuthCallbackPage from "@/pages/AuthCallbackPage";

// Lazy-loaded Pages (code-split per route)

// Notes, Papers & Uploads
const BrowsePage = lazy(() => import("@/pages/BrowsePage"));
const BrowseExamPapersPage = lazy(() => import("@/pages/BrowseExamPapersPage"));
const UploadPage = lazy(() => import("@/pages/UploadPage"));
const UploadExamPaperPage = lazy(() => import("@/pages/UploadExamPaperPage"));
const NoteDetailPage = lazy(() => import("@/pages/NoteDetailPage"));
const ExamPaperDetailPage = lazy(() => import("@/pages/ExamPaperDetailPage"));
const DocumentViewerPage = lazy(() => import("@/pages/DocumentViewerPage"));
const MyUploadsPage = lazy(() => import("@/pages/MyUploadsPage"));
const ProfilePage = lazy(() => import("@/pages/ProfilePage"));

// Career, AI Tools & Preparation
const CareerGuidancePage = lazy(() => import("@/pages/CareerGuidancePage"));
const InterviewPrepPage = lazy(() => import("@/pages/InterviewPrepPage"));
const MockInterviewPage = lazy(() => import("@/pages/MockInterviewPage"));
const MockInterviewSessionPage = lazy(
  () => import("@/pages/MockInterviewSessionPage"),
);
const MockVivaPage = lazy(() => import("@/pages/MockVivaPage"));
const ResumeBuilderPage = lazy(() => import("@/pages/ResumeBuilderPage"));
const ResumeAnalyzerPage = lazy(() => import("@/pages/ResumeAnalyzerPage"));
const RoadmapDetailPage = lazy(() => import("@/pages/RoadmapDetailPage"));
const TechNewsPage = lazy(() => import("@/pages/TechNewsPage"));
const StudentPerksPage = lazy(() => import("@/pages/StudentPerksPage"));
const TechJobsPage = lazy(() => import("@/pages/TechJobsPage"));

// Admin & Library Admin Panels
const AdminPanelPage = lazy(() => import("@/pages/AdminPanelPage"));
const AdminNotesPage = lazy(() => import("@/pages/admin/AdminNotesPage"));
const AdminDriveLinksPage = lazy(
  () => import("@/pages/admin/AdminDriveLinksPage"),
);
const AdminExamPapersPage = lazy(
  () => import("@/pages/admin/AdminExamPapersPage"),
);
const AdminQuestionBankPage = lazy(
  () => import("@/pages/admin/AdminQuestionBankPage"),
);
const AdminCoursesPage = lazy(() => import("@/pages/admin/AdminCoursesPage"));
const AdminRoadmapsPage = lazy(() => import("@/pages/admin/AdminRoadmapsPage"));
const AdminCollegeBooksPage = lazy(
  () => import("@/pages/admin/AdminCollegeBooksPage"),
);
const AdminStudentPerksPage = lazy(
  () => import("@/pages/admin/AdminStudentPerksPage"),
);
const AdminVisualRepresentPage = lazy(
  () => import("@/pages/admin/AdminVisualRepresentPage"),
);
const AdminMockVivaPage = lazy(() => import("@/pages/admin/AdminMockVivaPage"));
const AdminCampusUpdatesPage = lazy(
  () => import("@/pages/admin/AdminCampusUpdatesPage"),
);
const AdminStudentSearchPage = lazy(
  () => import("@/pages/admin/AdminStudentSearchPage"),
);
const AdminStudentDetailPage = lazy(
  () => import("@/pages/AdminStudentDetailPage"),
);
const LibraryAdminPage = lazy(() => import("@/pages/LibraryAdminPage"));

// Academics, Labs, Courses & Library
const CoursesPage = lazy(() => import("@/pages/CoursesPage"));
const CourseViewerPage = lazy(() => import("@/pages/CourseViewerPage"));
const GuidedLabsPage = lazy(() => import("@/pages/GuidedLabsPage"));
const VirtualLabsPage = lazy(() => import("@/pages/VirtualLabsPage"));
const VisualRepresentPage = lazy(() => import("@/pages/VisualRepresentPage"));
const TeachmintClassPage = lazy(() => import("@/pages/TeachmintClassPage"));
const DriveLinksPage = lazy(() => import("@/pages/DriveLinksPage"));
const DriveYearBranchesPage = lazy(
  () => import("@/pages/DriveYearBranchesPage"),
);
const AcademicsPage = lazy(() => import("@/pages/AcademicsPage"));
const ResourcesPage = lazy(() => import("@/pages/ResourcesPage"));
const AiToolsPage = lazy(() => import("@/pages/AiToolsPage"));
const LibraryPage = lazy(() => import("@/pages/LibraryPage"));
const AmritaSaiLibraryPage = lazy(
  () => import("@/pages/AmritaSaiLibraryPage"),
);
const SwayamPortalPage = lazy(() => import("@/pages/SwayamPortalPage"));
const AnalysisPage = lazy(() => import("@/pages/AnalysisPage"));
const NotFound = lazy(() => import("@/pages/NotFound"));

// React Query Global Cache Settings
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

const AppRoutes = () => (
  <Routes>
    {/* Public auth routes */}
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/auth/callback" element={<AuthCallbackPage />} />

    {/* Dedicated Library Admin portal (separate login & permissions) */}
    <Route
      path="/library-admin"
      caseSensitive
      element={<LibraryAdminPage />}
    />

    {/* Main Admin portal */}
    <Route path="/admin" caseSensitive element={<AdminPanelPage />}>
      <Route index element={<AdminNotesPage />} />
      <Route path="notes" element={<AdminNotesPage />} />
      <Route path="drive-links" element={<AdminDriveLinksPage />} />
      <Route path="papers" element={<AdminExamPapersPage />} />
      <Route path="question-bank" element={<AdminQuestionBankPage />} />
      <Route path="courses" element={<AdminCoursesPage />} />
      <Route path="roadmaps" element={<AdminRoadmapsPage />} />
      <Route path="college-books" element={<AdminCollegeBooksPage />} />
      <Route path="student-perks" element={<AdminStudentPerksPage />} />
      <Route path="visual-represent" element={<AdminVisualRepresentPage />} />
      <Route path="mock-viva" element={<AdminMockVivaPage />} />
      <Route path="live-updates" element={<AdminCampusUpdatesPage />} />
      <Route path="student-search" element={<AdminStudentSearchPage />} />
    </Route>

    {/* Authenticated student routes */}
    <Route element={<RequireAuth />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/academics" element={<AcademicsPage />} />
      <Route path="/resources" element={<ResourcesPage />} />
      <Route path="/ai-tools" element={<AiToolsPage />} />
      <Route path="/browse" element={<BrowsePage />} />
      <Route path="/teachmint-class" element={<TeachmintClassPage />} />
      <Route path="/drive-links" element={<DriveLinksPage />} />
      <Route path="/drive-links/:year" element={<DriveYearBranchesPage />} />
      <Route path="/guided-labs" element={<GuidedLabsPage />} />
      <Route path="/virtual-labs" element={<VirtualLabsPage />} />
      <Route path="/visual-represent" element={<VisualRepresentPage />} />
      <Route path="/library" element={<LibraryPage />} />
      <Route path="/amrita-sai-library" element={<AmritaSaiLibraryPage />} />
      <Route path="/swayam-portal" element={<SwayamPortalPage />} />
      <Route
        path="/technical-bodies"
        element={<Navigate to="/library" replace />}
      />
      <Route path="/exam-papers" element={<BrowseExamPapersPage />} />
      <Route path="/courses" element={<CoursesPage />} />
      <Route path="/watch/:id" element={<CourseViewerPage />} />
      <Route path="/analysis" element={<AnalysisPage />} />
      <Route
        path="/upload"
        element={
          <RequireAdminRoute>
            <UploadPage />
          </RequireAdminRoute>
        }
      />
      <Route
        path="/upload-exam-paper"
        element={
          <RequireAdminRoute>
            <UploadExamPaperPage />
          </RequireAdminRoute>
        }
      />
      <Route path="/note/:id" element={<NoteDetailPage />} />
      <Route path="/exam-paper/:id" element={<ExamPaperDetailPage />} />
      <Route path="/view/:type/:id" element={<DocumentViewerPage />} />
      <Route
        path="/my-uploads"
        element={
          <RequireAdminRoute>
            <MyUploadsPage />
          </RequireAdminRoute>
        }
      />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/profile/:userId" element={<ProfilePage />} />
      <Route path="/roadmaps" element={<CareerGuidancePage />} />
      <Route path="/roadmap/:id" element={<RoadmapDetailPage />} />
      <Route path="/interview-prep" element={<InterviewPrepPage />} />
      <Route path="/mock-interview" element={<MockInterviewPage />} />
      <Route
        path="/mock-interview/session"
        element={<MockInterviewSessionPage />}
      />
      <Route path="/mock-viva" element={<MockVivaPage />} />
      <Route path="/resume-builder" element={<ResumeBuilderPage />} />
      <Route path="/resume-analyzer" element={<ResumeAnalyzerPage />} />
      <Route path="/student-perks" element={<StudentPerksPage />} />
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
);

const App = () => (
  <ErrorBoundary message="The application encountered an unexpected error. Please try again or reload the page.">
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Toaster
            richColors
            position="top-right"
            expand
            visibleToasts={4}
            toastOptions={{
              duration: 5000,
              classNames: {
                error: "font-medium shadow-lg",
                toast: "text-sm leading-snug",
              },
            }}
          />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <RouteMetadataUpdater />
            <AppShell>
              <AppRoutes />
            </AppShell>
          </BrowserRouter>
          <SpeedInsights />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
