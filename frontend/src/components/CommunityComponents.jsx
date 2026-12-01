import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ChevronUp,
  ChevronDown,
  CheckCircle,
  CheckCircle2,
  Check,
  Code2,
  Share2,
  MessageSquare,
  Bookmark,
  Eye,
  MessageSquarePlus,
  Sparkles,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { DEPARTMENTS, SEMESTERS } from "@/data/academicConstants";
import { SUB_COMMUNITIES } from "@/data/communityData";
import { createQuestion } from "@/lib/communityQueries";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const getDepartmentShort = (dept) => {
  if (!dept) return "Eng";
  if (dept.includes("Cyber Security")) return "CyberSec";
  if (dept.includes("AI & ML") || dept.includes("AIML")) return "AI/ML";
  if (dept.includes("Data Science")) return "DataSci";
  if (dept.includes("Big Data")) return "BigData";
  if (dept.includes("AIDS")) return "AIDS";
  if (dept.includes("Computer Science")) return "CSE";
  if (dept.includes("Electronics & Communication")) return "ECE";
  if (dept.includes("Electrical & Electronics")) return "EEE";
  if (dept.includes("Mechanical")) return "MECH";
  if (dept.includes("Civil")) return "CIVIL";
  return dept.slice(0, 4);
};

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

