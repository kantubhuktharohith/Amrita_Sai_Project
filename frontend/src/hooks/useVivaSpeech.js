import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

function pickPreferredVoice() {
  const voices = window.speechSynthesis.getVoices?.() || [];
  return (
    voices.find(
      (v) =>
        /en/i.test(v.lang) &&
        /(natural|google|samantha|daniel|aria|jenny|ravi|heera|neerja)/i.test(
          v.name,
        ),
    ) ||
    voices.find((v) => /en-IN/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}

export function useVivaSpeech(currentQuestion) {
  const ttsSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speakingKey, setSpeakingKey] = useState(null);
  const utteranceRef = useRef(null);
  const speakTimerRef = useRef(null);

  const stopSpeaking = useCallback(() => {
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (ttsSupported) window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setSpeakingKey(null);
  }, [ttsSupported]);

  const speakText = useCallback(
    (text, key) => {
      if (!ttsSupported) {
        toast.error("Text-to-speech is not supported in this browser.");
        return;
      }
      if (
        typeof navigator !== "undefined" &&
        navigator.userActivation &&
        !navigator.userActivation.hasBeenActive
      ) {
        return;
      }
      const clean = String(text || "").trim();
      if (!clean) return;

      stopSpeaking();
      window.speechSynthesis.resume();

      speakTimerRef.current = setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(clean);
        const voice = pickPreferredVoice();
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = "en-US";
        }
        utterance.rate = 0.98;
        utterance.onstart = () => setSpeakingKey(key);
        utterance.onend = () => {
          utteranceRef.current = null;
          setSpeakingKey(null);
        };
        utterance.onerror = () => {
          utteranceRef.current = null;
          setSpeakingKey(null);
        };
        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      }, 80);
    },
    [ttsSupported, stopSpeaking],
  );

  useEffect(() => {
    if (!ttsSupported || !autoSpeak || !currentQuestion?.question) return;
    speakText(currentQuestion.question, `q-${currentQuestion.id}`);
  }, [
    ttsSupported,
    autoSpeak,
    currentQuestion?.id,
    currentQuestion?.question,
    speakText,
  ]);

  useEffect(() => stopSpeaking, [stopSpeaking]);

  return {
    ttsSupported,
    autoSpeak,
    setAutoSpeak,
    speakingKey,
    speakText,
    stopSpeaking,
  };
}
