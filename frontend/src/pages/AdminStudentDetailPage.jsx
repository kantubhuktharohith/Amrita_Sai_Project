import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, getStoredToken } from "@/lib/api";
import { StudentProfileTrackingCard } from "@/components/admin/StudentProfileTrackingCard";
import { ArrowLeft, Loader2, Shield, UserX } from "lucide-react";

const AdminStudentDetailPage = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const isAuthenticated =
    sessionStorage.getItem("campusorbit_admin_auth") === "true" &&
    !!getStoredToken();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/admin", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const { data: trackedStudents = [], isLoading } = useQuery({
    queryKey: ["admin-student-tracking"],
    queryFn: async () => {
      const res = await api.admin.getStudentTracking();
      return res.data || [];
    },
    enabled: isAuthenticated,
  });

  const decodedId = studentId ? decodeURIComponent(studentId) : "";
  const student = trackedStudents.find(
    (s) =>
      String(s.id) === decodedId ||
      (s.user_id && String(s.user_id) === decodedId) ||
      (s.student_id && String(s.student_id) === decodedId)
  );

  const handleBack = () => {
    navigate("/admin?tab=student-search");
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="container py-8 max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Student Search
          </button>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <h1 className="font-display text-xl font-semibold">
              Student Profile &amp; Performance Tracking
            </h1>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">
            Loading student profile and tracking data...
          </p>
        </div>
      ) : !student ? (
        <div className="rounded-lg border border-dashed p-12 text-center space-y-3">
          <UserX className="h-10 w-10 text-muted-foreground mx-auto" />
          <h2 className="text-lg font-semibold">Student Not Found</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            We could not find a student profile or directory record matching this ID.
          </p>
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Student Search
          </button>
        </div>
      ) : (
        <StudentProfileTrackingCard student={student} />
      )}
    </div>
  );
};

export default AdminStudentDetailPage;
