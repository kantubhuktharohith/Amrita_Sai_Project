import { api } from "@/lib/api";

const STORAGE_PREFIX = "campusorbit_daily_activity_v1";

function getStorageKey(userId) {
  return `${STORAGE_PREFIX}_${userId || "guest"}`;
}

export function toLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDailyActivityMap(userId) {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function setDailyActivityMap(userId, map = {}) {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(map || {}));
  } catch {
    // Ignore storage errors
  }
  return map || {};
}

export function mergeDailyActivityMaps(localMap = {}, remoteMap = {}) {
  const merged = { ...(remoteMap && typeof remoteMap === "object" ? remoteMap : {}) };
  if (localMap && typeof localMap === "object") {
    for (const [key, count] of Object.entries(localMap)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      merged[key] = Math.max(Number(merged[key]) || 0, Number(count) || 0);
    }
  }
  return merged;
}

export function recordDailyActivity(userId, amount = 1) {
  const map = getDailyActivityMap(userId);
  const key = toLocalDateKey(new Date());
  map[key] = (Number(map[key]) || 0) + amount;
  setDailyActivityMap(userId, map);
  if (userId && userId !== "guest") {
    api.profiles.syncActivity(userId, { dailyActivity: map }).catch(() => {});
  }
  return map;
}

function getIntensityLevel(count) {
  return count && count > 0 ? 1 : 0;
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function buildStreakHeatmapData(userId, interviewHistory = [], dailyActivityOverride = null) {
  const activityMap = {
    ...(dailyActivityOverride && typeof dailyActivityOverride === "object"
      ? dailyActivityOverride
      : getDailyActivityMap(userId)),
  };

  // Also count completed mock interviews by their date
  if (Array.isArray(interviewHistory)) {
    interviewHistory.forEach((session) => {
      if (!session?.createdAt) return;
      const d = new Date(session.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = toLocalDateKey(d);
      if (!activityMap[key]) {
        activityMap[key] = 1;
      }
    });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentYear = today.getFullYear();

  const jan1 = new Date(currentYear, 0, 1);
  const dec31 = new Date(currentYear, 11, 31);

  const startSunday = new Date(jan1);
  startSunday.setDate(jan1.getDate() - jan1.getDay());

  const endSaturday = new Date(dec31);
  endSaturday.setDate(dec31.getDate() + (6 - dec31.getDay()));

  const totalDays =
    Math.round((endSaturday.getTime() - startSunday.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const totalWeeks = Math.ceil(totalDays / 7);

  const weeks = [];
  const monthLabels = [];
  let totalActivities = 0;

  const cursor = new Date(startSunday);
  for (let w = 0; w < totalWeeks; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const dateObj = new Date(cursor);
      const key = toLocalDateKey(dateObj);
      const isOutsideYear = dateObj.getFullYear() !== currentYear;
      const isFuture = dateObj > today;
      const count = isOutsideYear || isFuture ? 0 : Number(activityMap[key]) || 0;
      totalActivities += count;

      if (!isOutsideYear && dateObj.getDate() === 1) {
        monthLabels.push({
          weekIndex: w,
          label: MONTH_NAMES[dateObj.getMonth()],
        });
      }

      days.push({
        key,
        date: dateObj,
        count,
        level: isOutsideYear ? -1 : isFuture ? 0 : getIntensityLevel(count),
        isOutsideYear,
        isFuture,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(days);
  }

  // Current streak (consecutive days ending today or yesterday)
  let currentStreak = 0;
  const checkDate = new Date(today);
  const todayKey = toLocalDateKey(checkDate);
  if ((Number(activityMap[todayKey]) || 0) === 0) {
    checkDate.setDate(checkDate.getDate() - 1);
  }
  while (true) {
    const k = toLocalDateKey(checkDate);
    if ((Number(activityMap[k]) || 0) > 0) {
      currentStreak += 1;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Longest streak across the year
  let longestStreak = 0;
  let running = 0;
  weeks.forEach((week) => {
    week.forEach((day) => {
      if (day.isOutsideYear || day.isFuture) return;
      if (day.count > 0) {
        running += 1;
        if (running > longestStreak) longestStreak = running;
      } else {
        running = 0;
      }
    });
  });

  return {
    year: currentYear,
    weeks,
    monthLabels,
    totalActivities,
    currentStreak,
    longestStreak,
  };
}
