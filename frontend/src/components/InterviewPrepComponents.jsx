import React, { useState } from "react";
import { BRANCH_INTERVIEW_PREP } from "@/data/careerData";

const BRANCHES = [
  { label: "CSE (Core)", value: "Computer Science & Engineering" },
  { label: "CSE (AI & ML)", value: "Computer Science & Engineering (AI & ML)" },
  { label: "CSE (AIDS)", value: "Computer Science & Engineering (AIDS)" },
  {
    label: "CSE (Data Science)",
    value: "Computer Science & Engineering (Data Science)",
  },
  {
    label: "CSE (Cyber Security)",
    value: "Computer Science & Engineering (Cyber Security)",
  },
  {
    label: "CSE (Big Data)",
    value: "Computer Science & Engineering (Big Data Analytics)",
  },
  { label: "ECE", value: "Electronics & Communication" },
  { label: "EEE", value: "Electrical & Electronics" },
  { label: "Mechanical", value: "Mechanical Engineering" },
  { label: "Civil", value: "Civil Engineering" },
];

export const BranchInterviewPrepView = () => {
  const [selectedBranch, setSelectedBranch] = useState(BRANCHES[0].value);
  const prep =
    BRANCH_INTERVIEW_PREP[selectedBranch] ||
    BRANCH_INTERVIEW_PREP["Computer Science & Engineering"];

  return (
    <div className="space-y-8">
      {/* Header with Branch Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        {/* Branch Buttons */}
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {BRANCHES.map((b) => (
            <button
              key={b.value}
              type="button"
              onClick={() => setSelectedBranch(b.value)}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 px-3 text-xs ${
                selectedBranch === b.value
                  ? "bg-primary text-primary-foreground hover:bg-primary/90 bg-hero-gradient text-white border-transparent shadow-sm"
                  : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div
        key={selectedBranch}
        className="space-y-8 animate-fade-in"
      >
          {/* Top Info Banner */}
          <div className="rounded-xl border bg-card p-5 sm:p-6 shadow-card">
            {/* Top Recruiters */}
            <div>
              <div className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                Top Campus Recruiters for {prep.shortName}:
              </div>
              <div className="flex flex-wrap gap-2">
                {prep.topRecruiters.map((company) => (
                  <span
                    key={company}
                    className="inline-flex items-center rounded-full border transition-colors border-transparent text-secondary-foreground text-xs py-1 px-3 bg-muted/60 hover:bg-muted font-medium"
                  >
                    {company}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Recruitment Process & Selection Rounds */}
          <div>
            <h4 className="text-base font-semibold font-display text-foreground mb-3 flex items-center gap-2">
              Standard Recruitment Process Stages
            </h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {prep.selectionRounds.map((r, idx) => (
                <div
                  key={r.round}
                  className="rounded-xl border bg-card p-4 shadow-card hover:border-primary/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors mb-2 bg-primary/15 text-primary border-primary/20 text-[11px] font-semibold">
                      Stage {idx + 1}
                    </span>
                    <h5 className="font-semibold text-sm text-foreground mb-1.5">
                      {r.round}
                    </h5>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {r.focus}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Core Topics Checklist */}
          <div>
            <h4 className="text-base font-semibold font-display text-foreground mb-3 flex items-center gap-2">
              Technical Assessment & Core Topics to Revise
            </h4>
            <div className="grid gap-4 md:grid-cols-2">
              {prep.technicalTopics.map((sec) => (
                <div
                  key={sec.title}
                  className="rounded-xl border bg-card p-5 shadow-card space-y-3"
                >
                  <h5 className="font-semibold text-sm text-foreground flex items-center gap-2 border-b pb-2">
                    {sec.title}
                  </h5>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {sec.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Frequently Asked Technical Interview Questions */}
          <div>
            <h4 className="text-base font-semibold font-display text-foreground mb-3 flex items-center gap-2">
              Frequently Asked Technical Interview Questions
            </h4>
            <div className="space-y-3">
              {prep.frequentQuestions.map((q, idx) => (
                <div
                  key={q.question}
                  className="rounded-xl border bg-card p-4 sm:p-5 shadow-card hover:border-primary/40 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary mt-0.5">
                      Q{idx + 1}
                    </span>
                    <div className="space-y-1.5 flex-1">
                      <h5 className="font-semibold text-sm text-foreground">
                        {q.question}
                      </h5>
                      <div className="rounded-lg bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-start gap-2">
                        <div>
                          <strong className="text-foreground">
                            Key Answer Focus:{" "}
                          </strong>
                          {q.keyFocus}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
    </div>
  );
};

export default BranchInterviewPrepView;
