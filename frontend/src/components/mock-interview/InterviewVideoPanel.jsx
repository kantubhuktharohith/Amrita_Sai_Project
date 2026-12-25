import { Bot, Mic, MicOff, User, Volume2 } from "lucide-react";

export const InterviewVideoPanel = ({
  ttsSupported,
  latestBotMsg,
  onSpeakQuestion,
  isSpeaking,
  isBotTyping,
  isLatestHintOpen,
  cameraEnabled,
  videoRef,
  isListening,
  candidateName,
  interimTranscript,
  answer,
  cameraError,
}) => (
  <div className="lg:col-span-5 min-h-0 border-b lg:border-b-0 lg:border-r p-3.5 flex flex-col gap-3 bg-muted/15">
    {/* AI Interviewer Tile */}
    <div className="relative flex-1 min-h-[180px] rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col items-center justify-center p-4">
      <div className="absolute top-3 right-3 flex items-center gap-1">
        {ttsSupported && latestBotMsg && (
          <button
            type="button"
            onClick={() => onSpeakQuestion(latestBotMsg.content)}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-6 px-2 text-[10px]"
            title="Replay interviewer voice"
          >
            <Volume2 className="h-3 w-3" /> Speak
          </button>
        )}
      </div>

      {/* Animated Interviewer Avatar */}
      <div className="relative flex items-center justify-center my-4">
        {(isSpeaking || isBotTyping) && (
          <>
            <span className="absolute h-24 w-24 rounded-full bg-primary/20 animate-ping" />
            <span className="absolute h-20 w-20 rounded-full border-2 border-primary/50 animate-pulse" />
          </>
        )}
        <div className="relative h-16 w-16 rounded-full bg-hero-gradient p-[2px] shadow-md">
          <div className="h-full w-full rounded-full bg-card flex items-center justify-center">
            <Bot className="h-7 w-7 text-primary" />
          </div>
        </div>
      </div>

      <div className="text-[11px] font-medium text-muted-foreground mb-2">
        {isBotTyping
          ? "Interviewer is reviewing your response..."
          : isSpeaking
            ? "Speaking..."
            : "Listening to you"}
      </div>

      {isLatestHintOpen && latestBotMsg?.hint && (
        <div className="w-full mt-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
          <strong>Hint:</strong> {latestBotMsg.hint}
        </div>
      )}
    </div>

    {/* Candidate Self-View Tile */}
    <div className="relative h-40 shrink-0 rounded-xl border bg-card overflow-hidden flex items-center justify-center">
      {cameraEnabled ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full object-cover -scale-x-100"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <div className="h-12 w-12 rounded-full bg-muted border flex items-center justify-center">
            <User className="h-6 w-6 text-foreground" />
          </div>
          <span className="text-[11px]">
            Camera is off (click Camera below to enable)
          </span>
        </div>
      )}
      <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-md bg-card/90 backdrop-blur-sm px-2 py-0.5 text-[11px] text-foreground border shadow-sm">
        {isListening ? (
          <Mic className="h-3 w-3 text-emerald-500 animate-pulse" />
        ) : (
          <MicOff className="h-3 w-3 text-muted-foreground" />
        )}
        <span className="font-medium">{candidateName || "You"}</span>
      </div>
      {isListening && (interimTranscript || answer.trim()) && (
        <div className="absolute bottom-9 left-2.5 right-2.5 rounded-lg bg-black/75 backdrop-blur-sm px-2.5 py-1.5 text-[11px] text-white line-clamp-2">
          {interimTranscript || answer.trim()}
        </div>
      )}
    </div>
    {cameraError && <p className="text-[11px] text-destructive">{cameraError}</p>}
  </div>
);
