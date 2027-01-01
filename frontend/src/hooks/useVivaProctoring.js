import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export const MAX_EXAM_VIOLATIONS = 3;

export function useVivaProctoring({
  isExamLocked,
  stopSpeaking,
  onAutoSubmit,
}) {
  const [violations, setViolations] = useState(0);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const hasEnteredFullscreenRef = useRef(false);
  const lastViolationAtRef = useRef(0);

  const resetProctoring = useCallback(() => {
    setViolations(0);
    setAutoSubmitted(false);
    hasEnteredFullscreenRef.current = false;
    lastViolationAtRef.current = 0;
  }, []);

  const enterFullscreen = useCallback(async () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen();
      }
      setIsFullscreen(Boolean(document.fullscreenElement));
      if (document.fullscreenElement) {
        hasEnteredFullscreenRef.current = true;
      }
    } catch {
      // Browser may block fullscreen if not triggered by a direct user gesture
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    } finally {
      setIsFullscreen(false);
    }
  }, []);

  const recordViolation = useCallback(
    (reason) => {
      const now = Date.now();
      if (now - lastViolationAtRef.current < 1200) return;
      lastViolationAtRef.current = now;

      setViolations((prev) => {
        const next = prev + 1;
        if (next >= MAX_EXAM_VIOLATIONS) {
          stopSpeaking();
          setAutoSubmitted(true);
          onAutoSubmit();
          exitFullscreen();
          toast.error(
            `Exam auto-submitted (${MAX_EXAM_VIOLATIONS}/${MAX_EXAM_VIOLATIONS} violations): ${reason}.`,
          );
        } else {
          toast.warning(
            `Warning ${next}/${MAX_EXAM_VIOLATIONS}: ${reason}. Leaving the exam window again will auto-submit your viva.`,
          );
        }
        return next;
      });
    },
    [stopSpeaking, exitFullscreen, onAutoSubmit],
  );

  useEffect(() => {
    if (!isExamLocked) return;

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        hasEnteredFullscreenRef.current = true;
      } else if (hasEnteredFullscreenRef.current) {
        recordViolation("Exited fullscreen mode");
      }
    };
    const handleVisibilityChange = () => {
      if (document.hidden) recordViolation("Switched tab or minimized browser");
    };
    const handleWindowBlur = () => recordViolation("Left the exam window");
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const preventAction = (e) => e.preventDefault();
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;
      const blockedShortcut =
        key === "f12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        (ctrlOrMeta && ["u", "p", "s", "c", "v", "x"].includes(key));
      if (blockedShortcut) e.preventDefault();
    };

    setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("contextmenu", preventAction);
    document.addEventListener("copy", preventAction);
    document.addEventListener("cut", preventAction);
    document.addEventListener("paste", preventAction);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("contextmenu", preventAction);
      document.removeEventListener("copy", preventAction);
      document.removeEventListener("cut", preventAction);
      document.removeEventListener("paste", preventAction);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExamLocked, recordViolation]);

  useEffect(() => {
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  return {
    violations,
    autoSubmitted,
    setAutoSubmitted,
    isFullscreen,
    enterFullscreen,
    exitFullscreen,
    resetProctoring,
  };
}
