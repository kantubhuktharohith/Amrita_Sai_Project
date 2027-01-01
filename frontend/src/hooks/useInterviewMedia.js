import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export const getSpeechRecognition = () =>
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

export function useInterviewMedia({
  stateRef,
  handleSendRef,
  setAnswer,
  ttsSupported,
  speechSupported,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(ttsSupported);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraEnabled(false);
  }, []);

  const stopVoiceInput = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const startVoiceInput = useCallback(() => {
    const SpeechRecognition = getSpeechRecognition();
    if (
      !SpeechRecognition ||
      stateRef.current.isBotTyping ||
      stateRef.current.interviewEnded
    )
      return;
    if (recognitionRef.current) return;

    if (ttsSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;

    const resetListening = () => {
      recognitionRef.current = null;
      setIsListening(false);
      setInterimTranscript("");
    };

    const scheduleAutoSend = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (!stateRef.current.liveCallMode || stateRef.current.roomTab === "code")
        return;
      silenceTimerRef.current = setTimeout(() => {
        const text = stateRef.current.answer.trim();
        if (
          text &&
          text.split(/\s+/).length >= 2 &&
          !stateRef.current.isBotTyping &&
          !stateRef.current.interviewEnded
        ) {
          stopVoiceInput();
          handleSendRef.current?.({ skip: false });
        }
      }, 2200);
    };

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) finalChunk += `${piece} `;
        else interimChunk += piece;
      }

      setInterimTranscript(interimChunk.trim());

      if (finalChunk.trim()) {
        setAnswer((prev) => {
          const updated = prev
            ? `${prev.trim()} ${finalChunk.trim()}`
            : finalChunk.trim();
          stateRef.current.answer = updated;
          return updated;
        });
        scheduleAutoSend();
      } else if (interimChunk.trim() && silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };

    recognition.onerror = resetListening;
    recognition.onend = resetListening;

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      resetListening();
    }
  }, [ttsSupported, stopVoiceInput, stateRef, handleSendRef, setAnswer]);

  const speakQuestion = useCallback(
    (text) => {
      if (!ttsSupported || !text) return;
      if (
        typeof navigator !== "undefined" &&
        navigator.userActivation &&
        !navigator.userActivation.hasBeenActive
      ) {
        return;
      }
      stopVoiceInput();
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices?.() || [];
      const preferredVoice =
        voices.find(
          (v) =>
            /en/i.test(v.lang) &&
            /(natural|google|samantha|daniel|aria|jenny)/i.test(v.name),
        ) || voices.find((v) => /en/i.test(v.lang));
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 1.02;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        if (
          stateRef.current.liveCallMode &&
          speechSupported &&
          !stateRef.current.isBotTyping &&
          !stateRef.current.interviewEnded
        ) {
          setTimeout(() => startVoiceInput(), 250);
        }
      };
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported, speechSupported, stopVoiceInput, startVoiceInput, stateRef],
  );

  const toggleCamera = async () => {
    if (cameraEnabled) return stopCamera();
    if (!navigator?.mediaDevices?.getUserMedia) {
      return toast.error("Camera preview is not supported in this browser.");
    }
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraEnabled(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 50);
    } catch (err) {
      const msg =
        err.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access in your browser."
          : "Could not access webcam.";
      setCameraError(msg);
      toast.error(msg);
    }
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening) stopVoiceInput();
    else startVoiceInput();
  };

  const toggleAutoSpeak = () => {
    const next = !autoSpeak;
    setAutoSpeak(next);
    if (!next) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  useEffect(() => {
    return () => {
      stopVoiceInput();
      if (ttsSupported) window.speechSynthesis.cancel();
      stopCamera();
    };
  }, [ttsSupported, stopCamera, stopVoiceInput]);

  return {
    videoRef,
    isSpeaking,
    autoSpeak,
    cameraEnabled,
    cameraError,
    isListening,
    interimTranscript,
    stopCamera,
    stopVoiceInput,
    speakQuestion,
    toggleCamera,
    toggleVoiceInput,
    toggleAutoSpeak,
  };
}
