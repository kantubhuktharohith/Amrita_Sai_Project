import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Check, RotateCcw, BookOpen, HelpCircle, Sparkles, Image as ImageIcon, ExternalLink, Layers, X } from "lucide-react";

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
      duration: "Phase 1",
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
      duration: "Phase 2",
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
      duration: "Phase 3",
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
      duration: "Capstone",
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
    badgeBg: "bg-[#7c3aed]",
    label: "Personal Recommendation / Core",
  },
  recommended: {
    badgeBg: "bg-[#16a34a]",
    label: "Alternative / Recommended Option",
  },
  optional: {
    badgeBg: "bg-slate-400",
    label: "Order in roadmap not strict (Learn anytime)",
  },
};

function StatusMarker({ level = "core", completed = false, onClick, title }) {
  const style = LEVEL_STYLES[level] || LEVEL_STYLES.core;
  const bg = completed ? "bg-emerald-600 ring-2 ring-emerald-300" : style.badgeBg;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      title={title || (completed ? "Completed — click to unmark" : "Click to mark Done")}
      className={`h-4 w-4 rounded-full ${bg} text-white flex items-center justify-center shrink-0 shadow-xs transition-transform hover:scale-110`}
    >
      <Check className="h-2.5 w-2.5 stroke-[3]" />
    </button>
  );
}

/**
 * Single roadmap stage row with central yellow node, left/right beige-yellow topic boxes,
 * and dynamic SVG dotted blue connectors matching the roadmap.sh layout.
 */
