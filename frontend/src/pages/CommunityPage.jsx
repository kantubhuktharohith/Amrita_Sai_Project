import React, { useState, useMemo, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  getCommunityQuestions,
  fetchCommunityQuestions,
  voteOnQuestion,
  createQuestion,
} from "@/lib/communityQueries";
import { QuestionCard } from "@/components/CommunityComponents";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import {
  Search,
  Send,
  Sparkles,
  HelpCircle,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence } from "framer-motion";

const CommunityPage = () => {
  const { user } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortTab, setSortTab] = useState("hot");
  const [messageInput, setMessageInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messageInputRef = useRef(null);

  const loadQuestions = async () => {
    // 1. Instant local render
    const local = getCommunityQuestions();
    if (local.length > 0) {
      setQuestions(local);
    }
    // 2. Fetch fresh from Supabase cloud database
    const remote = await fetchCommunityQuestions();
    setQuestions(remote);
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const handleVote = (id, dir, e) => {
    e.preventDefault();
    e.stopPropagation();
    voteOnQuestion(id, dir);
    loadQuestions();
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const trimmed = messageInput.trim();
    if (!trimmed || isSending) return;
    if (!user) {
      toast.error("Please sign in to share a message");
      return;
    }

    setIsSending(true);
    try {
      const title = trimmed.split("\n")[0].slice(0, 100);
      const res = await createQuestion({
        title,
        content: trimmed,
        subCommunity: "r/all",
        tags: ["general"],
      });

      if (!res.success) {
        toast.error(res.error || "Failed to share message");
        return;
      }

      setMessageInput("");
      toast.success("Message shared!");
      await loadQuestions();
    } catch (err) {
      toast.error(err.message || "Failed to share message");
    } finally {
      setIsSending(false);
    }
  };

  // Filter & Sort
  const filteredQuestions = useMemo(() => {
    const qTerm = (searchQuery || "").toLowerCase();
    return questions
      .filter((q) => {
        if (!q) return false;
        // Search query
        const titleMatch = (q.title || "").toLowerCase().includes(qTerm);
        const contentMatch = (q.content || "").toLowerCase().includes(qTerm);
        const subjectMatch = (q.subject || "").toLowerCase().includes(qTerm);
        const deptMatch = (q.department || "").toLowerCase().includes(qTerm);
        const tagsMatch =
          Array.isArray(q.tags) &&
          q.tags.some((t) => (t || "").toLowerCase().includes(qTerm));
        const matchesSearch =
          !qTerm ||
          titleMatch ||
          contentMatch ||
          subjectMatch ||
          deptMatch ||
          tagsMatch;

        // Unanswered filter
        let matchesUnanswered = true;
        if (sortTab === "unanswered") {
          matchesUnanswered = (q.answers || []).length === 0;
        }

        return matchesSearch && matchesUnanswered;
      })
      .sort((a, b) => {
        const aUp = a.upvotes || 0;
        const aDown = a.downvotes || 0;
        const bUp = b.upvotes || 0;
        const bDown = b.downvotes || 0;
        const aAns = (a.answers || []).length;
        const bAns = (b.answers || []).length;

        if (sortTab === "top") {
          return bUp - bDown - (aUp - aDown);
        }
        if (sortTab === "new") {
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
        }
        // Hot sort: score + answer activity
        const aScore = aUp - aDown + aAns * 3;
        const bScore = bUp - bDown + bAns * 3;
        return bScore - aScore;
      });
  }, [questions, searchQuery, sortTab]);

  return (
    <div className="min-h-screen bg-muted/20 pb-28 sm:pb-16 overflow-x-hidden">
      {/* ================= COMMUNITY HEADING ================= */}
      <div className="border-b bg-card/70 backdrop-blur-xs">
        <div className="container px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Student Community
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Feed + Sidebar Layout */}
      <div className="container px-3 sm:px-6 mt-4 sm:mt-6">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main 2-Column Feed */}
          <div className="lg:col-span-2 space-y-3.5 sm:space-y-4">
            {/* Message Share Composer */}
            <form
              onSubmit={handleSendMessage}
              className="rounded-xl border bg-card p-3 sm:p-4 shadow-xs space-y-2.5"
            >
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-xs sm:text-sm shrink-0 mt-0.5">
                  {user?.email ? user.email.charAt(0).toUpperCase() : "U"}
                </div>
                <Textarea
                  ref={messageInputRef}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder={
                    user
                      ? "Share a message, doubt, or update with the community... (Enter to send)"
                      : "Sign in to share a message with the community..."
                  }
                  rows={2}
                  disabled={isSending}
                  className="flex-1 min-h-[44px] max-h-36 resize-none bg-muted/40 border rounded-lg px-3 py-2 text-xs sm:text-sm"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSending || !messageInput.trim()}
                  className="bg-hero-gradient text-white h-9 px-3 sm:px-4 text-xs gap-1.5 shrink-0 self-end"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {isSending ? "Sending..." : "Send"}
                  </span>
                </Button>
              </div>
              {!user && (
                <div className="flex items-center justify-between text-[11px] text-muted-foreground pl-11">
                  <span>Sign in to post messages to the community.</span>
                  <Link
                    to="/login"
                    className="text-primary font-medium hover:underline"
                  >
                    Sign In
                  </Link>
                </div>
              )}
            </form>

            {/* Sorting & Search Control Bar */}
            <div className="rounded-xl border bg-card p-2.5 sm:p-3 shadow-xs space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
              {/* Sort Buttons */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1">
                <Button
                  size="sm"
                  variant={sortTab === "new" ? "secondary" : "ghost"}
                  onClick={() => setSortTab("new")}
                  className={`h-8 text-xs gap-1.5 rounded-lg shrink-0 px-2.5 ${
                    sortTab === "new"
                      ? "font-semibold text-primary bg-primary/10"
                      : "text-muted-foreground"
                  }`}
                >
                  New
                </Button>
                <Button
                  size="sm"
                  variant={sortTab === "top" ? "secondary" : "ghost"}
                  onClick={() => setSortTab("top")}
                  className={`h-8 text-xs gap-1.5 rounded-lg shrink-0 px-2.5 ${
                    sortTab === "top"
                      ? "font-semibold text-primary bg-primary/10"
                      : "text-muted-foreground"
                  }`}
                >
                  Top
                </Button>
                <Button
                  size="sm"
                  variant={sortTab === "unanswered" ? "secondary" : "ghost"}
                  onClick={() => setSortTab("unanswered")}
                  className={`h-8 text-xs gap-1.5 rounded-lg shrink-0 px-2.5 ${
                    sortTab === "unanswered"
                      ? "font-semibold text-emerald-500 bg-emerald-500/10"
                      : "text-muted-foreground"
                  }`}
                >
                  Unanswered
                </Button>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search doubts, subjects, tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs rounded-lg"
                />
              </div>
            </div>

            {/* Posts Feed */}
            {filteredQuestions.length > 0 ? (
              <div className="space-y-3">
                <AnimatePresence>
                  {filteredQuestions.map((question) => (
                    <QuestionCard
                      key={question.id}
                      question={question}
                      onVote={handleVote}
                    />
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="rounded-xl border bg-card p-12 text-center shadow-xs">
                <HelpCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-60" />
                <h3 className="font-semibold text-base mb-1">No discussions found</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                  {searchQuery
                    ? `No questions matching "${searchQuery}". Try different keywords or ask a new question.`
                    : "Be the first student to ask a doubt or start a discussion in the community!"}
                </p>
                <Button
                  onClick={() => messageInputRef.current?.focus()}
                  className="bg-hero-gradient text-white text-xs gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" /> Share First Message
                </Button>
              </div>
            )}
          </div>

          {/* Community Info Sidebar (Desktop) */}
          <div className="hidden lg:block space-y-4">
            {/* About Community Card */}
            <div className="rounded-xl border bg-card p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-foreground">About Community</h3>
                  <p className="text-[11px] text-muted-foreground">Amrita Sai Study Hub</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Welcome to our student-driven forum. Discuss lecture topics, solve past question papers, get coding help, and prepare for semester exams together.
              </p>
              <div className="pt-2 border-t text-xs text-muted-foreground flex items-center justify-between">
                <span>Total Discussions</span>
                <span className="font-bold text-foreground">{questions.length}</span>
              </div>
            </div>

            {/* Community Guidelines */}
            <div className="rounded-xl border bg-card p-5 shadow-xs space-y-3">
              <h3 className="font-semibold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" /> Community Guidelines
              </h3>
              <ul className="text-xs text-muted-foreground space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Search before asking to see if your doubt has already been answered.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Be respectful and provide helpful explanations to peers.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Include department, subject, and code snippets when applicable.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Upvote helpful answers to recognize valuable contributions.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunityPage;
