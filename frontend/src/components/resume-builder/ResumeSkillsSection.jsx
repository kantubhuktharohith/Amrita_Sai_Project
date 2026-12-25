import { X } from "lucide-react";
import { SUGGESTED_SKILLS } from "@/data/resumeBuilderData";

const SKILL_CATEGORIES = [
  {
    key: "languages",
    label: "Programming Languages",
    placeholder: "e.g. Java, Python, C++",
  },
  {
    key: "frameworks",
    label: "Frameworks & Databases",
    placeholder: "e.g. React, Node.js, SQL",
  },
  { key: "core", label: "Core CS Subjects", placeholder: "e.g. DSA, DBMS, OS" },
  {
    key: "tools",
    label: "Developer Tools",
    placeholder: "e.g. Git, Docker, Postman",
  },
];

export const ResumeSkillsSection = ({
  skills,
  skillInputs,
  setSkillInputs,
  onAddSkill,
  onRemoveSkill,
}) => (
  <div className="space-y-4 mt-0">
    {SKILL_CATEGORIES.map((cat) => {
      const currentSkills = skills?.[cat.key] || [];
      const suggestions = (SUGGESTED_SKILLS[cat.key] || []).filter(
        (s) => !currentSkills.includes(s),
      );
      return (
        <div
          key={cat.key}
          className="space-y-2 rounded-xl border bg-muted/20 p-3"
        >
          <label className="leading-none text-xs font-bold">{cat.label}</label>
          <div className="flex gap-2">
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={cat.placeholder}
              value={skillInputs[cat.key]}
              onChange={(e) =>
                setSkillInputs((prev) => ({
                  ...prev,
                  [cat.key]: e.target.value,
                }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onAddSkill(cat.key, skillInputs[cat.key]);
                }
              }}
            />
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 px-3"
              onClick={() => onAddSkill(cat.key, skillInputs[cat.key])}
            >
              Add
            </button>
          </div>

          {currentSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {currentSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 font-semibold transition-colors gap-1 pr-1.5 text-xs"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => onRemoveSkill(cat.key, skill)}
                    className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-1">
              <span className="text-[10px] text-muted-foreground mr-1">
                Quick add:
              </span>
              {suggestions.slice(0, 5).map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => onAddSkill(cat.key, sug)}
                  className="rounded-md border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground hover:border-primary hover:text-primary transition"
                >
                  + {sug}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    })}
  </div>
);
