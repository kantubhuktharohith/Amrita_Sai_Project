import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { coursesStore } from "@/lib/coursesStore";
import {
  CheckCircle2,
  RotateCcw,
  BookOpen,
  HelpCircle,
  Image as ImageIcon,
  ChevronDown,
} from "lucide-react";
import {
  resolveRoadmapSteps,
  buildConnectorPath,
} from "./roadmap/roadmapUtils";
import { MilestoneCard } from "./roadmap/MilestoneCard";
import { TopicDetailModal } from "./roadmap/TopicDetailModal";

export { resolveRoadmapSteps };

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
      navigate(`/courses?search=${encodeURIComponent(topic.name || "")}`);
    },
    [navigate]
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
      <TopicDetailModal
        selectedTopic={selectedTopic}
        careerTitle={career?.title}
        onClose={() => setSelectedTopic(null)}
        onOpenTopic={handleOpenTopic}
        onToggleTopic={toggleTopic}
      />
    </div>
  );
};

export default RoadmapShFlowchart;
