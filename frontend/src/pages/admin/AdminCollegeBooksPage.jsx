import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api, getGenericErrorMessage } from "@/lib/api";
import { ImportBooksDialog } from "@/components/admin/ImportBooksDialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const AdminCollegeBooksPage = () => {
  const {
    collegeBooksList,
    setCollegeBooksList,
    collegeBooksTotal,
    setCollegeBooksTotal,
    setDeleteConfirm,
  } = useOutletContext();
  const [isImportBooksOpen, setIsImportBooksOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">College Library Books</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsImportBooksOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Import Excel
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="h-11 px-4 text-left font-medium text-muted-foreground w-[70px]">S.No</th>
              <th className="h-11 px-4 text-left font-medium text-muted-foreground w-[140px]">Accession No.</th>
              <th className="h-11 px-4 text-left font-medium text-muted-foreground">Title</th>
              <th className="h-11 px-4 text-left font-medium text-muted-foreground">Author</th>
              <th className="h-11 px-4 text-left font-medium text-muted-foreground w-[120px]">Department</th>
              <th className="h-11 px-4 text-left font-medium text-muted-foreground w-[70px]">Action</th>
            </tr>
          </thead>
          <tbody>
            {collegeBooksList.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground">
                  No college library books imported yet. Click &quot;Import Excel&quot; to upload your catalog.
                </td>
              </tr>
            ) : (
              collegeBooksList.map((b) => (
                <tr key={b.id} className="border-b hover:bg-muted/40">
                  <td className="px-4 py-2.5 text-muted-foreground">{b.s_no ?? "—"}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{b.accession_number}</td>
                  <td className="px-4 py-2.5 font-medium">{b.title}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{b.author || "—"}</td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted">
                      {b.department || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          title: "Delete Book?",
                          description: `Remove "${b.title}" (${b.accession_number}) from the catalog?`,
                          destructive: true,
                          onConfirm: async () => {
                            try {
                              await api.library.deleteCollegeBook(b.id);
                              setCollegeBooksList((prev) =>
                                prev.filter((x) => x.id !== b.id),
                              );
                              setCollegeBooksTotal((prev) => Math.max(prev - 1, 0));
                              toast.success("Book deleted.");
                            } catch (err) {
                              toast.error(getGenericErrorMessage(err));
                            }
                          },
                        })
                      }
                      className="inline-flex items-center justify-center rounded-md h-8 w-8 text-destructive hover:bg-destructive/10"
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
      {collegeBooksTotal > collegeBooksList.length && (
        <p className="text-xs text-muted-foreground text-right">
          Showing first {collegeBooksList.length} of {collegeBooksTotal} books.
        </p>
      )}

      <ImportBooksDialog
        open={isImportBooksOpen}
        onOpenChange={setIsImportBooksOpen}
        onSuccess={async () => {
          const res = await api.library.getCollegeBooks({ limit: 100 });
          if (res?.success) {
            setCollegeBooksList(res.data || []);
            setCollegeBooksTotal(res.total ?? (res.data?.length || 0));
          }
        }}
      />
    </div>
  );
};

export default AdminCollegeBooksPage;
