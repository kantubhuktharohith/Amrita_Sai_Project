import { createSyncedStore } from "@/lib/storage";

const store = createSyncedStore({
  prefix: "campusorbit_course_progress",
  syncKey: "courseProgress",
  getDefault: () => ({}),
});

const readMap = (userId) => store.read(userId);
const writeMap = (userId, map) => store.write(userId, map);

export function getAllCourseProgress(userId) {
  return readMap(userId);
}

export function setAllCourseProgress(userId, map = {}) {
  return store.write(userId, map || {}, { sync: false });
}

export function mergeCourseProgressMaps(localMap = {}, remoteMap = {}) {
  const merged = { ...(remoteMap && typeof remoteMap === "object" ? remoteMap : {}) };
  if (localMap && typeof localMap === "object") {
    for (const [courseId, localEntry] of Object.entries(localMap)) {
      if (!localEntry || typeof localEntry !== "object") continue;
      const remoteEntry = merged[courseId];
      if (!remoteEntry || typeof remoteEntry !== "object") {
        merged[courseId] = localEntry;
        continue;
      }
      const topicSet = new Set([
        ...(Array.isArray(remoteEntry.completedTopics) ? remoteEntry.completedTopics : []),
        ...(Array.isArray(localEntry.completedTopics) ? localEntry.completedTopics : []),
      ]);
      merged[courseId] = {
        ...remoteEntry,
        ...localEntry,
        enrolled: Boolean(remoteEntry.enrolled || localEntry.enrolled),
        completed: Boolean(remoteEntry.completed || localEntry.completed),
        completedTopics: Array.from(topicSet),
        studySeconds: Math.max(
          Number(remoteEntry.studySeconds) || 0,
          Number(localEntry.studySeconds) || 0,
        ),
        enrolledAt: remoteEntry.enrolledAt || localEntry.enrolledAt || null,
        completedAt: remoteEntry.completedAt || localEntry.completedAt || null,
      };
    }
  }
  return merged;
}

export function getCourseProgress(userId, courseId, topics = []) {
  const map = readMap(userId);
  const entry = map[courseId];
  if (!entry) {
    return {
      enrolled: false,
      completedTopics: [],
      progressPercent: 0,
      completed: false,
      enrolledAt: null,
      completedAt: null,
    };
  }

  const total = Array.isArray(topics) ? topics.length : 0;
  const completedTopics = Array.isArray(entry.completedTopics)
    ? entry.completedTopics.filter((t) => !total || topics.includes(t))
    : [];

  let progressPercent = 0;
  if (entry.completed) {
    progressPercent = 100;
  } else if (total > 0) {
    progressPercent = Math.round((completedTopics.length / total) * 100);
  }

  return {
    enrolled: Boolean(entry.enrolled),
    completedTopics,
    progressPercent,
    completed: Boolean(entry.completed) || (total > 0 && completedTopics.length === total),
    studySeconds: Number(entry.studySeconds || 0),
    enrolledAt: entry.enrolledAt || null,
    completedAt: entry.completedAt || null,
  };
}

export function addCourseStudyTime(userId, courseId, deltaSeconds = 10) {
  if (!courseId || deltaSeconds <= 0) return readMap(userId);
  const map = readMap(userId);
  const existing = map[courseId] || {
    enrolled: true,
    enrolledAt: new Date().toISOString(),
    completedTopics: [],
    completed: false,
  };
  map[courseId] = {
    ...existing,
    enrolled: true,
    enrolledAt: existing.enrolledAt || new Date().toISOString(),
    studySeconds: Number(existing.studySeconds || 0) + deltaSeconds,
  };
  writeMap(userId, map);
  return map;
}

export function dropCourse(userId, courseId) {
  const map = readMap(userId);
  delete map[courseId];
  writeMap(userId, map);
  return map;
}

