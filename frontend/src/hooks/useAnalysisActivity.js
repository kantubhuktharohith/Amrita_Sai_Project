import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  getAllCourseProgress,
  setAllCourseProgress,
  mergeCourseProgressMaps,
} from "@/lib/courseProgress";
import {
  getInterviewHistory,
  setInterviewHistory,
  mergeInterviewHistories,
} from "@/lib/mockInterviewHistory";
import {
  getUserNoteDownloads,
  setUserNoteDownloads,
  mergeNoteDownloads,
} from "@/lib/noteDownloadHistory";
import {
  getDailyActivityMap,
  setDailyActivityMap,
  mergeDailyActivityMaps,
} from "@/lib/dailyStreak";

export function useAnalysisActivity(userId) {
  const [progressMap, setProgressMap] = useState(() =>
    getAllCourseProgress(userId),
  );
  const [interviewHistory, setInterviewHistoryState] = useState(() =>
    getInterviewHistory(userId),
  );
  const [noteDownloads, setNoteDownloadsState] = useState(() =>
    getUserNoteDownloads(userId),
  );
  const [dailyActivity, setDailyActivityState] = useState(() =>
    getDailyActivityMap(userId),
  );

  useEffect(() => {
    const localProgress = getAllCourseProgress(userId);
    const localInterviews = getInterviewHistory(userId);
    const localDownloads = getUserNoteDownloads(userId);
    const localDaily = getDailyActivityMap(userId);

    setProgressMap(localProgress);
    setInterviewHistoryState(localInterviews);
    setNoteDownloadsState(localDownloads);
    setDailyActivityState(localDaily);

    if (!userId) return;
    let cancelled = false;

    const sync = (merged) =>
      api.profiles.syncActivity(userId, {
        courseProgress: merged.courseProgress,
        interviewHistory: merged.interviewHistory,
        noteDownloads: merged.noteDownloads,
        dailyActivity: merged.dailyActivity,
      });

    api.profiles
      .getActivity(userId)
      .then((res) => {
        if (cancelled) return;
        const remote = res?.data || {};
        const mergedProgress = mergeCourseProgressMaps(
          localProgress,
          remote.courseProgress,
        );
        const mergedInterviews = mergeInterviewHistories(
          localInterviews,
          remote.interviewHistory,
        );
        const mergedDownloads = mergeNoteDownloads(
          localDownloads,
          remote.noteDownloads,
        );
        const mergedDaily = mergeDailyActivityMaps(
          localDaily,
          remote.dailyActivity || {},
        );

        setAllCourseProgress(userId, mergedProgress);
        setInterviewHistory(userId, mergedInterviews);
        setUserNoteDownloads(userId, mergedDownloads);
        setDailyActivityMap(userId, mergedDaily);

        setProgressMap(mergedProgress);
        setInterviewHistoryState(mergedInterviews);
        setNoteDownloadsState(mergedDownloads);
        setDailyActivityState(mergedDaily);

        return sync({
          courseProgress: mergedProgress,
          interviewHistory: mergedInterviews,
          noteDownloads: mergedDownloads,
          dailyActivity: mergedDaily,
        });
      })
      .catch(() => {
        if (cancelled) return;
        console.warn(
          "[AnalysisPage] Could not fetch remote activity before sync; skipping overwrite.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return {
    progressMap,
    setProgressMap,
    interviewHistory,
    noteDownloads,
    dailyActivity,
  };
}
