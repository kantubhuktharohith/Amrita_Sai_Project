import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export const CareerPathCard = ({ career, onSelect }) => {
  const navigate = useNavigate();

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(career);
    } else {
      navigate(`/roadmap/${career.id}`);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className="group rounded-xl border border-border/80 bg-card p-5 hover:border-primary/60 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between animate-fade-in"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded">
            {career.department || "Roadmap"}
          </span>
        </div>

        <h3 className="font-display font-semibold text-lg text-foreground group-hover:text-primary transition-colors duration-200 leading-snug">
          {career.title}
        </h3>

        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
          {career.summary}
        </p>
      </div>

      <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs text-primary font-semibold">
        <span>Explore Roadmap</span>
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </div>
    </div>
  );
};
