import { memo } from "react";
import { Download } from "lucide-react";
import { Link } from "react-router-dom";
import { EXAM_TYPES } from "@/data/academicConstants";

const ExamPaperCard = ({ paper, isQuestionBank = false }) => {
  const examLabel = isQuestionBank
    ? "Question Bank"
    : EXAM_TYPES.find((t) => t.value === paper.exam_type)?.label ||
      paper.exam_type ||
      "Question Bank";

  return (
    <Link
      to={`/exam-paper/${paper.id}${isQuestionBank ? "?type=question-bank" : ""}`}
      className="group block rounded-lg border bg-card p-4 shadow-card transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5"
    >
      <div className="mb-3 flex items-center justify-start">
        <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors border-transparent bg-secondary text-secondary-foreground text-xs">
          {examLabel}
        </span>
      </div>

      <h3 className="mb-1 font-display text-sm font-semibold leading-tight group-hover:text-accent transition-colors duration-200 line-clamp-2">
        {paper.title}
      </h3>
      <p className="mb-3 text-xs text-muted-foreground">{paper.subject}</p>

      <div className="flex flex-wrap gap-1.5 mb-3">
        <span className="inline-flex items-center rounded-full border font-semibold transition-colors text-foreground text-[10px] px-1.5 py-0">
          Sem {paper.semester}
        </span>
      </div>

      <div className="flex items-center justify-end text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Download className="h-3 w-3" />
          {paper.downloads}
        </span>
      </div>
    </Link>
  );
};

export default memo(ExamPaperCard);
