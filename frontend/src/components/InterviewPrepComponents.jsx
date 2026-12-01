import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  GraduationCap,
  Briefcase,
  CheckCircle2,
  FileCheck,
  Building2,
  HelpCircle,
  Sparkles,
  Lightbulb,
  ShieldCheck,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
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
            <Button
              key={b.value}
              size="sm"
              variant={selectedBranch === b.value ? "default" : "outline"}
              onClick={() => setSelectedBranch(b.value)}
              className={`text-xs ${
                selectedBranch === b.value
                  ? "bg-hero-gradient text-white border-transparent shadow-sm"
                  : ""
              }`}
            >
              {b.label}
            </Button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedBranch}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="space-y-8"
        >
          {/* Top Info Banner */}
          <div className="rounded-xl border bg-card p-5 sm:p-6 shadow-card">
            

            {/* Top Recruiters */}
            <div>
              <div className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                
                Top Campus Recruiters for {prep.shortName}:
              </div>
              <div className="flex flex-wrap gap-2">
                {prep.topRecruiters.map((company, idx) => (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="text-xs py-1 px-3 bg-muted/60 hover:bg-muted font-medium"
                  >
                    {company}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Recruitment Process & Selection Rounds */}
          <div>
            <h4 className="text-base font-bold font-display text-foreground mb-3 flex items-center gap-2">
              
              Standard Recruitment Process Stages
            </h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {prep.selectionRounds.map((r, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border bg-card p-4 shadow-card hover:border-primary/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <Badge className="mb-2 bg-primary/15 text-primary border-primary/20 text-[11px] font-semibold">
                      Stage {idx + 1}
                    </Badge>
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
            <h4 className="text-base font-bold font-display text-foreground mb-3 flex items-center gap-2">
              
              Technical Assessment & Core Topics to Revise
            </h4>
            <div className="grid gap-4 md:grid-cols-2">
              {prep.technicalTopics.map((sec, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border bg-card p-5 shadow-card space-y-3"
                >
                  <h5 className="font-bold text-sm text-foreground flex items-center gap-2 border-b pb-2">
                    
                    {sec.title}
                  </h5>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {sec.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="flex items-start gap-2">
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
            <h4 className="text-base font-bold font-display text-foreground mb-3 flex items-center gap-2">
              
              Frequently Asked Technical Interview Questions
            </h4>
            <div className="space-y-3">
              {prep.frequentQuestions.map((q, idx) => (
                <div
                  key={idx}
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
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default BranchInterviewPrepView;
