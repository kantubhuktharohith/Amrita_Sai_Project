import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getGenericErrorMessage } from "@/lib/api";
import { coursesStore } from "@/lib/coursesStore";
import { AddCourseDialog } from "@/components/admin/AddCourseDialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const AdminCoursesPage = () => {
  const { coursesList, setCoursesList, setDeleteConfirm } = useOutletContext();
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const queryClient = useQueryClient();

  const handleDeleteCourse = async (courseId) => {
    try {
      await coursesStore.deleteCourse(courseId);
      setCoursesList((prev) => prev.filter((c) => c.id !== courseId));
      const updated = await coursesStore.fetchCourses();
      setCoursesList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-courses"] });
      toast.success("Course deleted successfully.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Free Courses</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddCourseOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add New Course
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b transition-colors hover:bg-muted/50">
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Course Code
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Title
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Semester
              </th>
              <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {coursesList.map((c) => (
              <tr key={c.id} className="border-b transition-colors hover:bg-muted/50">
                <td className="p-4 align-middle font-mono font-semibold text-primary">
                  {c.code || "—"}
                </td>
                <td className="p-4 align-middle font-medium max-w-[220px] truncate">
                  {c.title}
                </td>
                <td className="p-4 align-middle text-sm">
                  {c.semester ? `Sem ${c.semester}` : "—"}
                </td>
                <td className="p-4 align-middle text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteConfirm({
                        title: `Delete "${c.title}"?`,
                        description: "This will remove this course from the courses catalog.",
                        destructive: false,
                        onConfirm: () => handleDeleteCourse(c.id),
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-destructive hover:bg-destructive/10"
                    title="Delete Course"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AddCourseDialog
        open={isAddCourseOpen}
        onOpenChange={setIsAddCourseOpen}
        onSuccess={async () => {
          const updated = await coursesStore.fetchCourses();
          setCoursesList(updated);
          queryClient.invalidateQueries({ queryKey: ["database-courses"] });
        }}
      />
    </div>
  );
};

export default AdminCoursesPage;
