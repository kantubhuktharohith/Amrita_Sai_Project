import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { BranchInterviewPrepView } from "@/components/InterviewPrepComponents";
import { INTERVIEW_PREP_CHECKLIST } from "@/data/careerData";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Briefcase,
  CheckCircle2,
  Circle,
  Compass,
  ListChecks,
  RotateCcw,
  Sparkles,
} from "lucide-react";

const CHECKLIST_STORAGE_KEY = "campusorbit_interview_checklist_v1";

const InterviewPrepPage = () => {
  const [activeTab, setActiveTab] = useState("branch-prep");
  const [checkedItems, setCheckedItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedItems));
    } catch {
      // Ignore storage write errors
    }
  }, [checkedItems]);

  const totalChecklistCount = useMemo(
    () => INTERVIEW_PREP_CHECKLIST.reduce((sum, sec) => sum + sec.items.length, 0),
    []
  );

  const completedCount = useMemo(() => {
    let count = 0;
    INTERVIEW_PREP_CHECKLIST.forEach((sec) => {
      sec.items.forEach((_, idx) => {
        if (checkedItems[`${sec.category}-${idx}`]) count += 1;
      });
    });
    return count;
  }, [checkedItems]);

  const progressPercentage =
    totalChecklistCount > 0
      ? Math.round((completedCount / totalChecklistCount) * 100)
      : 0;

  const toggleItem = (key) => {
    setCheckedItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const resetChecklist = () => {
    setCheckedItems({});
  };

  return (
    <div className="min-h-screen pb-16">
      <div className="container mt-8 max-w-7xl mx-auto px-4 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-foreground mt-1">
              Interview Preparation Hub
            </h1>
            
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/roadmaps">
              <Button variant="outline" size="sm" className="text-xs gap-1.5 h-9">
                <Compass className="h-4 w-4 text-primary" />
                Explore Roadmaps
              </Button>
            </Link>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
          

          {/* Tab 1: Branch-Wise Interview Prep */}
          <TabsContent value="branch-prep" className="space-y-6">
            <BranchInterviewPrepView />
          </TabsContent>

          {/* Tab 2: Interactive Readiness Checklist */}
          <TabsContent value="checklist" className="space-y-6">
            <div className="rounded-xl border bg-card p-5 sm:p-6 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-foreground">
                    Campus Placement Readiness Tracker
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Track your progress across DSA, core engineering subjects, resume review, and HR rounds.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge
                    variant="outline"
                    className="text-xs font-semibold border-primary/30 bg-primary/10 text-primary py-1 px-3"
                  >
                    {progressPercentage}% Complete ({completedCount}/{totalChecklistCount})
                  </Badge>
                  {completedCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={resetChecklist}
                      className="text-xs h-8 gap-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </Button>
                  )}
                </div>
              </div>

              <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-hero-gradient transition-all duration-300"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {INTERVIEW_PREP_CHECKLIST.map((section) => {
                const sectionDone = section.items.filter(
                  (_, idx) => checkedItems[`${section.category}-${idx}`]
                ).length;

                return (
                  <div
                    key={section.category}
                    className="rounded-xl border bg-card p-5 shadow-card space-y-4"
                  >
                    <div className="flex items-center justify-between border-b pb-3">
                      <h3 className="font-display font-bold text-sm sm:text-base text-foreground">
                        {section.category}
                      </h3>
                      <span className="text-xs font-medium text-muted-foreground">
                        {sectionDone}/{section.items.length}
                      </span>
                    </div>

                    <ul className="space-y-2.5">
                      {section.items.map((item, idx) => {
                        const key = `${section.category}-${idx}`;
                        const isChecked = !!checkedItems[key];

                        return (
                          <li key={key}>
                            <button
                              type="button"
                              onClick={() => toggleItem(key)}
                              className={`w-full text-left flex items-start gap-3 rounded-lg border p-3 transition-all ${
                                isChecked
                                  ? "border-emerald-500/40 bg-emerald-500/5 text-foreground"
                                  : "border-border/70 bg-background/50 hover:border-primary/40 hover:bg-muted/30 text-muted-foreground"
                              }`}
                            >
                              {isChecked ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="h-4 w-4 text-muted-foreground/60 shrink-0 mt-0.5" />
                              )}
                              <span
                                className={`text-xs leading-relaxed ${
                                  isChecked
                                    ? "line-through text-muted-foreground"
                                    : "text-foreground"
                                }`}
                              >
                                {item}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default InterviewPrepPage;
