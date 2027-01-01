import { useState, useEffect } from "react";
import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Shield } from "lucide-react";
import { getStoredToken } from "@/lib/api";
import { useAuth } from "@/components/AuthContext";
import { useAdminPanelData } from "@/hooks/useAdminPanelData";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { AdminDeleteDialog } from "@/components/admin/AdminDeleteDialog";
import { YearAiAccessBar } from "@/components/admin/YearAiAccessBar";
import { AdminStatsCards } from "@/components/admin/AdminStatsCards";
import { AdminTabsBar } from "@/components/admin/AdminTabsBar";
import {
  ADMIN_TABS,
  getAdminStatsCards,
  getAdminTabItems,
} from "@/lib/adminConfig";

const AdminPanelPage = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [isAuthenticated, setIsAuthenticated] = useState(
    () =>
      sessionStorage.getItem("campusorbit_admin_auth") === "true" &&
      !!getStoredToken(),
  );

  // Backwards-compatibility: redirect legacy /admin?tab=... URLs to their dedicated page route
  useEffect(() => {
    const rawTab = searchParams.get("tab");
    if (rawTab) {
      const targetTab =
        rawTab === "users" || !ADMIN_TABS.has(rawTab) ? "notes" : rawTab;
      navigate(`/admin/${targetTab}`, { replace: true });
    }
  }, [searchParams, navigate]);

  const pathSegment = location.pathname.replace(/^\/admin\/?/, "").split("/")[0];
  const activeTab = ADMIN_TABS.has(pathSegment) ? pathSegment : "notes";
  const handleTabChange = (value) => navigate(`/admin/${value}`);

  const { togglingYearAi, handleToggleYearAi, ...outletData } =
    useAdminPanelData(isAuthenticated);

  const handleAdminLogout = async () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("campusorbit_admin_auth");
    await signOut();
  };

  if (!isAuthenticated) {
    return <AdminLoginGate onSuccess={() => setIsAuthenticated(true)} />;
  }

  const counts = {
    allNotesCount: outletData.allNotes.length,
    examPapersCount: outletData.examPapersList.length,
    questionBanksCount: outletData.questionBanksList.length,
    coursesCount: outletData.coursesList.length,
    roadmapsCount: outletData.roadmapsList.length,
    collegeBooksTotal: outletData.collegeBooksTotal,
    perksCount: outletData.perksList.length,
    visualRepresentCount: outletData.visualRepresentList.length,
    vivaQuestionsCount: outletData.vivaQuestionsList.length,
    trackedStudentsCount: outletData.trackedStudents.length,
  };

  return (
    <div className="container py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-semibold">
            Admin Management Hub
          </h1>
        </div>
        <button
          type="button"
          onClick={handleAdminLogout}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
        >
          Logout
        </button>
      </div>

      <YearAiAccessBar
        yearAiEnabled={outletData.yearAiEnabled}
        togglingYearAi={togglingYearAi}
        onToggle={handleToggleYearAi}
      />

      <AdminStatsCards
        cards={getAdminStatsCards(counts)}
        activeTab={activeTab}
        onSelectTab={handleTabChange}
      />

      <div>
        <AdminTabsBar
          tabs={getAdminTabItems(counts)}
          activeTab={activeTab}
          onSelectTab={handleTabChange}
        />

        <Outlet context={{ ...outletData, setDeleteConfirm }} />
      </div>

      <AdminDeleteDialog
        deleteConfirm={deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
      />
    </div>
  );
};

export default AdminPanelPage;
