import { useState, useEffect, useMemo, useCallback } from "react";
import { getBookmarkedNewsIds ,getLikedNewsIds ,fetchRealtimeNewsFeed } from "@/data/techNewsData";
import { TechNewsCard ,TechNewsDetailModal ,BreakingNewsTicker } from "@/components/NewsComponents";
import { Search, Newspaper, X } from "lucide-react";
import { toast } from "sonner";

export const TechNewsPage = () => {
  const [newsList, setNewsList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [likedIds, setLikedIds] = useState([]);
  const [selectedNewsItem, setSelectedNewsItem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Load saved bookmarks and likes
  useEffect(() => {
    setBookmarkedIds(getBookmarkedNewsIds());
    setLikedIds(getLikedNewsIds());
  }, []);

  // Fetch real-time news feed (100% real news from live feeds / API)
  const loadNews = useCallback(async (isManualRefresh = false) => {
    try {
      const res = await fetchRealtimeNewsFeed({
        category: "all",
        refresh: isManualRefresh,
      });
      if (res && Array.isArray(res.items)) {
        setNewsList(res.items);
        if (isManualRefresh) {
          toast.success(
            `Live stream refreshed! ${res.items.length} real stories synchronized.`
          );
        }
      }
    } catch (err) {
      console.warn("Error loading real-time news:", err);
      if (isManualRefresh) {
        toast.error("Could not reach live stream. Showing available stories.");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadNews(false);
  }, [loadNews]);

  // Periodic Auto-Sync every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadNews(false);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadNews]);

  const handleBookmarkToggle = (id, state) => {
    setBookmarkedIds((prev) => {
      const exists = prev.includes(id);
      const shouldAdd = state !== undefined ? state : !exists;
      if (shouldAdd) {
        return exists ? prev : [id, ...prev];
      } else {
        return prev.filter((item) => item !== id);
      }
    });
  };

  const handleLikeToggle = (id, state) => {
    setLikedIds((prev) => {
      const exists = prev.includes(id);
      const shouldAdd = state !== undefined ? state : !exists;
      if (shouldAdd) {
        return exists ? prev : [id, ...prev];
      } else {
        return prev.filter((item) => item !== id);
      }
    });
  };

  // Filter & Search Logic on real news
  const filteredNews = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return newsList.filter((item) => {
      if (showSavedOnly && !bookmarkedIds.includes(item.id)) {
        return false;
      }
      if (!query) return true;
      const titleMatch = item.title?.toLowerCase().includes(query);
      const summaryMatch = item.summary?.toLowerCase().includes(query);
      const takeawayMatch = item.studentTakeaway?.toLowerCase().includes(query);
      const tagsMatch = item.tags?.some((t) => t.toLowerCase().includes(query));
      const sourceMatch = item.source?.toLowerCase().includes(query);
      return (
        titleMatch || summaryMatch || takeawayMatch || tagsMatch || sourceMatch
      );
    });
  }, [newsList, searchQuery, showSavedOnly, bookmarkedIds]);

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl">
        {/* Header with Refresh Control */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 border-b pb-5">
          <div className="mb-3">
            <h1 className="font-display text-3xl font-semibold mb-1">
              CampusOrbit Real-Time News Radar
            </h1>
          </div>
        </div>

        {/* Breaking News Ticker */}
        {newsList.length > 0 && (
          <BreakingNewsTicker
            news={newsList}
            onSelectNews={(item) => setSelectedNewsItem(item)}
          />
        )}

        {/* Search & Saved Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 bg-card border rounded-xl p-3 shadow-2xs">
          {/* Search Input */}
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search live stories, skills, company, or topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pl-9 pr-8 h-9 text-sm bg-background rounded-lg border-muted"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Loading Skeletons */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {["news-sk-1", "news-sk-2", "news-sk-3", "news-sk-4", "news-sk-5", "news-sk-6"].map((sk) => (
              <div
                key={sk}
                className="rounded-2xl border bg-card p-4 flex flex-col gap-3 shadow-xs"
              >
                <div className="animate-pulse rounded-md bg-muted aspect-video w-full rounded-xl" />
                <div className="animate-pulse rounded-md bg-muted h-4 w-3/4 rounded" />
                <div className="animate-pulse rounded-md bg-muted h-4 w-full rounded" />
                <div className="animate-pulse rounded-md bg-muted h-3 w-5/6 rounded" />
                <div className="flex justify-between items-center pt-2">
                  <div className="animate-pulse rounded-md bg-muted h-6 w-20 rounded-full" />
                  <div className="animate-pulse rounded-md bg-muted h-6 w-16 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredNews.length > 0 ? (
          /* Responsive Grid of Real-Time News Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredNews.map((news) => (
              <TechNewsCard
                key={news.id}
                news={news}
                isBookmarked={bookmarkedIds.includes(news.id)}
                onBookmarkToggle={handleBookmarkToggle}
                isLiked={likedIds.includes(news.id)}
                onLikeToggle={handleLikeToggle}
                onSelect={(item) => setSelectedNewsItem(item)}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="rounded-xl border bg-card p-12 text-center shadow-xs">
            <Newspaper className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-60" />
            <h3 className="font-semibold text-base mb-1">No articles found</h3>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto mb-4">
              {showSavedOnly
                ? "You haven't bookmarked any tech articles yet. Click the bookmark icon on any article to build your reading list!"
                : "No live stories match your current search criteria."}
            </p>
            {showSavedOnly ? (
              <button
                type="button"
                onClick={() => setShowSavedOnly(false)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
              >
                View All Articles
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
              >
                Clear Search
              </button>
            )}
          </div>
        )}
      </div>

      {/* Full Information Reader Modal */}
      <TechNewsDetailModal
        news={selectedNewsItem}
        isOpen={!!selectedNewsItem}
        onClose={() => setSelectedNewsItem(null)}
        isBookmarked={
          selectedNewsItem ? bookmarkedIds.includes(selectedNewsItem.id) : false
        }
        onBookmarkToggle={handleBookmarkToggle}
        isLiked={
          selectedNewsItem ? likedIds.includes(selectedNewsItem.id) : false
        }
        onLikeToggle={handleLikeToggle}
      />
    </div>
  );
};

export default TechNewsPage;
