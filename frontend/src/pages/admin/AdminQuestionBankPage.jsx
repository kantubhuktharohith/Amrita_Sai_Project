import { api } from "@/lib/api";
import { AdminResourcePage } from "@/components/admin/AdminResourcePage";
import { AddQuestionBankDialog } from "@/components/admin/AddQuestionBankDialog";

const QUERY_KEYS = [["question-banks"]];

const AdminQuestionBankPage = () => (
  <AdminResourcePage
    title="Question Bank"
    uploadLabel="Upload Question Bank"
    tableType="papers"
    itemsKey="questionBanksList"
    loadingKey="questionBanksLoading"
    queryKeys={QUERY_KEYS}
    onDelete={(id) => api.questionBanks.delete(id)}
    deleteSuccessMessage="Question bank deleted."
    DialogComponent={AddQuestionBankDialog}
  />
);

export default AdminQuestionBankPage;
