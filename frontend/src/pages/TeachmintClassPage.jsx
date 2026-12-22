import { Video } from "lucide-react";

const TeachmintClassPage = () => {
  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-8xl space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-3xl font-semibold mb-1">
          Teachmint Class
        </h1>
      </div>

      {/* Empty State */}
      <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
        <Video
          className="h-9 w-9 text-muted-foreground/50 mx-auto mb-3"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-foreground">
          No classes added yet
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Classroom links and sessions will appear here once added.
        </p>
      </div>
    </div>
  );
};

export default TeachmintClassPage;
