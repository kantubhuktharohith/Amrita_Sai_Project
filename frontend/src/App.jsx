import { useState, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { ThemeProvider } from "@/components/ThemeProvider";
import TopNavbar from "@/components/TopNavbar";
import Sidebar from "@/components/Sidebar";
import MobileBottomNav from "@/components/MobileBottomNav";
import CookieBanner from "@/components/CookieBanner";
import HomePage from "./pages/HomePage";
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
const MockInterviewSessionPage = lazy(() => import("./pages/MockInterviewSessionPage"));
const ResumeBuilderPage = lazy(() => import("./pages/ResumeBuilderPage"));
const RoadmapDetailPage = lazy(() => import("./pages/RoadmapDetailPage"));
const CommunityPage = lazy(() => import("./pages/CommunityPage"));
const QuestionDetailPage = lazy(() => import("./pages/QuestionDetailPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const SignupPage = lazy(() => import("./pages/SignupPage"));
const AuthCallbackPage = lazy(() => import("./pages/AuthCallbackPage"));
const TechNewsPage = lazy(() => import("./pages/TechNewsPage"));
const AdminPanelPage = lazy(() => import("./pages/AdminPanelPage"));
const CoursesPage = lazy(() => import("./pages/CoursesPage"));
const CourseViewerPage = lazy(() => import("./pages/CourseViewerPage"));
const LibraryPage = lazy(() => import("./pages/LibraryPage"));
const AnalysisPage = lazy(() => import("./pages/AnalysisPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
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
const AppContent = () => {
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith('/admin');
    const hideShell =
        isAdminRoute ||
        location.pathname.startsWith('/view/') ||
        location.pathname.startsWith('/watch/');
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
                } catch { /* ignore storage errors */ }
                return next;
            });
        }
    };

    if (!adminLoading && isAdmin && !isAdminRoute) {
        return <Navigate to="/admin" replace />;
    }

    return (<div className="flex min-h-screen flex-col bg-background">
      {!hideShell && (
        <TopNavbar
          isCollapsed={collapsed}
          onToggleSidebar={toggleSidebar}
        />
      )}
      <div className="flex flex-1 min-h-0">
        {!hideShell && (
          <Sidebar
            isCollapsed={collapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />
        )}
        <div className={`flex flex-1 flex-col min-w-0 ${hideShell ? "" : "pb-14 md:pb-0"}`}>
          <main className="flex-1">
            <Suspense
              fallback={
                <div className="flex min-h-[50vh] items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              }
            >
              <Routes>
              <Route path="/" element={<HomePage />}/>
              <Route path="/browse" element={<BrowsePage />}/>
              <Route path="/library" element={<LibraryPage />}/>
              <Route path="/exam-papers" element={<BrowseExamPapersPage />}/>
              <Route path="/courses" element={<CoursesPage />}/>
              <Route path="/watch/:id" element={<CourseViewerPage />}/>
              <Route path="/analysis" element={<AnalysisPage />}/>
              <Route path="/upload" element={<UploadPage />}/>
              <Route path="/upload-exam-paper" element={<UploadExamPaperPage />}/>
              <Route path="/note/:id" element={<NoteDetailPage />}/>
              <Route path="/exam-paper/:id" element={<ExamPaperDetailPage />}/>
              <Route path="/view/:type/:id" element={<DocumentViewerPage />}/>
              <Route path="/my-uploads" element={<MyUploadsPage />}/>
              <Route path="/profile" element={<ProfilePage />}/>
              <Route path="/profile/:userId" element={<ProfilePage />}/>
              <Route path="/roadmaps" element={<CareerGuidancePage />}/>
              <Route path="/roadmap/:id" element={<RoadmapDetailPage />}/>
              <Route path="/interview-prep" element={<InterviewPrepPage />}/>
              <Route path="/mock-interview" element={<MockInterviewPage />}/>
              <Route path="/mock-interview/session" element={<MockInterviewSessionPage />}/>
              <Route path="/resume-builder" element={<ResumeBuilderPage />}/>
              <Route path="/tech-news" element={<TechNewsPage />}/>
              <Route path="/community" element={<CommunityPage />}/>
              <Route path="/community/:id" element={<QuestionDetailPage />}/>
              <Route path="/admin" element={<AdminPanelPage />}/>
              <Route path="/login" element={<LoginPage />}/>
              <Route path="/signup" element={<SignupPage />}/>
              <Route path="/auth/callback" element={<AuthCallbackPage />}/>
              <Route path="*" element={<NotFound />}/>
              </Routes>
            </Suspense>
          </main>
          {!hideShell && <MobileBottomNav />}
        </div>
      </div>
    </div>);
};
const App = () => (<ThemeProvider>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <AppContent />
            <CookieBanner />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ThemeProvider>);
export default App;
