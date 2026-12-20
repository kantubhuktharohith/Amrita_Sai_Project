import React, { useState, useEffect } from "react";
import { Zap ,ChevronRight ,ChevronLeft ,ExternalLink ,Bookmark ,Share2 ,Flame ,Clock ,Heart ,Sparkles ,Lightbulb ,CheckCircle2 ,HelpCircle ,User ,Newspaper } from "lucide-react";
import { toast } from "sonner";
import { toggleBookmarkNews, toggleLikeNews } from "@/data/techNewsData";

const CATEGORY_STYLES = {
  ai: {
    label: "AI & GenAI",
    bg: "bg-purple-500/15",
    text: "text-purple-600 dark:text-purple-300",
    border: "border-purple-500/30",
  },
  software: {
    label: "Software & Web",
    bg: "bg-blue-500/15",
    text: "text-blue-600 dark:text-blue-300",
    border: "border-blue-500/30",
  },
  cyber: {
    label: "Cyber Security",
    bg: "bg-red-500/15",
    text: "text-red-600 dark:text-red-300",
    border: "border-red-500/30",
  },
  hardware: {
    label: "Chips & VLSI",
    bg: "bg-amber-500/15",
    text: "text-amber-600 dark:text-amber-300",
    border: "border-amber-500/30",
  },
  placements: {
    label: "Hiring & Careers",
    bg: "bg-emerald-500/15",
    text: "text-emerald-600 dark:text-emerald-300",
    border: "border-emerald-500/30",
  },
  cloud: {
    label: "Cloud & DevOps",
    bg: "bg-cyan-500/15",
    text: "text-cyan-600 dark:text-cyan-300",
    border: "border-cyan-500/30",
  },
};

