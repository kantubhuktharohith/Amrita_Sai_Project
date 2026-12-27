import { api } from "@/lib/api";
import { AdminResourcePage } from "@/components/admin/AdminResourcePage";
import { AddExamPaperDialog } from "@/components/admin/AddExamPaperDialog";

const QUERY_KEYS = [["admin-all-papers"], ["exam-papers"]];

const AdminExamPapersPage = () => (
  <AdminResourcePage
    title="Resources — Exam Papers"
    uploadLabel="Upload Exam Paper"
    tableType="papers"
    itemsKey="examPapersList"
    loadingKey="papersLoading"
    queryKeys={QUERY_KEYS}
    onDelete={(paperId) => api.examPapers.delete(paperId)}
    deleteSuccessMessage="Exam paper deleted."
    DialogComponent={AddExamPaperDialog}
  />
);

export default AdminExamPapersPage;