export function getTotalStudySeconds(progressMap = {}) {
  return Object.values(progressMap).reduce(
    (sum, entry) => sum + Number(entry?.studySeconds || 0),
    0
  );
}

export function formatStudyHours(seconds = 0) {
  const totalSec = Math.max(0, Number(seconds || 0));
  const hours = totalSec / 3600;
  return `${hours.toFixed(1)} hrs`;
}

export function formatStudyMinutesLabel(seconds = 0) {
  const totalSec = Math.max(0, Number(seconds || 0));
  if (totalSec < 60) return `${totalSec}s studied`;
  const mins = Math.round(totalSec / 60);
  if (mins < 60) return `${mins} min${mins !== 1 ? "s" : ""} studied`;
  return `${(totalSec / 3600).toFixed(1)} hrs studied`;
}

export function enrollInCourse(userId, courseId) {
  const map = readMap(userId);
  const existing = map[courseId] || {};
  map[courseId] = {
    ...existing,
    enrolled: true,
    enrolledAt: existing.enrolledAt || new Date().toISOString(),
    completedTopics: existing.completedTopics || [],
    completed: Boolean(existing.completed),
  };
  writeMap(userId, map);
  return map;
}

export function toggleTopicCompletion(userId, courseId, topic, allTopics = []) {
  const map = readMap(userId);
  const existing = map[courseId] || {
    enrolled: true,
    enrolledAt: new Date().toISOString(),
    completedTopics: [],
  };

  const currentSet = new Set(existing.completedTopics || []);
  if (currentSet.has(topic)) {
    currentSet.delete(topic);
  } else {
    currentSet.add(topic);
  }

  const nextTopics = Array.from(currentSet);
  const isAllDone =
    allTopics.length > 0 && allTopics.every((t) => currentSet.has(t));

  map[courseId] = {
    ...existing,
    enrolled: true,
    enrolledAt: existing.enrolledAt || new Date().toISOString(),
    completedTopics: nextTopics,
    completed: isAllDone,
    completedAt: isAllDone ? existing.completedAt || new Date().toISOString() : null,
  };
  writeMap(userId, map);
  return map;
}

export function markTopicsCompleted(userId, courseId, topicsToMark = [], allTopics = []) {
  if (!courseId || !Array.isArray(topicsToMark) || topicsToMark.length === 0) {
    return { map: readMap(userId), added: [] };
  }
  const map = readMap(userId);
  const existing = map[courseId] || {
    enrolled: true,
    enrolledAt: new Date().toISOString(),
    completedTopics: [],
  };

  const currentSet = new Set(existing.completedTopics || []);
  const added = [];
  for (const topic of topicsToMark) {
    if (topic && !currentSet.has(topic)) {
      currentSet.add(topic);
      added.push(topic);
    }
  }

  if (added.length === 0 && existing.enrolled) {
    return { map, added: [] };
  }

  const nextTopics = Array.from(currentSet);
  const isAllDone =
    allTopics.length > 0 && allTopics.every((t) => currentSet.has(t));

  map[courseId] = {
    ...existing,
    enrolled: true,
    enrolledAt: existing.enrolledAt || new Date().toISOString(),
    completedTopics: nextTopics,
    completed: Boolean(existing.completed) || isAllDone,
    completedAt:
      existing.completedAt || (isAllDone ? new Date().toISOString() : null),
  };
  writeMap(userId, map);
  return { map, added };
}

export function setCourseCompleted(userId, courseId, completed, allTopics = []) {
  const map = readMap(userId);
  const existing = map[courseId] || {
    enrolled: true,
    enrolledAt: new Date().toISOString(),
  };

  map[courseId] = {
    ...existing,
    enrolled: true,
    enrolledAt: existing.enrolledAt || new Date().toISOString(),
    completedTopics: completed ? [...allTopics] : [],
    completed,
    completedAt: completed ? new Date().toISOString() : null,
  };
  writeMap(userId, map);
  return map;
}
