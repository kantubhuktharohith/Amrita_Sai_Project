import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { coursesStore } from "@/lib/coursesStore";
import {
  Check,
  CheckCircle2,
  Circle,
  RotateCcw,
  BookOpen,
  HelpCircle,
  Image as ImageIcon,
  ExternalLink,
  Layers,
  Shield,
  Compass,
  Cloud,
  Calendar,
  X,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";

/**
 * Converts legacy mind-map / skills fields into ordered roadmapSteps
 * when a roadmap doesn't already have generated roadmapSteps.
 */
export function resolveRoadmapSteps(career, mindMapData = null) {
  const existing =
    (Array.isArray(career?.roadmapSteps) && career.roadmapSteps.length > 0 && career.roadmapSteps) ||
    (Array.isArray(career?.roadmap_steps) && career.roadmap_steps.length > 0 && career.roadmap_steps) ||
    null;

  if (existing) {
    return existing.map((step, idx) => ({
      stepNumber: step.stepNumber || idx + 1,
      title: step.title || `Stage ${idx + 1}`,
      duration: step.duration || "",
      description: step.description || "",
      topics: Array.isArray(step.topics)
        ? step.topics.map((t) =>
            typeof t === "string"
              ? { name: t, level: "core", description: "" }
              : {
                  name: t?.name || t?.title || "Topic",
                  level: ["core", "recommended", "optional"].includes(String(t?.level || "").toLowerCase())
                    ? String(t.level).toLowerCase()
                    : "core",
                  description: t?.description || "",
                  courseId: t?.courseId || t?.course_id || null,
                  courseUrl: t?.courseUrl || t?.course_url || t?.url || t?.link || null,
                }
          )
        : [],
    }));
  }

  if (mindMapData) {
    const combined = [...(mindMapData.left || []), ...(mindMapData.right || [])];
    return combined.map((branch, idx) => ({
      stepNumber: idx + 1,
      title: branch.name,
      duration: `Module ${idx + 1}`,
      description: `Core concepts and tools under ${branch.name}.`,
      topics: (branch.subBranches || []).flatMap((sub, sIdx) =>
        (sub.items || []).map((item) => ({
          name: item,
          level: sIdx === 0 ? "core" : "recommended",
          description: `Part of ${sub.name} in ${branch.name}.`,
        }))
      ),
    }));
  }

  const primary = career?.primarySkills || career?.coreSkills || [];
  const tools = career?.toolsAndFrameworks || [];
  const secondary = career?.secondarySkills || [];
  const college = career?.recommendedCoursesInCollege || [];
  const projects = career?.projectIdeas || [];

  const steps = [];
  if (primary.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: "Core Foundations",
      duration: "Weeks 1–6",
      description: `Essential core skills for ${career?.title || "this role"}.`,
      topics: primary.map((name, i) => ({
        name,
        level: i < 4 ? "core" : "recommended",
        description: `Fundamental skill required for ${career?.title || "this track"}.`,
      })),
    });
  }
  if (tools.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: "Tools & Frameworks",
      duration: "Weeks 7–12",
      description: "Industry-standard tools, ecosystems, and frameworks.",
      topics: tools.map((name, i) => ({
        name,
        level: i < 3 ? "core" : "recommended",
        description: "Hands-on ecosystem tooling.",
      })),
    });
  }
  if (secondary.length > 0 || college.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: "Academic & Supporting Skills",
      duration: "Weeks 13–18",
      description: "College subjects and complementary engineering topics.",
      topics: [
        ...college.map((name) => ({ name, level: "core", description: "Recommended B.Tech course" })),
        ...secondary.map((name) => ({ name, level: "optional", description: "Additional specialization skill" })),
      ],
    });
  }
  if (projects.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: "Projects & Portfolio",
      duration: "Weeks 19+",
      description: "Build real-world projects to prove mastery.",
      topics: projects.map((p) => ({
        name: p.title,
        level: "recommended",
        description: p.description || "",
      })),
    });
  }

  return steps;
}