export const BreakingNewsTicker = ({ news, onSelectNews }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const breakingItems = news.slice(0, 8);

  useEffect(() => {
    if (breakingItems.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % breakingItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [breakingItems.length, isPaused]);

  if (breakingItems.length === 0) return null;
  const currentItem = breakingItems[currentIndex] || breakingItems[0];

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) =>
      prev === 0 ? breakingItems.length - 1 : prev - 1
    );
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % breakingItems.length);
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative mb-6 overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 via-background to-primary/5 p-2 sm:p-2.5 shadow-sm transition-all hover:border-primary/50"
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left Live Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
          </span>
          <span className="flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs">
            <Zap className="h-3 w-3 fill-current" />
            Breaking
          </span>
        </div>

        {/* Center Rotating Headline */}
        <div
          onClick={() => onSelectNews(currentItem)}
          className="min-w-0 flex-1 cursor-pointer transition-opacity duration-300"
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="font-semibold text-foreground hover:text-primary transition-colors truncate">
              {currentItem.title}
            </span>
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5 text-[10px] text-muted-foreground shrink-0">
              {currentItem.source} • {currentItem.publishedAt}
            </span>
            <ExternalLink className="h-3 w-3 text-muted-foreground opacity-50 shrink-0 hidden sm:inline-block" />
          </div>
        </div>

        {/* Right Navigation Controls */}
        <div className="flex items-center gap-1 shrink-0 text-muted-foreground">
          <span className="text-[10px] font-mono mr-1 hidden sm:inline-block">
            {currentIndex + 1}/{breakingItems.length}
          </span>
          <button
            type="button"
            onClick={handlePrev}
            className="h-6 w-6 rounded-md hover:bg-muted flex items-center justify-center transition-colors"
            title="Previous story"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="h-6 w-6 rounded-md hover:bg-muted flex items-center justify-center transition-colors"
            title="Next story"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const TechNewsCard = ({
  news,
  isBookmarked: initialBookmarked,
  onBookmarkToggle,
  isLiked: initialLiked = false,
  onLikeToggle,
  onSelect,
}) => {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [liked, setLiked] = useState(initialLiked);
  const [likesCount, setLikesCount] = useState(news.likesCount || 100);
  const [imgError, setImgError] = useState(false);

  const catStyle = CATEGORY_STYLES[news.category] || CATEGORY_STYLES.software;

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(news);
    }
  };

  const handleBookmark = (e) => {
    e.stopPropagation();
    const newState = toggleBookmarkNews(news.id);
    setBookmarked(newState);
    if (onBookmarkToggle) {
      onBookmarkToggle(news.id, newState);
    }
    toast.success(
      newState ? "Saved to Reading List!" : "Removed from Saved"
    );
  };

  const handleLike = (e) => {
    e.stopPropagation();
    const newState = toggleLikeNews(news.id);
    setLiked(newState);
    setLikesCount((prev) => (newState ? prev + 1 : Math.max(0, prev - 1)));
    if (onLikeToggle) {
      onLikeToggle(news.id, newState);
    }
    toast.success(newState ? "Liked article!" : "Unliked article");
  };

  const handleShare = async (e) => {
    e.stopPropagation();
    const shareData = {
      title: news.title,
      text: `${news.title} - Read full story on Amrita Sai Study Hub`,
      url: news.url,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success("Article shared successfully!");
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(`${news.title}\n${news.url}`);
      toast.success("News link copied to clipboard!");
    }
  };

  return (
    <article
      onClick={handleCardClick}
      className="group relative rounded-2xl border bg-card p-0 transition-all duration-300 hover:border-primary/60 hover:shadow-xl hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between overflow-hidden"
    >
      <div>
        {/* Full-Bleed Visual Topic Image */}
        {news.imageUrl && !imgError ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
            <img
              src={news.imageUrl}
              alt={news.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
              onError={() => setImgError(true)}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            {/* Badges on Top */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap z-10">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] sm:text-xs font-semibold backdrop-blur-md bg-card/90 shadow-sm ${catStyle.text} ${catStyle.border}`}
              >
                {catStyle.label}
              </span>

              {news.isHot && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 text-white px-2 py-0.5 text-[10px] font-bold shadow-sm">
                  <Flame className="h-2.5 w-2.5 fill-current" /> Trending
                </span>
              )}
            </div>

            {/* Bottom Info on Image */}
            <div className="absolute bottom-2 right-2.5 flex items-center gap-1 rounded-md bg-black/75 backdrop-blur px-2 py-0.5 text-[10px] text-white/90">
              <Clock className="h-3 w-3" /> {news.readTime}
            </div>
          </div>
        ) : (
          <div className="h-24 bg-gradient-to-r from-primary/10 via-secondary/15 to-primary/10 p-3 flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
            >
              {catStyle.label}
            </span>
            <span className="text-xs text-muted-foreground">
              {news.readTime}
            </span>
          </div>
        )}

        {/* Card Content Area */}
        <div className="p-3.5 sm:p-4 pb-2">
          {/* Headline */}
          <h3 className="font-display font-semibold text-sm sm:text-base leading-snug text-foreground group-hover:text-primary transition-colors mb-1.5 line-clamp-2">
            {news.title}
          </h3>

          {/* Short Excerpt */}
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-2.5">
            {news.summary}
          </p>

          {/* Student Career Highlight Callout Banner */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-2 sm:p-2.5 text-[11px] flex items-start gap-2 mb-1">
            <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-semibold text-primary">Student Impact: </span>
              <span className="text-muted-foreground line-clamp-1">
                {news.studentTakeaway}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Publisher Row & Action Icons */}
      <div className="px-3.5 sm:px-4 py-2.5 border-t flex items-center justify-between gap-2 mt-1 bg-card/60">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-[9px] shrink-0 shadow-xs ${
              news.sourceBadgeBg || "bg-primary"
            } ${news.sourceBadgeColor || "text-primary-foreground"}`}
          >
            {news.sourceBadgeText || news.source.slice(0, 2).toUpperCase()}
          </div>

          <div className="flex items-center gap-1 text-[11px] sm:text-xs text-muted-foreground truncate">
            <span className="font-medium text-foreground truncate max-w-[110px] sm:max-w-[160px]">
              {news.source}
            </span>
            <span>•</span>
            <span className="shrink-0">{news.publishedAt}</span>
          </div>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={handleLike}
            className={`h-7 px-1.5 rounded-full flex items-center gap-1 text-xs transition-colors hover:bg-muted ${
              liked
                ? "text-red-500 font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
            title="Like story"
          >
            <Heart className={`h-4 w-4 ${liked ? "fill-red-500" : ""}`} />
            <span className="text-[10px] hidden sm:inline">{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Share story"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            className={`h-7 w-7 rounded-full flex items-center justify-center transition-colors hover:bg-muted ${
              bookmarked
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
            title="Save to Reading List"
          >
            <Bookmark
              className={`h-4 w-4 ${bookmarked ? "fill-primary" : ""}`}
            />
          </button>
        </div>
      </div>
    </article>
  );
};

export const TechNewsDetailModal = ({
  news,
  isOpen,
  onClose,
  isBookmarked,
  onBookmarkToggle,
  isLiked,
  onLikeToggle,
}) => {
  const [imgError, setImgError] = useState(false);

  if (!news) return null;

  const catStyle = CATEGORY_STYLES[news.category] || CATEGORY_STYLES.software;

  const handleShare = async () => {
    const shareData = {
      title: news.title,
      text: `${news.title} - Full coverage on Amrita Sai Study Hub`,
      url: news.url,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success("Article shared successfully!");
        return;
      } catch {
        // Fallback to copy
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(
        `${news.title}\n\nRead more at: ${news.url}`
      );
      toast.success("News link copied to clipboard!");
    }
  };

  const handleLike = () => {
    onLikeToggle(news.id);
    toast.success(isLiked ? "Removed like" : "Liked article!");
  };

  const handleBookmark = () => {
    onBookmarkToggle(news.id);
    toast.success(
      isBookmarked ? "Removed from reading list" : "Saved to Reading List!"
    );
  };

  const currentLikes = (news.likesCount || 0) + (isLiked ? 1 : 0);

  const normalizedSummary = (news.summary || "").trim();
  const seenParagraphs = new Set(normalizedSummary ? [normalizedSummary] : []);
  const fullContentParagraphs = Array.isArray(news.fullContent)
    ? news.fullContent.filter((paragraph) => {
        const normalized =
          typeof paragraph === "string" ? paragraph.trim() : "";
        if (!normalized || seenParagraphs.has(normalized)) return false;
        seenParagraphs.add(normalized);
        return true;
      })
    : [];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur p-4"
          onClick={onClose}
        >
          <div
            className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto p-0 rounded-2xl border bg-card text-foreground shadow-2xl focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sr-only">
              <h2>{news.title}</h2>
            </div>

        {/* Top Hero Image Header */}
        <div className="relative w-full aspect-[16/9] max-h-72 sm:max-h-84 overflow-hidden bg-muted">
          {!imgError ? (
            <img
              src={news.imageUrl}
              alt={news.title}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 via-background to-secondary/30">
              <Newspaper className="h-10 w-10 text-primary/60" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />

          {/* Floating Badges */}
          <div className="absolute top-3 left-3 flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-md bg-card/90 shadow-sm ${catStyle.text} ${catStyle.border}`}
            >
              {catStyle.label}
            </span>

            {news.isHot && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 text-white px-2.5 py-1 text-xs font-bold shadow-sm">
                <Flame className="h-3 w-3 fill-current" /> Trending Worldwide
              </span>
            )}
          </div>

          {/* Time & Read Time on Hero */}
          <div className="absolute bottom-3 left-3 sm:left-4 flex items-center gap-2 text-white/90 text-xs backdrop-blur bg-black/60 px-3 py-1 rounded-full">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-primary" /> {news.readTime}
            </span>
            <span>•</span>
            <span>Published {news.publishedAt}</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5">
          {/* Publisher Identity Row */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-sm ${
                  news.sourceBadgeBg || "bg-primary"
                } ${news.sourceBadgeColor || "text-primary-foreground"}`}
              >
                {news.sourceBadgeText || news.source.slice(0, 2).toUpperCase()}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-sm text-foreground truncate">
                    {news.source}
                  </p>
                  <span className="inline-flex items-center text-[10px] bg-primary/10 text-primary font-semibold px-1.5 py-0.2 rounded-sm shrink-0">
                    Verified Source
                  </span>
                </div>
                {news.author && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                    <User className="h-3 w-3" /> By {news.author}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleLike}
                className={`inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 px-2.5 text-xs gap-1.5 ${
                  isLiked
                    ? "bg-red-500 hover:bg-red-600 text-white border-transparent"
                    : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                }`}
                title="Like article"
              >
                <Heart
                  className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`}
                />
                <span>{currentLikes}</span>
              </button>

              <button
                type="button"
                onClick={handleBookmark}
                className={`inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 px-2.5 text-xs gap-1.5 ${
                  isBookmarked
                    ? "bg-secondary text-secondary-foreground hover:bg-secondary/80 text-primary font-semibold"
                    : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                }`}
                title="Save article"
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${
                    isBookmarked ? "fill-primary" : ""
                  }`}
                />
                <span className="hidden sm:inline">
                  {isBookmarked ? "Saved" : "Save"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-2.5 text-xs gap-1.5"
                title="Share article"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Share</span>
              </button>
            </div>
          </div>

          {/* Full Headline */}
          <h2 className="font-display font-semibold text-lg sm:text-2xl leading-tight text-foreground">
            {news.title}
          </h2>

          {/* Executive Summary Card */}
          {normalizedSummary && (
            <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5 sm:p-4 text-xs sm:text-sm text-foreground/90 leading-relaxed">
              <span className="font-bold text-primary mr-1.5">Overview:</span>
              {normalizedSummary}
            </div>
          )}

          {/* Full Multi-Paragraph Information */}
          {fullContentParagraphs.length > 0 && (
            <div className="space-y-3.5 text-sm sm:text-base leading-relaxed text-foreground/85">
              <h3 className="font-display font-semibold text-base sm:text-lg text-foreground flex items-center gap-2 pt-2 border-t">
                <Sparkles className="h-4 w-4 text-primary" /> Full Story &
                Industry Analysis
              </h3>

              {fullContentParagraphs.map((paragraph, index) => (
                <p
                  key={`${index}-${paragraph.slice(0, 24)}`}
                  className="text-xs sm:text-sm text-muted-foreground leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          )}

          {/* Key Bullet Highlights */}
          {news.keyPoints && news.keyPoints.length > 0 && (
            <div className="rounded-xl border bg-card p-4 space-y-2.5">
              <h4 className="font-display font-semibold text-xs sm:text-sm text-foreground flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Key
                Takeaways
              </h4>
              <ul className="space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                {news.keyPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span className="text-primary font-bold mt-0.5">•</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Student Career & Placement Box */}
          <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 sm:p-5 space-y-3">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
                <Lightbulb className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs font-bold text-primary uppercase tracking-wider">
                  Amrita Sai Student Career Takeaway
                </p>
                <p className="text-xs sm:text-sm text-foreground/90 mt-1 leading-relaxed">
                  {news.studentTakeaway}
                </p>
              </div>
            </div>

            {/* Campus Placement Interview Q&A */}
            {news.interviewQuestion && (
              <div className="mt-3 rounded-xl border border-primary/20 bg-card p-3 sm:p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <HelpCircle className="h-3.5 w-3.5 text-primary" />
                  <span>Placement Interview Question:</span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-foreground/95 italic bg-muted/40 p-2.5 rounded-lg border-l-4 border-primary">
                  "{news.interviewQuestion.question}"
                </p>
                <div className="text-xs sm:text-sm text-muted-foreground pt-1">
                  <strong className="text-foreground font-semibold">
                    How to answer:{" "}
                  </strong>
                  {news.interviewQuestion.answer}
                </div>
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="flex items-center gap-1.5 flex-wrap pt-2">
            <span className="text-xs text-muted-foreground font-medium mr-1">
              Tags:
            </span>
            {news.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors border-transparent bg-secondary text-secondary-foreground text-[11px] font-normal"
              >
                #{tag}
              </span>
            ))}
          </div>

          {/* Bottom Footer Actions */}
          <div className="pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground order-2 sm:order-1 text-center sm:text-left">
              Original publication:{" "}
              <strong className="text-foreground">{news.source}</strong>
            </p>

            <div className="flex items-center gap-2 w-full sm:w-auto order-1 sm:order-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 flex-1 sm:flex-none text-xs"
              >
                Close
              </button>

              <a
                href={news.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-none inline-flex items-center justify-center whitespace-nowrap rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 px-3 w-full gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                <span>Visit Official Source</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
          </div>
        </div>
      )}
    </>
  );
};
