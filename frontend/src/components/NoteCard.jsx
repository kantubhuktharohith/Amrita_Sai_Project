import { FileText, Image, File, Download } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

const fileIcons = {
  pdf: FileText,
  image: Image,
  doc: File,
};

const NoteCard = ({ note }) => {
  const Icon = fileIcons[note.file_type] || FileText;

  return (
    <Link
      to={`/note/${note.id}`}
      className="group block rounded-lg border bg-card p-4 shadow-card transition-all hover:shadow-card-hover hover:-translate-y-0.5"
    >
      <div className="mb-3 flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <Badge variant="secondary" className="text-xs">
          {note.file_type.toUpperCase()}
        </Badge>
      </div>

      <h3 className="mb-1 font-display text-sm font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-2">
        {note.title}
      </h3>
      <p className="mb-3 text-xs text-muted-foreground">{note.subject}</p>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {note.semester && note.semester > 0 ? (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
            Sem {note.semester}
          </Badge>
        ) : (
          <Badge
            variant="secondary"
            className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary font-medium"
          >
            Skill / Tech
          </Badge>
        )}
      </div>

      <div className="flex items-center justify-end text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Download className="h-3 w-3" />
          {note.downloads}
        </span>
      </div>
    </Link>
  );
};

export default NoteCard;