export const AskQuestionModal = ({
  isOpen,
  onClose,
  onQuestionCreated,
  initialSubCommunity = "r/all",
}) => {
  const { user } = useAuth();
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      try {
        const res = await api.profiles.get(user.id);
        return res.data;
      } catch (error) {
        console.warn("Could not fetch profile:", error.message);
        return null;
      }
    },
    enabled: !!user,
  });

  const [title, setTitle] = useState("");
  const [subCommunity, setSubCommunity] = useState(
    initialSubCommunity || "r/all"
  );
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [semester, setSemester] = useState("3");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [showCodeField, setShowCodeField] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialSubCommunity) {
      setSubCommunity(initialSubCommunity);
    }
  }, [initialSubCommunity]);

  useEffect(() => {
    if (profile?.department) {
      const match = DEPARTMENTS.find(
        (d) =>
          d.toLowerCase() === profile.department?.toLowerCase() ||
          d.toLowerCase().includes(profile.department?.toLowerCase() || "")
      );
      if (match) {
        setDepartment(match);
      }
    }
  }, [profile]);

  const rawAuthorName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split("@")[0] : "student");
  const authorName = (rawAuthorName || "student").trim() || "student";
  const authorYear = profile?.year ? Number(profile.year) : 2;
  const authorDepartment =
    profile?.department || department || DEPARTMENTS[0];
  const deptShort = getDepartmentShort(authorDepartment);
  const authorFlair =
    authorYear >= 3
      ? `${deptShort} • Senior Mentor ⭐`
      : `${deptShort} • Year ${authorYear}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("Please provide a Title and question details");
      return;
    }
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter((t) => t.length > 0);

      const cleanUname =
        authorName.replace(/^u\//, "").trim() || "student";
      const input = {
        title: title.trim(),
        content: content.trim(),
        codeSnippet: codeSnippet.trim() ? codeSnippet.trim() : undefined,
        subCommunity: subCommunity || "r/all",
        department,
        subject:
          subject.trim() ||
          (semester === "none" ? "General Programming" : department),
        semester: semester === "none" ? 0 : Number(semester) || 1,
        tags: tags.length > 0 ? tags : ["general"],
        authorUsername: `u/${cleanUname}`,
        authorDepartment,
        authorYear: Number(authorYear) || 2,
        authorFlair,
        authorId: user?.id,
      };

      const res = await createQuestion(input);
      if (!res.success) {
        toast.error(res.error || "Failed to publish post to database");
        return;
      }

      toast.success(`Post published to ${subCommunity || "r/all"}!`);
      setTitle("");
      setContent("");
      setCodeSnippet("");
      setSubject("");
      setTagsInput("");
      setShowCodeField(false);
      onQuestionCreated();
      onClose();
    } catch (err) {
      console.error("Failed to publish post:", err);
      toast.error(err.message || "Failed to publish post");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="mb-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border bg-primary/10 px-3 py-1 text-xs font-semibold text-primary w-fit mb-1">
            <MessageSquarePlus className="h-3.5 w-3.5" /> Create a Post / Ask a
            Doubt
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold">
            Post to Amrita Sai Student Community
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Share code questions, exam prep doubts, or placement advice with
            fellow students.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
          {!user && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0" />
                <span className="text-xs">
                  Please sign in to publish your post so it stores in the
                  community database.
                </span>
              </div>
              <Link to="/login" onClick={onClose}>
                <Button
                  size="sm"
                  type="button"
                  className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white shrink-0"
                >
                  Sign In
                </Button>
              </Link>
            </div>
          )}

          {/* Title */}
          <div>
            <Label htmlFor="post-title" className="text-xs font-semibold">
              Post Title *
            </Label>
            <Input
              id="post-title"
              placeholder="e.g. How to resolve segmentation fault in binary tree deletion?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="mt-1 text-xs sm:text-sm"
            />
          </div>

          {/* Author Identity Badge */}
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-muted/60 border text-xs">
            <div className="h-6 w-6 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-xs shrink-0">
              {authorName.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="text-muted-foreground">Posting as:</span>
              <span className="font-semibold text-foreground truncate">
                u/{authorName.replace(/^u\//, "")}
              </span>
              <span className="bg-primary/10 text-primary font-medium px-2 py-0.5 rounded-full text-[10px]">
                Year {authorYear}
              </span>
              {authorDepartment && (
                <span className="hidden sm:inline text-muted-foreground text-[11px]">
                  • {authorDepartment}
                </span>
              )}
              <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                Flair: {authorFlair}
              </span>
            </div>
          </div>

          {/* Subcommunity & Department */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">
                Community Channel *
              </Label>
              <Select value={subCommunity} onValueChange={setSubCommunity}>
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Select Channel" />
                </SelectTrigger>
                <SelectContent>
                  {SUB_COMMUNITIES.map((sub) => (
                    <SelectItem
                      key={sub.id}
                      value={sub.id}
                      className="text-xs"
                    >
                      <span className="mr-1.5">{sub.icon}</span> {sub.label} —{" "}
                      {sub.desc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Department *</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Select Department" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept} value={dept} className="text-xs">
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Semester & Subject */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Semester</Label>
              <Select value={semester} onValueChange={setSemester}>
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Semester" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="none"
                    className="text-xs font-semibold text-primary"
                  >
                    None (Coding / Programs / General)
                  </SelectItem>
                  {SEMESTERS.map((sem) => (
                    <SelectItem
                      key={sem}
                      value={String(sem)}
                      className="text-xs"
                    >
                      Semester {sem}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="post-subject" className="text-xs font-semibold">
                Subject / Topic
              </Label>
              <Input
                id="post-subject"
                placeholder={
                  semester === "none"
                    ? "e.g. Python, Java, LeetCode, DSA, React"
                    : "e.g. Data Structures, DBMS, Operating Systems"
                }
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>
          </div>

          {/* Post Content */}
          <div>
            <Label htmlFor="post-content" className="text-xs font-semibold">
              Post Body / Question Details *
            </Label>
            <Textarea
              id="post-content"
              placeholder="Provide background context, equations, steps you took, or what you'd like to understand..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              rows={4}
              className="mt-1 text-xs sm:text-sm"
            />
          </div>

          {/* Code Snippet Attachment */}
          <div>
            {!showCodeField ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCodeField(true)}
                className="text-xs gap-1.5"
              >
                <Code2 className="h-3.5 w-3.5" /> Attach Code / Logs
              </Button>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label
                    htmlFor="post-code"
                    className="text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Code2 className="h-3.5 w-3.5 text-primary" /> Code Snippet
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowCodeField(false);
                      setCodeSnippet("");
                    }}
                    className="h-6 text-[11px] text-muted-foreground"
                  >
                    Remove Code
                  </Button>
                </div>
                <Textarea
                  id="post-code"
                  placeholder="Paste your code or console error log here..."
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  rows={4}
                  className="font-mono text-xs mt-1"
                />
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <Label htmlFor="post-tags" className="text-xs font-semibold">
              Tags (comma separated)
            </Label>
            <Input
              id="post-tags"
              placeholder="e.g. C++, LeetCode, MidExam, Algorithms"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              size="sm"
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              size="sm"
              className="bg-hero-gradient text-white text-xs gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />{" "}
              {isSubmitting ? "Publishing..." : "Publish Post"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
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

  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/community/${question.id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard!");
    }
  };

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
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-2.5 sm:mb-3">
            {question.content}
          </p>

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

          {/* Badges & Tags */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mb-2.5 sm:mb-3">
            <Badge
              variant="outline"
              className="text-[9px] sm:text-[10px] border-primary/20 bg-primary/5 text-primary"
            >
              {question.department}
            </Badge>
            <Badge
              variant="secondary"
              className="text-[9px] sm:text-[10px]"
            >
              {question.semester && question.semester > 0
                ? `Sem ${question.semester} • ${question.subject}`
                : question.subject || "Programming"}
            </Badge>
            {question.tags.map((tag, idx) => (
              <span
                key={idx}
                className="text-[9px] sm:text-[10px] text-muted-foreground bg-secondary/40 px-1.5 py-0.5 rounded"
              >
                #{tag}
              </span>
            ))}
          </div>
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

          <Button
            variant="ghost"
            size="sm"
            onClick={handleShare}
            className="h-7 px-2 text-[11px] sm:text-xs gap-1 hover:bg-muted"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Share</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => toast.success("Post saved to bookmarks!")}
            className="h-7 px-2 text-[11px] sm:text-xs gap-1 hover:bg-muted"
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Save</span>
          </Button>

          <div className="ml-auto text-[10px] sm:text-[11px] text-muted-foreground flex items-center gap-1">
            <Eye className="h-3 w-3" /> {question.views}
          </div>
        </div>
      </div>
    </div>
  );
};
