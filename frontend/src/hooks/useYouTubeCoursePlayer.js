import { useEffect } from "react";
import { toast } from "sonner";
import {
  getCourseProgress,
  enrollInCourse,
  markTopicsCompleted,
  setCourseCompleted,
} from "@/lib/courseProgress";

export function useYouTubeCoursePlayer({
  embedUrl,
  courseId,
  userId,
  topics,
  playerDomId,
  setActiveTopicIndex,
  onProgressChange,
}) {
  useEffect(() => {
    if (!embedUrl || !courseId) return;

    let player = null;
    let pollTimer = null;
    let cancelled = false;

    const syncFromPlayback = () => {
      if (!player || typeof player.getCurrentTime !== "function") return;
      const duration = Number(player.getDuration?.() || 0);
      const currentTime = Number(player.getCurrentTime?.() || 0);
      if (duration <= 0 || topics.length === 0) return;

      const ratio = Math.min(1, Math.max(0, currentTime / duration));
      const currentIdx = Math.min(
        topics.length - 1,
        Math.floor(ratio * topics.length),
      );
      setActiveTopicIndex(currentIdx);

      if (!userId) return;

      const dueTopics = topics.filter(
        (_topic, idx) => ratio >= (idx + 0.85) / topics.length,
      );
      if (dueTopics.length > 0) {
        const { added } = markTopicsCompleted(
          userId,
          courseId,
          dueTopics,
          topics,
        );
        if (added.length > 0) {
          onProgressChange();
          toast.success(
            added.length === 1
              ? `Module completed: ${added[0]}`
              : `${added.length} modules completed!`,
          );
        }
      }
    };

    const startPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      syncFromPlayback();
      pollTimer = setInterval(syncFromPlayback, 2000);
    };

    const stopPolling = () => {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const initPlayer = () => {
      if (cancelled || !window.YT?.Player) return;
      const el = document.getElementById(playerDomId);
      if (!el) return;

      player = new window.YT.Player(playerDomId, {
        events: {
          onStateChange: (event) => {
            if (cancelled) return;
            const state = event?.data;
            if (state === 1) {
              if (userId) {
                const currentProg = getCourseProgress(userId, courseId, topics);
                if (!currentProg.enrolled) {
                  enrollInCourse(userId, courseId);
                  onProgressChange();
                }
              }
              startPolling();
            } else if (state === 0) {
              stopPolling();
              if (userId) {
                if (topics.length > 0) {
                  const { added } = markTopicsCompleted(
                    userId,
                    courseId,
                    topics,
                    topics,
                  );
                  if (added.length > 0) {
                    toast.success("All course modules completed!");
                  }
                } else {
                  setCourseCompleted(userId, courseId, true, topics);
                  toast.success("Course completed!");
                }
                onProgressChange();
              }
              setActiveTopicIndex(-1);
            } else {
              stopPolling();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]',
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        document.head.appendChild(tag);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === "function") prevReady();
        initPlayer();
      };
    }

    return () => {
      cancelled = true;
      stopPolling();
      try {
        player?.destroy?.();
      } catch {
        // Ignore player cleanup errors
      }
    };
  }, [
    embedUrl,
    courseId,
    userId,
    topics,
    playerDomId,
    setActiveTopicIndex,
    onProgressChange,
  ]);
}
