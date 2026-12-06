import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronUp, ChevronDown, CheckCircle, CheckCircle2, Check, Code2, Share2, MessageSquare, Eye } from "lucide-react";
import { toast } from "sonner";

export const AnswerItem = ({
  answer,
  isQuestionAuthor,
  onUpvote,
  onAccept,
}) => {
  const formattedDate = new Date(answer.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 transition-all flex gap-3 ${
        answer.isAccepted
          ? "border-emerald-500/60 bg-emerald-500/[0.03] shadow-xs"
          : "border-border bg-card"
      }`}
    >
      {/* Reddit-style Comment Vote Column */}
      <div className="flex flex-col items-center shrink-0 select-none pt-1">
        <button
          type="button"
          onClick={() => onUpvote(answer.id)}
          className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-orange-500 hover:bg-orange-500/10 transition-colors"
          title="Upvote comment"
          aria-label="Upvote comment"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
        <span className="text-xs font-bold text-foreground my-0.5">
          {answer.upvotes}
        </span>
        <button
          type="button"
          onClick={() => toast.info("Downvoted")}
          className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 transition-colors"
          title="Downvote comment"
          aria-label="Downvote comment"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Comment Body & Header */}
      <div className="flex-1">
        {/* Accepted solution pill */}
        {answer.isAccepted && (
          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle className="h-3.5 w-3.5" /> Accepted Answer
          </div>
        )}

        {/* Comment Author info */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mb-2">
          <Link
            to={`/profile/${answer.authorId}`}
            className="inline-flex items-center gap-1.5 hover:text-primary transition-colors group"
            title="View student profile"
          >
            <div className="h-5 w-5 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-[10px] group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              {(answer.authorUsername || answer.author_username || "Student").replace(/^u\//, "").charAt(0).toUpperCase()}
            </div>
            <span className="font-semibold text-foreground group-hover:underline">
              {answer.authorUsername || answer.author_username || "Student"}
            </span>
          </Link>
          {answer.authorFlair && (
            <Badge
              variant="secondary"
              className="text-[10px] px-1.5 py-0 h-4 bg-muted"
            >
              {answer.authorFlair}
            </Badge>
          )}
          <span>•</span>
          <span>{formattedDate}</span>
        </div>

        {/* Comment Text */}
        <div className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-line mb-3">
          {answer.content}
        </div>

        {/* Code Snippet if present */}
        {answer.codeSnippet && (
          <div className="mb-3 rounded-lg bg-muted/80 text-foreground p-3.5 font-mono text-xs overflow-x-auto border border-border">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5 border-b border-border pb-1">
              <span className="flex items-center gap-1">
                <Code2 className="h-3 w-3 text-primary" /> Solution Code
              </span>
            </div>
            <pre className="overflow-x-auto leading-normal">
              {answer.codeSnippet}
            </pre>
          </div>
        )}

        {/* Comment Actions */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1 border-t">
          {isQuestionAuthor && !answer.isAccepted && onAccept && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onAccept(answer.id)}
              className="h-7 px-2 text-xs text-emerald-600 hover:bg-emerald-500/10 gap-1 font-medium"
            >
              <Check className="h-3.5 w-3.5" /> Mark as Accepted
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              toast.success("Link copied!");
            }}
            className="h-7 px-2 text-xs gap-1 hover:bg-muted"
          >
            <Share2 className="h-3 w-3" /> Share
          </Button>
        </div>
      </div>
    </div>
  );
};

export const QuestionCard = ({ question, onVote }) => {
  const navigate = useNavigate();
  const netScore = (question.upvotes || 0) - (question.downvotes || 0);
  const formattedTime = new Date(question.createdAt).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
    }
  );

  return (
    <div
      onClick={() => navigate(`/community/${question.id}`)}
      className="group rounded-xl border bg-card hover:border-primary/50 transition-all duration-200 overflow-hidden shadow-xs flex cursor-pointer"
    >
      {/* Reddit-style Left Vote Bar */}
      <div className="w-10 sm:w-12 bg-muted/30 p-1.5 sm:p-2 flex flex-col items-center justify-start border-r shrink-0 select-none">
        <button
          type="button"
          onClick={(e) => onVote && onVote(question.id, 1, e)}
          className={`h-7 w-7 rounded-md flex items-center justify-center transition-colors ${
            question.userVote === 1
              ? "text-orange-500 bg-orange-500/10"
              : "text-muted-foreground hover:text-orange-500 hover:bg-orange-500/10"
          }`}
          title="Upvote"
          aria-label="Upvote post"
        >
          <ChevronUp className="h-5 w-5" />
        </button>

        <span
          className={`text-xs font-bold my-1 ${
            question.userVote === 1
              ? "text-orange-500"
              : question.userVote === -1
              ? "text-blue-500"
              : "text-foreground"
          }`}
        >
          {netScore}
        </span>

        <button
          type="button"
          onClick={(e) => onVote && onVote(question.id, -1, e)}
          className={`h-7 w-7 rounded-md flex items-center justify-center transition-colors ${
            question.userVote === -1
              ? "text-blue-500 bg-blue-500/10"
              : "text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10"
          }`}
          title="Downvote"
          aria-label="Downvote post"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* Main Post Content */}
      <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between min-w-0">
        <div>
          {/* Post Header */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-muted-foreground mb-1.5 sm:mb-2">
            <span className="font-bold text-foreground hover:text-primary transition-colors">
              {question.subCommunity || "r/all"}
            </span>
            <span>•</span>
            <span className="hidden xs:inline">Posted by</span>
            <Link
              to={`/profile/${question.authorId}`}
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-foreground hover:text-primary hover:underline transition-colors"
              title="View student profile"
            >
              {question.authorUsername}
            </Link>
            {question.authorFlair && (
              <Badge
                variant="secondary"
                className="text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0 h-4 bg-muted"
              >
                {question.authorFlair}
              </Badge>
            )}
            <span>•</span>
            <span>{formattedTime}</span>

            {question.isResolved && (
              <Badge className="ml-auto bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[9px] sm:text-[10px] flex items-center gap-1 h-4 sm:h-5">
                <CheckCircle2 className="h-3 w-3" /> Solved
              </Badge>
            )}
          </div>

          {/* Title */}
          <h3 className="font-display text-sm sm:text-base md:text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-snug mb-1.5 sm:mb-2">
            {question.title}
          </h3>

          {/* Body preview */}
          {question.content && question.content.trim() !== question.title?.trim() && (
            <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-2.5 sm:mb-3">
              {question.content}
            </p>
          )}

          {/* Code block snippet preview */}
          {question.codeSnippet && (
            <div className="mb-2.5 sm:mb-3 rounded-md bg-muted/80 text-foreground p-2 sm:p-2.5 font-mono text-[10px] sm:text-[11px] overflow-hidden border border-border max-h-16 sm:max-h-20 relative">
              <div className="absolute right-2 top-1 text-[9px] text-muted-foreground flex items-center gap-1">
                <Code2 className="h-3 w-3 text-primary" /> code
              </div>
              <pre className="overflow-hidden truncate">
                {question.codeSnippet}
              </pre>
            </div>
          )}
        </div>

        {/* Reddit-style Action Bar */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1 sm:gap-2 pt-2 border-t text-[11px] sm:text-xs text-muted-foreground"
        >
          <Link to={`/community/${question.id}`}>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] sm:text-xs gap-1 hover:bg-muted font-medium"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{question.answers.length} Comments</span>
            </Button>
          </Link>

          <div className="ml-auto text-[10px] sm:text-[11px] text-muted-foreground flex items-center gap-1">
            <Eye className="h-3 w-3" /> {question.views}
          </div>
        </div>
      </div>
    </div>
  );
};
