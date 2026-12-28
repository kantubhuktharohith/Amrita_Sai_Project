import { Volume2, Square } from "lucide-react";

const SpeakButton = ({ active, onClick, label = "Speak", size = "md" }) => (
  <button
    type="button"
    onClick={onClick}
    className={`shrink-0 inline-flex items-center rounded-md border font-medium transition-colors ${
      size === "sm" ? "gap-1 text-[11px] h-7 px-2.5" : "gap-1.5 text-xs h-8 px-3"
    } ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-input bg-background hover:bg-accent text-foreground"
    }`}
    title={active ? "Stop reading" : "Read aloud"}
  >
    {active ? (
      <>
        <Square className="h-3 w-3 fill-current" /> Stop
      </>
    ) : (
      <>
        <Volume2 className="h-3.5 w-3.5" /> {label}
      </>
    )}
  </button>
);

export default SpeakButton;
