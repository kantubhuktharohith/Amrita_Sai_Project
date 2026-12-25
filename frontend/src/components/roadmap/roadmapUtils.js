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

export const LEVEL_STYLES = {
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

export function findMatchingCourse(topic, courses = []) {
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

/**
 * Builds a rounded orthogonal S-curve SVG path flowing from card A to card B
 * through the center gutter, returning both the path `d` and the chevron position.
 */
export function buildConnectorPath(fromRect, toRect, canvasRect, fromSide) {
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
