import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import TopNavbar from "@/components/TopNavbar";
import Sidebar from "@/components/Sidebar";
import MobileBottomNav from "@/components/MobileBottomNav";
import MobileUploadFAB from "@/components/MobileUploadFAB";
import HomePage from "./pages/HomePage";
import BrowsePage from "./pages/BrowsePage";
import BrowseExamPapersPage from "./pages/BrowseExamPapersPage";
import UploadPage from "./pages/UploadPage";
import UploadExamPaperPage from "./pages/UploadExamPaperPage";
import NoteDetailPage from "./pages/NoteDetailPage";
import ExamPaperDetailPage from "./pages/ExamPaperDetailPage";
import MyUploadsPage from "./pages/MyUploadsPage";
import ProfilePage from "./pages/ProfilePage";
import CareerGuidancePage from "./pages/CareerGuidancePage";
import InterviewPrepPage from "./pages/InterviewPrepPage";
import RoadmapDetailPage from "./pages/RoadmapDetailPage";
import CommunityPage from "./pages/CommunityPage";
import QuestionDetailPage from "./pages/QuestionDetailPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import AuthCallbackPage from "./pages/AuthCallbackPage";
import TechNewsPage from "./pages/TechNewsPage";
import AdminPanelPage from "./pages/AdminPanelPage";
import CoursesPage from "./pages/CoursesPage";
import LibraryPage from "./pages/LibraryPage";
import AnalysisPage from "./pages/AnalysisPage";
import NotFound from "./pages/NotFound";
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
                } catch {}
                return next;
            });
        }
    };

    return (<div className="flex min-h-screen flex-col bg-background">
      {!isAdminRoute && (
        <TopNavbar
          isCollapsed={collapsed}
          onToggleSidebar={toggleSidebar}
        />
      )}
      <div className="flex flex-1 min-h-0">
        {!isAdminRoute && (
          <Sidebar
            isCollapsed={collapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />
        )}
        <div className="flex flex-1 flex-col min-w-0 pb-14 md:pb-0">
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />}/>
              <Route path="/browse" element={<BrowsePage />}/>
              <Route path="/library" element={<LibraryPage />}/>
              <Route path="/exam-papers" element={<BrowseExamPapersPage />}/>
              <Route path="/courses" element={<CoursesPage />}/>
              <Route path="/analysis" element={<AnalysisPage />}/>
              <Route path="/upload" element={<UploadPage />}/>
              <Route path="/upload-exam-paper" element={<UploadExamPaperPage />}/>
              <Route path="/note/:id" element={<NoteDetailPage />}/>
              <Route path="/exam-paper/:id" element={<ExamPaperDetailPage />}/>
              <Route path="/my-uploads" element={<MyUploadsPage />}/>
              <Route path="/profile" element={<ProfilePage />}/>
              <Route path="/profile/:userId" element={<ProfilePage />}/>
              <Route path="/career-guidance" element={<CareerGuidancePage />}/>
              <Route path="/career-guidance/:id" element={<RoadmapDetailPage />}/>
              <Route path="/career" element={<CareerGuidancePage />}/>
              <Route path="/career/:id" element={<RoadmapDetailPage />}/>
              <Route path="/roadmaps" element={<CareerGuidancePage />}/>
              <Route path="/roadmaps/:id" element={<RoadmapDetailPage />}/>
              <Route path="/roadmap" element={<CareerGuidancePage />}/>
              <Route path="/roadmap/:id" element={<RoadmapDetailPage />}/>
              <Route path="/career-roadmaps" element={<CareerGuidancePage />}/>
              <Route path="/interview-prep" element={<InterviewPrepPage />}/>
              <Route path="/interview-preparation" element={<InterviewPrepPage />}/>
              <Route path="/tech-news" element={<TechNewsPage />}/>
              <Route path="/news" element={<TechNewsPage />}/>
              <Route path="/community" element={<CommunityPage />}/>
              <Route path="/community/:id" element={<QuestionDetailPage />}/>
              <Route path="/discuss" element={<CommunityPage />}/>
              <Route path="/admin" element={<AdminPanelPage />}/>
              <Route path="/login" element={<LoginPage />}/>
              <Route path="/signup" element={<SignupPage />}/>
              <Route path="/auth/callback" element={<AuthCallbackPage />}/>
              <Route path="*" element={<NotFound />}/>
            </Routes>
          </main>
          {!isAdminRoute && (<>
              <MobileUploadFAB />
              <MobileBottomNav />
            </>)}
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
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ThemeProvider>);
export default App;