const LEVEL_STYLES = {
  core: {
    barBg: "bg-[#2563eb]",
    dotBg: "bg-[#2563eb]",
    label: "Core Concept",
    badgeClass:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300",
  },
  recommended: {
    barBg: "bg-[#10b981]",
    dotBg: "bg-[#10b981]",
    label: "Recommended Skill",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  optional: {
    barBg: "bg-[#d97706]",
    dotBg: "bg-[#d97706]",
    label: "Bonus / Specialization",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300",
  },
};

const MILESTONE_ICONS = [Layers, Shield, Compass, Cloud, Calendar];

const SEARCH_STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "learn",
  "basic",
  "basics",
  "master",
  "use",
  "using",
  "intro",
  "introduction",
  "fundamentals",
  "concepts",
  "core",
  "overview",
  "guide",
]);

function findMatchingCourse(topic, courses = []) {
  if (!topic || !Array.isArray(courses) || courses.length === 0) return null;

  if (topic.courseId) {
    const byId = courses.find((c) => String(c.id) === String(topic.courseId));
    if (byId) return byId;
  }

  const rawQuery = String(topic.name || "").trim().toLowerCase();
  if (!rawQuery) return null;

  const tokens = rawQuery
    .split(/[\s,/&()+:-]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !SEARCH_STOP_WORDS.has(w));

  let bestCourse = null;
  let bestScore = 0;

  for (const course of courses) {
    const title = String(course?.title || "").toLowerCase();
    const description = String(course?.description || "").toLowerCase();
    const topicsText = Array.isArray(course?.topics)
      ? course.topics.join(" ").toLowerCase()
      : "";

    let score = 0;
    if (title.includes(rawQuery)) score += 10;
    else if (topicsText.includes(rawQuery)) score += 7;
    else if (description.includes(rawQuery)) score += 4;

    for (const token of tokens) {
      const cleanToken = token.replace(/[0-9]+$/, "");
      const candidate = cleanToken.length > 2 ? cleanToken : token;
      if (title.includes(token) || (candidate !== token && title.includes(candidate))) {
        score += 3;
      } else if (
        topicsText.includes(token) ||
        (candidate !== token && topicsText.includes(candidate))
      ) {
        score += 2;
      } else if (description.includes(token)) {
        score += 1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCourse = course;
    }
  }

  return bestScore >= 3 ? bestCourse : null;
}

function MilestoneCard({
  step,
  stageIndex,
  completedMap,
  onToggleTopic,
  onSelectStage,
  onOpenTopic,
  courses,
  cardRef,
}) {
  const topics = useMemo(() => step.topics || [], [step.topics]);
  const milestoneNum = String(step.stepNumber || stageIndex + 1).padStart(2, "0");
  const Icon = MILESTONE_ICONS[stageIndex % MILESTONE_ICONS.length];

  const doneInStage = topics.filter(
    (t, tIdx) => !!completedMap[`${stageIndex}-${tIdx}-${t.name}`]
  ).length;
  const stageAllDone = topics.length > 0 && doneInStage === topics.length;

  return (
    <div
      ref={cardRef}
      className={`relative rounded-2xl border bg-white dark:bg-slate-900 p-5 sm:p-6 transition-all duration-200 shadow-[0_6px_28px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_8px_28px_-6px_rgba(0,0,0,0.45)] hover:shadow-[0_12px_34px_-8px_rgba(15,23,42,0.13)] ${
        stageAllDone
          ? "border-emerald-300/90 dark:border-emerald-700/70"
          : "border-slate-200/90 dark:border-slate-800"
      }`}
    >
      {/* Header: Milestone pill + progress count */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.08em] uppercase ${
            stageAllDone
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
          }`}
        >
          MILESTONE {milestoneNum}
        </span>

        {topics.length > 0 && doneInStage > 0 && (
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {doneInStage}/{topics.length} done
          </span>
        )}
      </div>

      {/* Title & Duration */}
      <button
        type="button"
        onClick={() =>
          onSelectStage({
            name: step.title,
            description:
              step.description ||
              `Milestone ${milestoneNum} covering ${topics.length} topics.`,
            level: "core",
            isStage: true,
            milestoneNum,
            duration: step.duration,
            topics,
          })
        }
        className="w-full text-left mt-3 group focus:outline-none"
      >
        <h3 className="text-[17px] sm:text-[19px] font-bold tracking-tight text-slate-900 dark:text-white leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {step.title}
        </h3>
        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
          <span>{step.duration || `Phase ${step.stepNumber || stageIndex + 1}`}</span>
        </div>
      </button>

      {/* Sub-topic Rows */}
      <div className="mt-4 space-y-2.5">
        {topics.map((topic, tIdx) => {
          const topicKey = `${stageIndex}-${tIdx}-${topic.name}`;
          const isDone = !!completedMap[topicKey];
          const levelStyle = LEVEL_STYLES[topic.level] || LEVEL_STYLES.core;
          const matchedCourse = findMatchingCourse(topic, courses);
          const hasDirectLink = Boolean(topic.courseUrl || topic.courseId || matchedCourse);
          const openTitle = topic.courseUrl
            ? `Open linked course for "${topic.name}"`
            : matchedCourse
              ? `Open course: ${matchedCourse.title}`
              : `Find related courses for "${topic.name}"`;

          return (
            <div
              key={topicKey}
              onClick={() => onOpenTopic(topic)}
              role="button"
              tabIndex={0}
              title={openTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenTopic(topic);
                }
              }}
              className={`group relative flex items-center justify-between gap-2.5 rounded-lg border pl-4 pr-2.5 py-2.5 overflow-hidden cursor-pointer transition-all ${
                isDone
                  ? "border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20 hover:border-emerald-300"
                  : "border-slate-200/90 bg-white dark:border-slate-700/75 dark:bg-slate-800/40 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/35 dark:hover:bg-slate-800/85"
              }`}
            >
              {/* Colored left accent bar */}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-1 ${
                  isDone ? "bg-emerald-500" : levelStyle.barBg
                }`}
              />

              <div className="min-w-0 flex-1 flex items-center gap-1.5">
                <span
                  className={`text-[13px] font-semibold leading-snug text-left truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors ${
                    isDone
                      ? "text-slate-600 dark:text-slate-300"
                      : "text-slate-800 dark:text-slate-100"
                  }`}
                >
                  {topic.name}
                </span>
                <ArrowUpRight
                  className={`h-3.5 w-3.5 shrink-0 transition-all ${
                    hasDirectLink
                      ? "text-blue-500/70 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      : "text-slate-400 opacity-0 group-hover:opacity-100"
                  }`}
                  aria-hidden="true"
                />
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleTopic(topicKey);
                }}
                aria-label={
                  isDone
                    ? `Mark "${topic.name}" as incomplete`
                    : `Mark "${topic.name}" as done`
                }
                title={isDone ? "Completed — click to unmark" : "Click to mark completed"}
                className="shrink-0 rounded-full p-1 transition-transform hover:scale-110 hover:bg-emerald-500/10 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                {isDone ? (
                  <CheckCircle2 className="h-[18px] w-[18px] text-emerald-500" />
                ) : (
                  <Circle className="h-[18px] w-[18px] text-slate-300 dark:text-slate-600 group-hover:text-emerald-500 transition-colors" />
                )}
              </button>
            </div>
          );
        })}

        {topics.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-700 px-3.5 py-3 text-xs text-slate-500 dark:text-slate-400">
            No topics listed for this milestone yet.
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Builds a rounded orthogonal S-curve SVG path flowing from card A to card B
 * through the center gutter, returning both the path `d` and the chevron position.
 */
function buildConnectorPath(fromRect, toRect, canvasRect, fromSide) {
  const relFromTop = fromRect.top - canvasRect.top;
  const relFromBottom = fromRect.bottom - canvasRect.top;
  const relFromLeft = fromRect.left - canvasRect.left;
  const relFromRight = fromRect.right - canvasRect.left;

  const relToTop = toRect.top - canvasRect.top;
  const relToBottom = toRect.bottom - canvasRect.top;
  const relToLeft = toRect.left - canvasRect.left;
  const relToRight = toRect.right - canvasRect.left;

  const clampY = (y, top, bottom) => {
    const pad = Math.min(44, (bottom - top) / 2);
    return Math.max(top + pad, Math.min(bottom - pad, y));
  };

  let x1, x2;
  if (fromSide === "left") {
    x1 = relFromRight;
    x2 = relToLeft;
  } else {
    x1 = relFromLeft;
    x2 = relToRight;
  }

  let y1 = clampY(relFromTop + fromRect.height * 0.42, relFromTop, relFromBottom);
  let y2 = clampY(relToTop + toRect.height * 0.42, relToTop, relToBottom);

  // Ensure a pleasant vertical drop when possible
  if (y2 - y1 < 36) {
    const minY1 = relFromTop + Math.min(36, fromRect.height * 0.25);
    const maxY2 = relToBottom - Math.min(36, toRect.height * 0.25);
    if (maxY2 - minY1 >= 44) {
      y1 = Math.max(minY1, Math.min(y1, maxY2 - 44));
      y2 = Math.min(maxY2, Math.max(y2, y1 + 44));
    }
  }

  const mx = (x1 + x2) / 2;
  const dirX1 = mx > x1 ? 1 : -1;
  const dirX2 = x2 > mx ? 1 : -1;
  const dy = y2 - y1;
  const dirY = dy >= 0 ? 1 : -1;

  const horizSpace = Math.abs(mx - x1);
  const vertSpace = Math.abs(dy);
  const r = Math.max(0, Math.min(20, horizSpace * 0.72, vertSpace / 2));

  let d;
  if (vertSpace < 4) {
    d = `M ${x1} ${y1} L ${x2} ${y2}`;
  } else {
    d = [
      `M ${x1} ${y1}`,
      `L ${mx - dirX1 * r} ${y1}`,
      `Q ${mx} ${y1} ${mx} ${y1 + dirY * r}`,
      `L ${mx} ${y2 - dirY * r}`,
      `Q ${mx} ${y2} ${mx + dirX2 * r} ${y2}`,
      `L ${x2} ${y2}`,
    ].join(" ");
  }

  const chevron =
    vertSpace >= 42
      ? {
          x: mx,
          y: (y1 + y2) / 2,
          dir: dirY,
        }
      : null;

  return { d, x1, y1, x2, y2, chevron };
}

export const RoadmapShFlowchart = ({
  career,
  steps,
  imageUrl,
  onToggleViewImage,
}) => {
  const navigate = useNavigate();
  const storageKey = `amrita_roadmap_progress_${career?.id}`;
  const [completedMap, setCompletedMap] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [selectedTopic, setSelectedTopic] = useState(null);

  const { data: courses = [] } = useQuery({
    queryKey: ["database-courses"],
    queryFn: () => coursesStore.fetchCourses(),
    initialData: () => {
      const cached = coursesStore.getCourses();
      return cached.length > 0 ? cached : undefined;
    },
    staleTime: 5 * 60 * 1000,
  });

  const handleOpenTopic = useCallback(
    (topic) => {
      if (!topic) return;
      const rawUrl = String(topic.courseUrl || "").trim();
      if (rawUrl) {
        if (/^https?:\/\//i.test(rawUrl)) {
          window.open(rawUrl, "_blank", "noopener,noreferrer");
          return;
        }
        if (rawUrl.startsWith("/")) {
          navigate(rawUrl);
          return;
        }
      }
      if (topic.courseId) {
        navigate(`/watch/${topic.courseId}`);
        return;
      }
      const matched = findMatchingCourse(topic, courses);
      if (matched?.id) {
        navigate(`/watch/${matched.id}`);
        return;
      }
      navigate(`/courses?search=${encodeURIComponent(topic.name || "")}`);
    },
    [courses, navigate]
  );

  const canvasRef = useRef(null);
  const cardRefs = useRef([]);
  const [svgData, setSvgData] = useState({ width: 0, height: 0, connectors: [] });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setCompletedMap(saved ? JSON.parse(saved) : {});
    } catch {
      setCompletedMap({});
    }
  }, [storageKey]);

  const toggleTopic = (topicKey) => {
    setCompletedMap((prev) => {
      const next = { ...prev, [topicKey]: !prev[topicKey] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* ignore storage errors */
      }
      return next;
    });
    setSelectedTopic((prev) =>
      prev && prev.topicKey === topicKey ? { ...prev, isDone: !prev.isDone } : prev
    );
  };

  const resetProgress = () => {
    setCompletedMap({});
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore storage errors */
    }
  };

  const allTopicKeys = useMemo(() => {
    const keys = [];
    steps.forEach((s, sIdx) => {
      (s.topics || []).forEach((t, tIdx) => {
        keys.push(`${sIdx}-${tIdx}-${t.name}`);
      });
    });
    return keys;
  }, [steps]);

  const doneCount = allTopicKeys.filter((k) => completedMap[k]).length;
  const totalCount = allTopicKeys.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  // Partition milestones into alternating left/right columns
  const { leftMilestones, rightMilestones } = useMemo(() => {
    const left = [];
    const right = [];
    steps.forEach((step, idx) => {
      if (idx % 2 === 0) left.push({ step, idx });
      else right.push({ step, idx });
    });
    return { leftMilestones: left, rightMilestones: right };
  }, [steps]);

  const computeConnectors = useCallback(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const canvasRect = canvasEl.getBoundingClientRect();
    if (canvasRect.width === 0 || canvasRect.height === 0) return;

    const connectors = [];
    for (let i = 0; i < steps.length - 1; i++) {
      const fromEl = cardRefs.current[i];
      const toEl = cardRefs.current[i + 1];
      if (!fromEl || !toEl) continue;

      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();
      if (fromRect.width === 0 || toRect.width === 0) continue;

      const fromSide = i % 2 === 0 ? "left" : "right";
      const pathInfo = buildConnectorPath(fromRect, toRect, canvasRect, fromSide);
      connectors.push({
        id: `conn-${i}-${i + 1}`,
        index: i,
        ...pathInfo,
      });
    }

    setSvgData({
      width: canvasRect.width,
      height: canvasRect.height,
      connectors,
    });
  }, [steps]);

  useEffect(() => {
    computeConnectors();
    const raf = requestAnimationFrame(computeConnectors);
    const timer = setTimeout(computeConnectors, 120);

    const canvasEl = canvasRef.current;
    if (!canvasEl || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", computeConnectors);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        window.removeEventListener("resize", computeConnectors);
      };
    }

    const ro = new ResizeObserver(() => computeConnectors());
    ro.observe(canvasEl);
    window.addEventListener("resize", computeConnectors);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      ro.disconnect();
      window.removeEventListener("resize", computeConnectors);
    };
  }, [computeConnectors]);

  return (
    <div className="space-y-4">
      {/* Progress Tracker Bar */}
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-card px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-2.5 py-0.5 tabular-nums">
            {progressPct}% DONE
          </span>
          <span className="text-sm font-semibold text-foreground tabular-nums">
            {doneCount} of {totalCount} Completed
          </span>
        </div>

        <div className="flex-1 max-w-md hidden sm:block">
          <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
            Click box for course • Tick when done
          </span>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={resetProgress}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors hover:bg-accent h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Serpentine Milestone Roadmap Canvas */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#f1f5f9]/75 dark:bg-slate-950/90 p-5 sm:p-8 lg:p-10 shadow-sm">
        {/* Compact Top Legend & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-1 rounded-full bg-[#2563eb]" />
              Core Concept
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-1 rounded-full bg-[#10b981]" />
              Recommended
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-1 rounded-full bg-[#d97706]" />
              Bonus / Optional
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Completed
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {imageUrl && (
              <button
                type="button"
                onClick={onToggleViewImage}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors px-3 h-8 text-xs bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 text-white gap-1.5"
              >
                <ImageIcon className="h-3.5 w-3.5" /> View Uploaded Image
              </button>
            )}
            <Link to="/browse">
              <button
                type="button"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 h-8 text-xs text-slate-800 dark:text-slate-200 gap-1.5"
              >
                <BookOpen className="h-3.5 w-3.5" /> Study Notes
              </button>
            </Link>
          </div>
        </div>

        {/* Desktop Staggered 2-Column Alternating Layout with Gradient Connectors */}
        <div
          ref={canvasRef}
          className="hidden md:grid md:grid-cols-[minmax(0,1fr)_84px_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_104px_minmax(0,1fr)] relative max-w-[1040px] mx-auto"
        >
          {/* Dynamic Gradient Pipe SVG Layer */}
          {svgData.width > 0 && svgData.connectors.length > 0 && (
            <svg
              width={svgData.width}
              height={svgData.height}
              className="absolute inset-0 pointer-events-none z-0 overflow-visible"
              aria-hidden="true"
            >
              <defs>
                {svgData.connectors.map((c) => {
                  const isEmeraldFirst = c.index % 2 === 0;
                  return (
                    <linearGradient
                      key={`grad-${c.id}`}
                      id={`roadmap-pipe-grad-${c.id}`}
                      gradientUnits="userSpaceOnUse"
                      x1={c.x1}
                      y1={c.y1}
                      x2={c.x2}
                      y2={c.y2}
                    >
                      <stop
                        offset="0%"
                        stopColor={isEmeraldFirst ? "#10b981" : "#2563eb"}
                      />
                      <stop
                        offset="55%"
                        stopColor={isEmeraldFirst ? "#0ea5e9" : "#10b981"}
                      />
                      <stop
                        offset="100%"
                        stopColor={isEmeraldFirst ? "#2563eb" : "#059669"}
                      />
                    </linearGradient>
                  );
                })}
              </defs>

              {svgData.connectors.map((c) => (
                <g key={c.id}>
                  <path
                    d={c.d}
                    fill="none"
                    stroke={`url(#roadmap-pipe-grad-${c.id})`}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {c.chevron && (
                    <g
                      transform={`translate(${c.chevron.x}, ${c.chevron.y}) ${
                        c.chevron.dir < 0 ? "rotate(180)" : ""
                      }`}
                    >
                      <circle
                        r="9"
                        className="fill-[#f1f5f9] dark:fill-slate-950"
                        opacity="0.92"
                      />
                      <path
                        d="M -4 -1.5 L 0 2.5 L 4 -1.5"
                        fill="none"
                        stroke="#475569"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  )}
                </g>
              ))}
            </svg>
          )}

          {/* Left Column (Milestones 01, 03, 05, ...) */}
          <div className="flex flex-col gap-12 lg:gap-14 relative z-10">
            {leftMilestones.map(({ step, idx }) => (
              <MilestoneCard
                key={`${step.title}-${idx}`}
                step={step}
                stageIndex={idx}
                completedMap={completedMap}
                onToggleTopic={toggleTopic}
                onSelectStage={setSelectedTopic}
                onOpenTopic={handleOpenTopic}
                courses={courses}
                cardRef={(el) => {
                  cardRefs.current[idx] = el;
                }}
              />
            ))}
          </div>

          {/* Center Gutter for SVG Pipes */}
          <div aria-hidden="true" />

          {/* Right Column (Milestones 02, 04, 06, ...) staggered downward */}
          <div className="flex flex-col gap-12 lg:gap-14 md:mt-36 lg:mt-40 relative z-10">
            {rightMilestones.map(({ step, idx }) => (
              <MilestoneCard
                key={`${step.title}-${idx}`}
                step={step}
                stageIndex={idx}
                completedMap={completedMap}
                onToggleTopic={toggleTopic}
                onSelectStage={setSelectedTopic}
                onOpenTopic={handleOpenTopic}
                courses={courses}
                cardRef={(el) => {
                  cardRefs.current[idx] = el;
                }}
              />
            ))}
          </div>
        </div>

        {/* Mobile Stacked Milestone Layout */}
        <div className="md:hidden flex flex-col">
          {steps.map((step, idx) => (
            <div key={`m-${step.title}-${idx}`} className="flex flex-col">
              <MilestoneCard
                step={step}
                stageIndex={idx}
                completedMap={completedMap}
                onToggleTopic={toggleTopic}
                onSelectStage={setSelectedTopic}
                onOpenTopic={handleOpenTopic}
                courses={courses}
                cardRef={null}
              />
              {idx < steps.length - 1 && (
                <div className="flex flex-col items-center py-1" aria-hidden="true">
                  <div className="w-1.5 h-4 rounded-full bg-gradient-to-b from-emerald-500 to-sky-500" />
                  <div className="my-0.5 h-5 w-5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs">
                    <ChevronDown className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                  </div>
                  <div className="w-1.5 h-4 rounded-full bg-gradient-to-b from-sky-500 to-blue-600" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Topic / Milestone Details Modal */}
      {Boolean(selectedTopic) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setSelectedTopic(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedTopic(null)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col space-y-1.5 text-left pr-6">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] uppercase font-bold tracking-wider ${
                    selectedTopic.isStage
                      ? "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      : (LEVEL_STYLES[selectedTopic.level]?.badgeClass ||
                        LEVEL_STYLES.core.badgeClass)
                  }`}
                >
                  {selectedTopic.isStage
                    ? `MILESTONE ${selectedTopic.milestoneNum || ""}${
                        selectedTopic.duration ? ` • ${selectedTopic.duration}` : ""
                      }`
                    : LEVEL_STYLES[selectedTopic.level]?.label || "Core Concept"}
                </span>
              </div>
              <h3 className="text-lg font-bold leading-snug tracking-tight">
                {selectedTopic.name}
              </h3>
              <p className="text-muted-foreground text-xs sm:text-sm pt-1 leading-relaxed">
                {selectedTopic.description ||
                  `Learn and practice ${selectedTopic.name} as part of the ${career?.title} roadmap.`}
              </p>
            </div>

            {selectedTopic.isStage && Array.isArray(selectedTopic.topics) && (
              <div className="space-y-2 max-h-48 overflow-y-auto pt-1">
                <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" /> Topics in this milestone (click to open course):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTopic.topics.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSelectedTopic(null);
                        handleOpenTopic(t);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-transparent bg-secondary hover:bg-primary hover:text-primary-foreground text-secondary-foreground px-2.5 py-0.5 font-semibold text-xs transition-colors"
                    >
                      {t.name}
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t">
              <Link
                to={`/courses?search=${encodeURIComponent(selectedTopic.name)}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Find Free Courses for "{selectedTopic.name}"
                <ExternalLink className="h-3 w-3" />
              </Link>

              {!selectedTopic.isStage && selectedTopic.topicKey && (
                <button
                  type="button"
                  onClick={() => toggleTopic(selectedTopic.topicKey)}
                  className={`inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors h-9 px-3 text-xs gap-1.5 ${
                    selectedTopic.isDone
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {selectedTopic.isDone ? "Completed" : "Mark as Done"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoadmapShFlowchart;
