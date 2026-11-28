export const TECH_CATEGORIES = [
    { id: "all", label: "All News", icon: "🌐" },
    { id: "ai", label: "AI & GenAI", icon: "🤖" },
    { id: "software", label: "Software & Web", icon: "💻" },
    { id: "cyber", label: "Cyber Security", icon: "🛡️" },
    { id: "placements", label: "Hiring & Placements", icon: "💼" },
    { id: "hardware", label: "Chips & Hardware", icon: "⚡" },
    { id: "cloud", label: "Cloud & DevOps", icon: "☁️" },
];

// Curated mock news removed - fully real-time news stream from live feeds
export const CURATED_TECH_NEWS = [];

// Local Storage for Bookmarks
const BOOKMARKS_KEY = "amrita_tech_news_bookmarks_v1";
const LIKES_KEY = "amrita_tech_news_likes_v1";

export const getBookmarkedNewsIds = () => {
    try {
        const data = localStorage.getItem(BOOKMARKS_KEY);
        return data ? JSON.parse(data) : [];
    }
    catch {
        return [];
    }
};

export const toggleBookmarkNews = (id) => {
    try {
        const current = getBookmarkedNewsIds();
        let updated;
        let isBookmarked;
        if (current.includes(id)) {
            updated = current.filter((item) => item !== id);
            isBookmarked = false;
        }
        else {
            updated = [id, ...current];
            isBookmarked = true;
        }
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
        return isBookmarked;
    }
    catch {
        return false;
    }
};

export const getLikedNewsIds = () => {
    try {
        const data = localStorage.getItem(LIKES_KEY);
        return data ? JSON.parse(data) : [];
    }
    catch {
        return [];
    }
};

export const toggleLikeNews = (id) => {
    try {
        const current = getLikedNewsIds();
        let updated;
        let isLiked;
        if (current.includes(id)) {
            updated = current.filter((item) => item !== id);
            isLiked = false;
        }
        else {
            updated = [id, ...current];
            isLiked = true;
        }
        localStorage.setItem(LIKES_KEY, JSON.stringify(updated));
        return isLiked;
    }
    catch {
        return false;
    }
};

const CATEGORY_IMAGE_MAP = {
    ai: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1000&auto=format&fit=crop&q=80",
    software: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1000&auto=format&fit=crop&q=80",
    cyber: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=1000&auto=format&fit=crop&q=80",
    hardware: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1000&auto=format&fit=crop&q=80",
    cloud: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1000&auto=format&fit=crop&q=80",
    placements: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&auto=format&fit=crop&q=80",
};

/**
 * Fetch live top technology stories from HackerNews API to supplement real news stream
 */
