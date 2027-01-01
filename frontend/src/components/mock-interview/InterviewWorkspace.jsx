import {
  Award,
  Code2,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  SkipForward,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CODE_LANGUAGES } from "@/lib/mockInterviewUtils";

export const InterviewWorkspace = ({
  roomTab,
  setRoomTab,
  codeLanguage,
  setCodeLanguage,
  codeContent,
  setCodeContent,
  chatScrollRef,
  chatMessages,
  expandedFeedback,
  setExpandedFeedback,
  isBotTyping,
  isGeneratingSummary,
  interviewEnded,
  qaHistory,
  onFinishInterview,
  answer,
  setAnswer,
  onSendChatMessage,
  speechSupported,
  isListening,
  onToggleVoiceInput,
  cameraEnabled,
  onToggleCamera,
  ttsSupported,
  autoSpeak,
  onToggleAutoSpeak,
}) => (
  <div className="lg:col-span-7 flex flex-col bg-card min-h-0 lg:overflow-hidden">
    <div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/20">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setRoomTab("transcript")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            roomTab === "transcript"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" /> Live Transcript
        </button>
        <button
          type="button"
          onClick={() => setRoomTab("code")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            roomTab === "code"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" /> Live Code Pad
        </button>
      </div>

      {roomTab === "code" && (
        <select
          value={codeLanguage}
          onChange={(e) => setCodeLanguage(e.target.value)}
          className="rounded-md border bg-background px-2 py-1 text-xs text-foreground"
        >
          {CODE_LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>
      )}
    </div>

    {roomTab === "transcript" ? (
      <div
        ref={chatScrollRef}
        className="flex-1 min-h-0 max-h-[380px] lg:max-h-none overflow-y-auto p-4 space-y-3.5 bg-muted/10"
      >
        {chatMessages.map((msg) => {
          const isBot = msg.role === "interviewer";
          const isFeedbackOpen = Boolean(expandedFeedback[msg.id]);

          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isBot ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[85%] space-y-1.5 ${
                  isBot ? "items-start" : "items-end flex flex-col"
                }`}
              >
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {isBot ? "AI Interviewer" : "You"}
                  </span>
                  {isBot && msg.category && (
                    <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground font-semibold transition-colors text-[10px] px-1.5 py-0">
                      {msg.turnType === "follow_up"
                        ? "Follow-up"
                        : msg.category}
                    </span>
                  )}
                  <span>{msg.timestamp}</span>
                </div>

                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                    isBot
                      ? "bg-card border text-foreground rounded-tl-sm"
                      : msg.skipped
                        ? "bg-muted text-muted-foreground italic rounded-tr-sm"
                        : "bg-primary text-primary-foreground rounded-tr-sm"
                  }`}
                >
                  {msg.content}
                </div>

                {!isBot && msg.evaluation && !msg.skipped && (
                  <div className="space-y-1.5 w-full">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFeedback((prev) => ({
                            ...prev,
                            [msg.id]: !prev[msg.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
                      >
                        Score: {msg.evaluation.score}/10 •{" "}
                        {isFeedbackOpen ? "Hide" : "Coach Tips"}
                      </button>
                    </div>
                    {isFeedbackOpen && (
                      <div className="rounded-lg border bg-card p-2.5 text-[11px] text-muted-foreground space-y-1.5 shadow-sm">
                        <p className="text-foreground">
                          {msg.evaluation.feedback}
                        </p>
                        {msg.evaluation.improvements?.length > 0 && (
                          <p className="text-amber-600 dark:text-amber-400">
                            Improve: {msg.evaluation.improvements.join(" • ")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {isBotTyping && (
          <div className="text-xs text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            Interviewer is thinking...
          </div>
        )}
      </div>
    ) : (
      <div className="flex-1 flex flex-col p-4 gap-3 bg-muted/10">
        <textarea
          value={codeContent}
          onChange={(e) => setCodeContent(e.target.value)}
          rows={14}
          spellCheck={false}
          placeholder="// Write your algorithm, SQL query, or system design notes here..."
          className="flex min-h-[80px] w-full rounded-md px-3 py-2 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 flex-1 font-mono text-xs bg-background border border-input text-foreground leading-relaxed resize-none"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            Tip: Explain your time & space complexity in the reply box below,
            then click Submit Code.
          </span>
          <button
            type="button"
            onClick={() =>
              onSendChatMessage({
                skip: false,
                includeCode: true,
              })
            }
            disabled={isBotTyping || isGeneratingSummary || interviewEnded}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-9 px-3 bg-hero-gradient text-white"
          >
            <Code2 className="h-3.5 w-3.5" /> Submit Code & Explain
          </button>
        </div>
      </div>
    )}

    {/* Bottom Composer & Control Dock */}
    <div className="border-t bg-muted/20 p-3 space-y-2.5">
      {interviewEnded ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3">
          <span className="text-xs sm:text-sm text-foreground font-medium">
            Live interview round complete! View your Hiring Rubric & Scorecard.
          </span>
          <button
            type="button"
            onClick={() => onFinishInterview(qaHistory)}
            disabled={isGeneratingSummary}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-10 px-4 py-2 bg-hero-gradient text-white shrink-0"
          >
            {isGeneratingSummary ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating...
              </>
            ) : (
              <>
                <Award className="h-3.5 w-3.5" /> View Hiring Scorecard
              </>
            )}
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              id="candidate-answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (answer.trim() && !isBotTyping && !isGeneratingSummary) {
                    onSendChatMessage({ skip: false });
                  }
                }
              }}
              placeholder="Speak with Mic or type your explanation / clarifying question..."
              disabled={isBotTyping || isGeneratingSummary}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs sm:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => onSendChatMessage({ skip: false })}
              disabled={isBotTyping || isGeneratingSummary || !answer.trim()}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-10 py-2 bg-hero-gradient text-white px-4 shrink-0"
            >
              <Send className="h-3.5 w-3.5" /> Send
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {speechSupported && (
                <button
                  type="button"
                  onClick={onToggleVoiceInput}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                    isListening
                      ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" /> Mute Mic
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" /> Speak
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onToggleCamera}
                className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                  cameraEnabled
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                {cameraEnabled ? (
                  <>
                    <VideoOff className="h-3.5 w-3.5" /> Cam Off
                  </>
                ) : (
                  <>
                    <Video className="h-3.5 w-3.5" /> Camera
                  </>
                )}
              </button>

              {ttsSupported && (
                <button
                  type="button"
                  onClick={onToggleAutoSpeak}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                    autoSpeak
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {autoSpeak ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" /> Voice On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" /> Voice Off
                    </>
                  )}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSendChatMessage({ skip: true })}
              disabled={isBotTyping || isGeneratingSummary}
              className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent px-3 h-8 text-muted-foreground hover:text-foreground"
            >
              <SkipForward className="h-3.5 w-3.5" /> Skip Question
            </button>
          </div>
        </>
      )}
    </div>
  </div>
);