function RoadmapStageRow({
  step,
  stageIndex,
  isLast,
  completedMap,
  onToggleTopic,
  onSelectTopic,
}) {
  const rowRef = useRef(null);
  const centerRef = useRef(null);
  const leftRefs = useRef([]);
  const rightRefs = useRef([]);
  const [connectors, setConnectors] = useState([]);
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });

  const topics = useMemo(() => step.topics || [], [step.topics]);
  const mid = Math.ceil(topics.length / 2);
  const leftTopics = useMemo(() => topics.slice(0, mid), [topics, mid]);
  const rightTopics = useMemo(() => topics.slice(mid), [topics, mid]);

  const computePaths = useCallback(() => {
    const rowEl = rowRef.current;
    const centerEl = centerRef.current;
    if (!rowEl || !centerEl) return;

    const rowRect = rowEl.getBoundingClientRect();
    const cRect = centerEl.getBoundingClientRect();
    if (rowRect.width === 0 || cRect.width === 0) return;

    const cLeft = cRect.left - rowRect.left;
    const cRight = cRect.right - rowRect.left;
    const cMidY = cRect.top - rowRect.top + cRect.height / 2;

    const paths = [];

    leftTopics.forEach((_, idx) => {
      const el = leftRefs.current[idx];
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x1 = cLeft;
      const y1 = cMidY;
      const x2 = r.right - rowRect.left;
      const y2 = r.top - rowRect.top + r.height / 2;
      const cx = (x1 + x2) / 2;
      paths.push({
        key: `L-${idx}`,
        d: `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`,
      });
    });

    rightTopics.forEach((_, idx) => {
      const el = rightRefs.current[idx];
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x1 = cRight;
      const y1 = cMidY;
      const x2 = r.left - rowRect.left;
      const y2 = r.top - rowRect.top + r.height / 2;
      const cx = (x1 + x2) / 2;
      paths.push({
        key: `R-${idx}`,
        d: `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`,
      });
    });

    setSvgSize({ width: rowRect.width, height: rowRect.height });
    setConnectors(paths);
  }, [leftTopics, rightTopics]);

  useEffect(() => {
    computePaths();
    const rowEl = rowRef.current;
    if (!rowEl || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", computePaths);
      return () => window.removeEventListener("resize", computePaths);
    }
    const ro = new ResizeObserver(() => computePaths());
    ro.observe(rowEl);
    window.addEventListener("resize", computePaths);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", computePaths);
    };
  }, [computePaths]);

  const stageAllDone =
    topics.length > 0 &&
    topics.every((t, tIdx) => {
      const k = `${stageIndex}-${tIdx}-${t.name}`;
      return !!completedMap[k];
    });

  return (
    <div className="relative">
      {/* Desktop roadmap.sh 3-column layout */}
      <div
        ref={rowRef}
        className="hidden md:grid md:grid-cols-[1fr_230px_1fr] items-center gap-6 py-5 relative"
      >
        {/* Dynamic SVG dotted blue connectors */}
        {svgSize.width > 0 && (
          <svg
            width={svgSize.width}
            height={svgSize.height}
            className="absolute inset-0 pointer-events-none z-0 overflow-visible"
          >
            {/* Central spine vertical line segment */}
            <line
              x1={svgSize.width / 2}
              y1={stageIndex === 0 ? svgSize.height / 2 - 28 : 0}
              x2={svgSize.width / 2}
              y2={isLast ? svgSize.height / 2 : svgSize.height + 24}
              stroke="#2563eb"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {connectors.map((c) => (
              <path
                key={c.key}
                d={c.d}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                strokeDasharray="3.5 4.5"
                strokeLinecap="round"
              />
            ))}
          </svg>
        )}

        {/* Left Branches */}
        <div className="flex flex-col items-end gap-2.5 pr-4 relative z-10">
          {leftTopics.map((topic, idx) => {
            const globalIdx = idx;
            const topicKey = `${stageIndex}-${globalIdx}-${topic.name}`;
            const isDone = !!completedMap[topicKey];

            return (
              <div
                key={topicKey}
                ref={(el) => {
                  leftRefs.current[idx] = el;
                }}
                onClick={() => onSelectTopic({ ...topic, topicKey, isDone })}
                className={`group relative w-full max-w-[270px] cursor-pointer rounded-[5px] border-2 border-slate-900 px-3 py-2 text-xs font-semibold transition-all shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_#0f172a] flex items-center justify-between gap-2 ${
                  isDone
                    ? "bg-[#fef9c3]/75 text-slate-500 line-through"
                    : "bg-[#fde68a] text-slate-900 hover:bg-[#fcd34d]"
                }`}
              >
                <span className="leading-snug text-left">{topic.name}</span>
                <StatusMarker
                  level={topic.level}
                  completed={isDone}
                  onClick={() => onToggleTopic(topicKey)}
                />
              </div>
            );
          })}
        </div>

        {/* Center Main Yellow Spine Node */}
        <div className="flex flex-col items-center justify-center relative z-10">
          <button
            ref={centerRef}
            type="button"
            onClick={() =>
              onSelectTopic({
                name: step.title,
                description:
                  step.description ||
                  `Stage ${step.stepNumber || stageIndex + 1} covering ${topics.length} topics.`,
                level: "core",
                isStage: true,
                duration: step.duration,
                topics,
              })
            }
            className={`w-full max-w-[220px] rounded-[6px] border-2 border-slate-900 px-4 py-2.5 text-center transition-all shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 ${
              stageAllDone
                ? "bg-[#fef08a] text-slate-800 ring-2 ring-emerald-500"
                : "bg-[#fde047] text-slate-950 hover:bg-[#facc15]"
            }`}
          >
            <div className="text-xs sm:text-sm font-extrabold leading-tight">
              {step.title}
            </div>
            {step.duration && (
              <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
                {step.duration}
              </div>
            )}
          </button>
        </div>

        {/* Right Branches */}
        <div className="flex flex-col items-start gap-2.5 pl-4 relative z-10">
          {rightTopics.map((topic, idx) => {
            const globalIdx = mid + idx;
            const topicKey = `${stageIndex}-${globalIdx}-${topic.name}`;
            const isDone = !!completedMap[topicKey];

            return (
              <div
                key={topicKey}
                ref={(el) => {
                  rightRefs.current[idx] = el;
                }}
                onClick={() => onSelectTopic({ ...topic, topicKey, isDone })}
                className={`group relative w-full max-w-[270px] cursor-pointer rounded-[5px] border-2 border-slate-900 px-3 py-2 text-xs font-semibold transition-all shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_#0f172a] flex items-center justify-between gap-2 ${
                  isDone
                    ? "bg-[#fef9c3]/75 text-slate-500 line-through"
                    : "bg-[#fde68a] text-slate-900 hover:bg-[#fcd34d]"
                }`}
              >
                <StatusMarker
                  level={topic.level}
                  completed={isDone}
                  onClick={() => onToggleTopic(topicKey)}
                />
                <span className="leading-snug text-right flex-1">{topic.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile stacked flowchart layout */}
      <div className="md:hidden relative pl-6 pb-5 space-y-2.5">
        {!isLast && (
          <div className="absolute left-[11px] top-4 bottom-0 w-0.5 bg-blue-600" />
        )}
        <div className="relative">
          <div className="absolute -left-[19px] top-3 h-3 w-3 rounded-full bg-blue-600 border-2 border-white" />
          <div className="rounded-[6px] border-2 border-slate-900 bg-[#fde047] text-slate-950 px-3.5 py-2 shadow-[2px_2px_0px_#0f172a]">
            <div className="text-xs font-extrabold">{step.title}</div>
            {step.duration && (
              <div className="text-[10px] font-semibold text-slate-700">{step.duration}</div>
            )}
          </div>
        </div>
        <div className="grid gap-2 pl-2 border-l-2 border-dashed border-blue-500/70 ml-2">
          {topics.map((topic, tIdx) => {
            const topicKey = `${stageIndex}-${tIdx}-${topic.name}`;
            const isDone = !!completedMap[topicKey];
            return (
              <div
                key={topicKey}
                onClick={() => onSelectTopic({ ...topic, topicKey, isDone })}
                className={`rounded-[5px] border-2 border-slate-900 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 shadow-[2px_2px_0px_#0f172a] ${
                  isDone ? "bg-[#fef9c3]/80 text-slate-500 line-through" : "bg-[#fde68a] text-slate-900"
                }`}
              >
                <span>{topic.name}</span>
                <StatusMarker
                  level={topic.level}
                  completed={isDone}
                  onClick={() => onToggleTopic(topicKey)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const RoadmapShFlowchart = ({
  career,
  steps,
  imageUrl,
  onToggleViewImage,
}) => {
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
      } catch { /* ignore storage errors */ }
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
    } catch { /* ignore storage errors */ }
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

  return (
    <div className="space-y-4">
      {/* roadmap.sh-style Progress Tracker Bar */}
      <div className="rounded-lg border bg-card px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-400/20 text-amber-900 dark:text-amber-300 text-xs font-bold px-2.5 py-0.5 transition-colors">
            {progressPct}% DONE
          </span>
          <span className="text-sm font-semibold text-foreground">
            {doneCount} of {totalCount} Done
          </span>
        </div>

        <div className="flex-1 max-w-md hidden sm:block">
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
            Track Progress
          </span>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={resetProgress}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Main White/Clean Flowchart Canvas matching roadmap.sh */}
      <div className="rounded-xl border bg-white dark:bg-slate-950/95 text-slate-900 dark:text-slate-100 p-4 sm:p-8 shadow-sm overflow-x-auto">
        {/* Top Row: Legend Box (Left) + Info Box (Right) */}
        <div className="flex flex-col lg:flex-row items-start justify-between gap-4 mb-6">
          {/* Legend Card */}
          <div className="rounded-md border-2 border-slate-900 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-xs space-y-2 shadow-[2px_2px_0px_#0f172a] w-full lg:w-auto lg:min-w-[300px]">
            <div className="flex items-center gap-2.5">
              <span className="h-4 w-4 rounded-full bg-[#7c3aed] text-white flex items-center justify-center shrink-0">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Personal Recommendation / Core
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-4 w-4 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Alternative / Recommended Option
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-4 w-4 rounded-full bg-slate-400 text-white flex items-center justify-center shrink-0">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Order not strict (Learn anytime)
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-4 w-4 rounded-full bg-emerald-600 ring-2 ring-emerald-300 text-white flex items-center justify-center shrink-0">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Completed (Click badge to toggle)
              </span>
            </div>
          </div>

          {/* Center Title Badge on Canvas */}
          <div className="self-center text-center py-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 font-bold mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              {career?.category || "Career Roadmap"}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {career?.title}
            </h2>
          </div>

          {/* Right Resource / Original Diagram Box */}
          <div className="rounded-md border-2 border-slate-900 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-xs space-y-2 shadow-[2px_2px_0px_#0f172a] w-full lg:w-auto lg:min-w-[260px]">
            <p className="text-slate-600 dark:text-slate-300 font-medium">
              Click any topic box for details, or click its corner checkmark to track progress.
            </p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {imageUrl && (
                <button
                  type="button"
                  onClick={onToggleViewImage}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-7 text-xs bg-[#5b21b6] hover:bg-[#4c1d95] text-white gap-1.5"
                >
                  <ImageIcon className="h-3.5 w-3.5" /> View Uploaded Image
                </button>
              )}
              <Link to="/browse">
                <button
                  type="button"
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border bg-background hover:bg-accent hover:text-accent-foreground px-3 h-7 text-xs border-slate-900 dark:border-slate-600 text-slate-900 dark:text-slate-100 gap-1"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Study Notes
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* Flowchart Spine & Branch Rows */}
        <div className="max-w-5xl mx-auto pt-2">
          {steps.map((step, idx) => (
            <RoadmapStageRow
              key={`${step.title}-${idx}`}
              step={step}
              stageIndex={idx}
              isLast={idx === steps.length - 1}
              completedMap={completedMap}
              onToggleTopic={toggleTopic}
              onSelectTopic={setSelectedTopic}
            />
          ))}
        </div>
      </div>

      {/* Topic Details Modal when clicking a node */}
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
                <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors text-foreground text-[10px] uppercase font-bold">
                  {selectedTopic.isStage
                    ? selectedTopic.duration || "Roadmap Stage"
                    : (LEVEL_STYLES[selectedTopic.level]?.label || "Core Topic")}
                </span>
              </div>
              <h3 className="text-lg font-bold leading-none tracking-tight">
                {selectedTopic.name}
              </h3>
              <p className="text-muted-foreground text-xs sm:text-sm pt-1 leading-relaxed">
                {selectedTopic.description ||
                  `Learn and practice ${selectedTopic.name} as part of the ${career?.title} roadmap.`}
              </p>
            </div>

            {selectedTopic.isStage && Array.isArray(selectedTopic.topics) && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
                <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" /> Topics in this stage:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTopic.topics.map((t, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 font-semibold transition-colors text-xs"
                    >
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-3 border-t">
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
                  className={`inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 px-3 text-xs gap-1.5 ${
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