export const fetchLiveHackerNews = async () => {
    try {
        const res = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json?limitToFirst=15&orderBy=%22$key%22");
        if (!res.ok)
            return [];
        const storyIds = await res.json();
        const selectedIds = storyIds.slice(0, 10);
        const storyPromises = selectedIds.map(async (id) => {
            try {
                const itemRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
                if (!itemRes.ok)
                    return null;
                return await itemRes.json();
            }
            catch {
                return null;
            }
        });
        const stories = await Promise.all(storyPromises);
        const liveItems = stories
            .filter((s) => s && s.title && s.url)
            .map((s) => {
            const titleLower = s.title.toLowerCase();
            let cat = "software";
            let takeaway = "Trending in tech: Knowing real-world engineering architecture choices helps you speak with authority in technical rounds.";
            if (titleLower.includes("ai") || titleLower.includes("llm") || titleLower.includes("gpt") || titleLower.includes("model")) {
                cat = "ai";
                takeaway = "AI Evolution: Study how this tool or technique solves real compute or latency constraints in production.";
            }
            else if (titleLower.includes("security") || titleLower.includes("vulnerability") || titleLower.includes("hack") || titleLower.includes("cve")) {
                cat = "cyber";
                takeaway = "Cyber Insight: Research how this vulnerability occurs at the code level (memory, authentication, or protocol flaw).";
            }
            else if (titleLower.includes("chip") || titleLower.includes("gpu") || titleLower.includes("arm") || titleLower.includes("hardware")) {
                cat = "hardware";
                takeaway = "Hardware Impact: Keep track of semiconductor architecture shifts that drive next-gen edge computing.";
            }
            else if (titleLower.includes("cloud") || titleLower.includes("k8s") || titleLower.includes("docker") || titleLower.includes("database")) {
                cat = "cloud";
                takeaway = "DevOps Tip: Modern backend engineers are expected to know how data flows from cloud servers to client devices.";
            }
            const domain = new URL(s.url).hostname.replace(/^www\./, "");
            const fallbackImg = CATEGORY_IMAGE_MAP[cat] || CATEGORY_IMAGE_MAP.software;
            return {
                id: `hn-${s.id}`,
                title: s.title,
                summary: `Global developer community discussion (${s.score || 100}+ points on Hacker News). Trending story covering modern engineering practices and industry tooling.`,
                fullContent: [
                    `This story is currently trending across the global software engineering and research community with over ${s.score || 100} upvotes and hundreds of active technical discussions on Hacker News.`,
                    `The topic covers significant shifts in developer workflows, infrastructure reliability, or novel software libraries that are being evaluated by production engineering teams worldwide.`,
                    `Students interested in modern system design are encouraged to read the original release notes, inspect source code repositories, and explore how these tools solve concurrency, latency, or developer productivity bottlenecks in high-scale environments.`
                ],
                keyPoints: [
                    `Top trending engineering topic on Hacker News with ${s.score || 100}+ developer upvotes.`,
                    `Direct relevance to production software stacks and architectural best practices.`,
                    `Provides real-world case studies for technical interview discussions.`
                ],
                studentTakeaway: takeaway,
                category: cat,
                source: domain,
                sourceBadgeText: domain.slice(0, 3).toUpperCase(),
                sourceBadgeBg: "bg-slate-700",
                sourceBadgeColor: "text-white",
                url: s.url,
                publishedAt: "Live",
                readTime: "3 min read",
                tags: ["LiveFeed", "TechTrending", cat.toUpperCase()],
                isHot: (s.score || 0) > 150,
                imageUrl: fallbackImg,
                likesCount: s.score || 120,
            };
        });
        return liveItems;
    }
    catch (err) {
        console.warn("Could not fetch live tech feed, returning empty:", err);
        return [];
    }
};

/**
 * Fetch real-time aggregated news from Express backend service,
 * with automatic fallback to client HackerNews live feed if offline.
 */
export const fetchRealtimeNewsFeed = async (options = {}) => {
    const { category = "all", search = "", refresh = false } = options;
    try {
        const params = new URLSearchParams();
        if (category && category !== "all")
            params.append("category", category);
        if (search.trim())
            params.append("q", search.trim());
        if (refresh)
            params.append("refresh", "true");
        const endpoint = `/api/news?${params.toString()}`;
        const res = await fetch(endpoint, {
            headers: { Accept: "application/json" },
        });
        if (res.ok) {
            const data = await res.json();
            if (data && Array.isArray(data.data) && data.data.length > 0) {
                return {
                    items: data.data,
                    isLive: true,
                    lastUpdated: data.lastUpdated || new Date().toISOString(),
                    source: "server-live",
                    provider: data.provider,
                    apiKeyActive: data.apiKeyActive,
                };
            }
        }
    }
    catch (err) {
        console.warn("Backend news service offline, falling back to live HackerNews:", err);
    }
    // Fallback to direct live HackerNews fetch (pure real news)
    try {
        const liveHn = await fetchLiveHackerNews();
        return {
            items: liveHn,
            isLive: false,
            lastUpdated: new Date().toISOString(),
            source: "client-fallback",
        };
    }
    catch {
        return {
            items: [],
            isLive: false,
            lastUpdated: new Date().toISOString(),
            source: "client-fallback",
        };
    }
};
