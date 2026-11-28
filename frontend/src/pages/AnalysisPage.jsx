import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  BookOpen,
  GraduationCap,
  Clock,
  Award,
  CheckCircle2,
  ExternalLink,
  Code2,
  BarChart3,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const AnalysisPage = () => {
  const { user } = useAuth();
  const studentName = user?.name || (user?.email ? user.email.split("@")[0] : "Rohith");

  const statCards = [
    {
      title: "COURSES IN PROGRESS",
      value: "3 Active",
      subtext: "2 on track, 1 pending review",
      icon: BookOpen,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      title: "NOTES ACCESSED",
      value: "28 Docs",
      subtext: "+6 accessed this week",
      icon: GraduationCap,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      title: "EXAM PAPERS REVIEWED",
      value: "14 Papers",
      subtext: "Mid & Semester exams",
      icon: CheckCircle2,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      title: "TOTAL STUDY TIME",
      value: "146 Mins",
      subtext: "Active learning this week",
      icon: Clock,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  const inProgressCourses = [
    {
      id: "cs-py",
      title: "TSI_Python Programming Course",
      dept: "Computer Science & Engineering",
      progress: 75,
      modulesCompleted: 9,
      totalModules: 12,
      lastActive: "Today",
    },
    {
      id: "cs-dsa",
      title: "Data Structures & Algorithms in Java",
      dept: "Programming & Tech",
      progress: 50,
      modulesCompleted: 6,
      totalModules: 12,
      lastActive: "Yesterday",
    },
    {
      id: "web-dev",
      title: "Full-Stack Web Development (React & Node)",
      dept: "Skill Development",
      progress: 35,
      modulesCompleted: 4,
      totalModules: 11,
      lastActive: "3 days ago",
    },
  ];

  const weeklyActivity = [
    { day: "Mon", hours: 2.5, height: "65%" },
    { day: "Tue", hours: 3.2, height: "85%" },
    { day: "Wed", hours: 1.8, height: "45%" },
    { day: "Thu", hours: 4.0, height: "100%" },
    { day: "Fri", hours: 2.0, height: "55%" },
    { day: "Sat", hours: 3.5, height: "90%" },
    { day: "Sun", hours: 1.5, height: "40%" },
  ];

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* ================= HERO WELCOME ================= */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-xs relative overflow-hidden"
      >
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Academic Performance Dashboard</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Welcome back, {studentName}!
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Pick up your courses, review study materials, and track your overall semester progress.
          </p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link to="/courses">
              <Button size="sm" className="bg-hero-gradient text-white text-xs font-semibold">
                Resume Learning
              </Button>
            </Link>
            <Link to="/browse">
              <Button size="sm" variant="outline" className="text-xs">
                Browse New Notes
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* ================= 4 STAT METRICS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
            className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-start justify-between"
          >
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {card.title}
              </span>
              <p className="text-2xl font-bold text-foreground font-display">
                {card.value}
              </p>
              <p className="text-[11px] text-muted-foreground">{card.subtext}</p>
            </div>
            <div className={`p-2.5 rounded-xl ${card.bg} ${card.color}`}>
              <card.icon className="h-5 w-5" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* ================= TWO COLUMN LAYOUT: COURSES & ACTIVITY ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Courses in Progress + Study Activity (lg:col-span-8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Courses in Progress Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Courses in Progress
                </h2>
                <p className="text-xs text-muted-foreground">
                  Continue your modules and technical milestones.
                </p>
              </div>
              <Link to="/courses">
                <Button variant="ghost" size="sm" className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                  View All Courses
                </Button>
              </Link>
            </div>

            <div className="space-y-3.5 divide-y divide-border/60">
              {inProgressCourses.map((c, idx) => (
                <div key={c.id} className={idx > 0 ? "pt-3.5" : ""}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        {c.title}
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        {c.dept} • {c.modulesCompleted}/{c.totalModules} modules completed
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                      {c.progress}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${c.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Study Activity Bar Chart */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Weekly Study Activity
                </h2>
                <p className="text-xs text-muted-foreground">
                  Hours dedicated to reading materials and question papers.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-primary" /> This Week
              </span>
            </div>

            {/* Simple visual bar chart */}
            <div className="flex items-end justify-between gap-3 h-44 pt-6 px-4">
              {weeklyActivity.map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-bold text-muted-foreground">
                    {d.hours}h
                  </span>
                  <div className="w-full max-w-[36px] bg-muted rounded-t-lg h-full flex items-end">
                    <div
                      className="w-full bg-emerald-500/80 hover:bg-emerald-600 rounded-t-lg transition-all duration-300"
                      style={{ height: d.height }}
                    />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground mt-1">
                    {d.day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Coding Platform Profiles & Milestones (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Coding & Platform Profiles */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Global Platform Profiles
              </h3>
              <p className="text-xs text-muted-foreground">
                Connect your external development platforms.
              </p>
            </div>

            <div className="space-y-3">
              {/* LeetCode Box */}
              <div className="rounded-xl border border-border/70 p-3.5 flex items-center justify-between bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-amber-500/15 text-amber-600 flex items-center justify-center font-bold text-xs">
                    <Code2 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">LeetCode</h4>
                    <p className="text-[10px] text-muted-foreground">Problem Solving</p>
                  </div>
                </div>
                <a
                  href="https://leetcode.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <span>Connect</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {/* HackerRank Box */}
              <div className="rounded-xl border border-border/70 p-3.5 flex items-center justify-between bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center font-bold text-xs">
                    <Award className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">HackerRank</h4>
                    <p className="text-[10px] text-muted-foreground">Certifications</p>
                  </div>
                </div>
                <a
                  href="https://hackerrank.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <span>Connect</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Quick Learning Tip */}
          <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Exam Preparation Tip
            </span>
            <h4 className="text-sm font-bold text-foreground">
              Revise past 3 years papers
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Practicing previous mid-term and semester papers improves score predictability by over 40%.
            </p>
            <Link to="/exam-papers" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline pt-1">
              <span>View Exam Papers</span>
              <TrendingUp className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalysisPage;
