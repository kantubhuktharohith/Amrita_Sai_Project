import { Router } from 'express';
import Parser from 'rss-parser';
import { requireAuth } from '../middleware/authMiddleware.js';
import { sendGenericError } from '../utils/errorHandler.js';

const router = Router();
const parser = new Parser({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Accept: 'application/rss+xml, application/xml, text/xml; q=0.1',
  },
  timeout: 8000,
});

const CACHE_TTL_MS = 4 * 60 * 1000;
let memoryNewsCache = null;
let newsFetchInFlight = null;
let lastFetchedAt = 0;

const CATEGORY_IMAGES = {
  ai: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1000&auto=format&fit=crop&q=80',
  software: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1000&auto=format&fit=crop&q=80',
  cyber: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=1000&auto=format&fit=crop&q=80',
  hardware: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1000&auto=format&fit=crop&q=80',
  cloud: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1000&auto=format&fit=crop&q=80',
  placements: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&auto=format&fit=crop&q=80',
};

const CATEGORY_RULES = [
  ['ai', /\b(ai|llm|gpt|neural|claude|artificial intelligence|machinelearning|deeplearning|datascience)\b/i],
  ['cyber', /\b(security|cyber|cybersecurity|infosec|vulnerability|cve|breach|malware|hack)\b/i],
  ['hardware', /\b(chip|gpu|nvidia|semiconductor|arm|hardware)\b/i],
  ['cloud', /\b(cloud|aws|azure|devops|docker|kubernetes|database)\b/i],
  ['placements', /\b(job|hiring|placement|intern|salary|career|interview|jobsearch)\b/i],
];

const HTML_ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>' };
const cleanHtml = (html) =>
  !html
    ? ''
    : html
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/&(?:nbsp|amp|quot|lt|gt|#39);/g, (m) => HTML_ENTITIES[m] || m)
        .replace(/\s+/g, ' ')
        .trim();

const truncate = (text, max = 240) => (text.length > max ? `${text.slice(0, max)}...` : text);
const detectCategory = (text) => CATEGORY_RULES.find(([, re]) => re.test(text || ''))?.[0] || 'software';
const splitTitleSource = (raw, fallback) => {
  const idx = raw.lastIndexOf(' - ');
  return idx > 0 ? { title: raw.slice(0, idx).trim(), source: raw.slice(idx + 3).trim() } : { title: raw, source: fallback };
};
const isKeyValid = (key, placeholder) => Boolean(key && key.trim() && !key.includes(placeholder));

const formatRelativeTime = (dateString) => {
  if (!dateString) return 'Recent';
  const diffMs = Date.now() - new Date(dateString).getTime();
  if (Number.isNaN(diffMs)) return 'Recent';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const RSS_TAKEAWAYS = {
  ai: 'Campus Prep: Pay attention to applied AI architectures and model inference techniques recruiters look for.',
  placements: 'Placement Tip: Keep track of hiring cycles, market skills in demand, and recruitment criteria.',
  cyber: 'Security Insight: Analyze how systems handle secure authentication, encryption, and safe input parsing.',
};

async function fetchTheVergeFeed() {
  try {
    const feed = await parser.parseURL('https://www.theverge.com/rss/index.xml');
    return (feed.items || []).slice(0, 10).map((item, i) => {
      const title = item.title || 'Tech Story';
      const summary = cleanHtml(item.summary || item.contentSnippet || title);
      const img = item.content?.match(/src="([^">]+)"/)?.[1]?.replace(/&#038;/g, '&');
      return {
        id: `verge-${i}-${Date.now().toString(36)}`,
        title,
        summary: truncate(summary),
        fullContent: [
          summary,
          'Reported by The Verge tech desk. Covering hardware developments, mobile ecosystems, developer announcements, and consumer tech.',
          'Visit the original coverage on The Verge for hands-on reviews, product benchmarks, and full investigative reporting.',
        ],
        keyPoints: ['Dispatch reported by The Verge.', 'Real-time consumer tech & industry movements.', 'Read full coverage on The Verge.'],
        studentTakeaway: 'Tech Insight: Tracking product launches and system architecture shifts helps you articulate modern computing trends in campus interviews.',
        category: 'software',
        source: 'The Verge',
        sourceBadgeText: 'VERGE',
        sourceBadgeBg: 'bg-pink-600',
        sourceBadgeColor: 'text-white',
        url: item.link || 'https://theverge.com',
        publishedAt: formatRelativeTime(item.pubDate || item.isoDate),
        readTime: '3 min read',
        tags: ['TheVerge', 'Gadgets', 'TechNews'],
        isHot: i < 2,
        imageUrl: img || CATEGORY_IMAGES.software,
        author: item.author || 'The Verge',
        likesCount: Math.floor(Math.random() * 200) + 110,
        origin: 'the-verge',
      };
    });
  } catch (err) {
    console.warn('[NewsService] Failed to fetch The Verge RSS:', err?.message);
    return [];
  }
}

async function fetchGoogleNewsRSS(feedUrl, category, defaultTag) {
  try {
    const feed = await parser.parseURL(feedUrl);
    return (feed.items || []).slice(0, 10).map((item, i) => {
      const { title, source } = splitTitleSource(item.title || 'Tech Headline', 'Google News');
      const summary = cleanHtml(item.contentSnippet || item.content || item.summary || title);
      return {
        id: `gn-${category}-${i}-${Date.now().toString(36)}`,
        title,
        summary: truncate(summary),
        fullContent: [
          summary,
          `This real-time story was reported by ${source} and aggregated via live syndicated news. As technology rapidly evolves, understanding production workflows and real-world system implementations equips engineering students with practical insight beyond textbooks.`,
          'Students preparing for campus placements, technical interviews, and semester engineering projects are encouraged to follow the full coverage to deepen domain knowledge.',
        ],
        keyPoints: [
          `Real-time update reported by ${source}.`,
          `Directly impacts current industry practices in ${category.toUpperCase()}.`,
          'Useful talking point for campus interviews and system design discussions.',
        ],
        studentTakeaway: RSS_TAKEAWAYS[category] || 'Staying informed on industry breakthroughs gives you an edge in campus technical discussions.',
        category,
        source,
        sourceBadgeText: source.slice(0, 3).toUpperCase(),
        sourceBadgeBg: 'bg-primary/20',
        sourceBadgeColor: 'text-primary',
        url: item.link || item.guid || 'https://news.google.com',
        publishedAt: formatRelativeTime(item.pubDate || item.isoDate),
        readTime: '3 min read',
        tags: [defaultTag, category.toUpperCase(), 'LiveNews'],
        isHot: i < 2,
        imageUrl: CATEGORY_IMAGES[category] || CATEGORY_IMAGES.software,
        likesCount: Math.floor(Math.random() * 200) + 85,
        origin: 'google-news',
      };
    });
  } catch (err) {
    console.warn(`[NewsService] Failed to fetch RSS from ${feedUrl}:`, err?.message);
    return [];
  }
}

async function fetchDevToArticles() {
  try {
    const res = await fetch('https://dev.to/api/articles?tag=programming&per_page=12', {
      headers: { 'User-Agent': 'CampusOrbit-StudyHub/1.0' },
    });
    if (!res.ok) return [];
    const articles = await res.json();
    return articles.map((art) => {
      const tags = Array.isArray(art.tag_list) ? art.tag_list : [];
      const cat = detectCategory(tags.join(' '));
      return {
        id: `devto-${art.id}`,
        title: art.title,
        summary: art.description || `Practical guide and insights from developer ${art.user?.name || 'community contributor'}.`,
        fullContent: [
          art.description || art.title,
          `Published by ${art.user?.name || 'Senior Developer'} on DEV Community. Technical write-ups like this illustrate production code practices, code patterns, and debugging methodologies used by active software teams.`,
          'Explore the complete discussion and code snippets on DEV Community to see community answers and related GitHub repositories.',
        ],
        keyPoints: [
          `Published by ${art.user?.name || 'Dev.to author'} with ${art.positive_reactions_count || 50}+ community reactions.`,
          'Covers real-world practical implementations and code examples.',
          'Great reference for project development and technical viva questions.',
        ],
        studentTakeaway: 'Engineering Insight: Understanding how engineers structure software solutions on Dev.to is ideal for crafting impressive final-year and mini projects.',
        category: cat,
        source: 'DEV Community',
        sourceBadgeText: 'DEV',
        sourceBadgeBg: 'bg-black text-white dark:bg-white dark:text-black',
        sourceBadgeColor: 'text-foreground',
        url: art.url,
        publishedAt: formatRelativeTime(art.published_at),
        readTime: `${art.reading_time_minutes || 4} min read`,
        tags: tags.slice(0, 4),
        isHot: (art.positive_reactions_count || 0) > 100,
        imageUrl: art.cover_image || art.social_image || CATEGORY_IMAGES[cat] || CATEGORY_IMAGES.software,
        author: art.user?.name,
        likesCount: art.positive_reactions_count || 120,
        origin: 'dev-to',
      };
    });
  } catch (err) {
    console.warn('[NewsService] Failed to fetch Dev.to articles:', err?.message);
    return [];
  }
}

async function fetchHackerNewsTop() {
  try {
    const res = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json?limitToFirst=15&orderBy=%22$key%22');
    if (!res.ok) return [];
    const ids = (await res.json()).slice(0, 8);
    const stories = await Promise.all(
      ids.map((id) => fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)),
    );
    return stories
      .filter((s) => s?.title && s?.url)
      .map((s) => {
        const cat = detectCategory(s.title);
        let domain = 'Hacker News';
        try { domain = new URL(s.url).hostname.replace(/^www\./, ''); } catch { /* keep default */ }
        return {
          id: `hn-${s.id}`,
          title: s.title,
          summary: `Global engineering discussion (${s.score || 120}+ points). Trending topic among systems architects and senior engineers worldwide.`,
          fullContent: [
            `This story is trending on Hacker News with over ${s.score || 100} upvotes and hundreds of active comments.`,
            'The topic covers significant technical developments, architectural shifts, and open-source breakthroughs.',
            'Students looking to understand high-level system trade-offs will find the comments and source materials highly educational.',
          ],
          keyPoints: [
            `Trending on Hacker News with ${s.score || 100}+ developer upvotes.`,
            'Direct relevance to modern engineering and tech infrastructure.',
            'Provides real-world perspectives on emerging tech debates.',
          ],
          studentTakeaway: 'Tech Edge: Reading Hacker News discussions exposes you to the practical arguments and trade-offs that software architects debate daily.',
          category: cat,
          source: domain,
          sourceBadgeText: 'HN',
          sourceBadgeBg: 'bg-orange-500',
          sourceBadgeColor: 'text-white',
          url: s.url,
          publishedAt: formatRelativeTime(new Date(s.time * 1000).toISOString()),
          readTime: '3 min read',
          tags: ['HackerNews', cat.toUpperCase(), 'Engineering'],
          isHot: (s.score || 0) > 180,
          imageUrl: CATEGORY_IMAGES[cat] || CATEGORY_IMAGES.software,
          likesCount: s.score || 140,
          origin: 'hacker-news',
        };
      });
  } catch (err) {
    console.warn('[NewsService] Failed to fetch Hacker News:', err?.message);
    return [];
  }
}

async function fetchFromNewsApi() {
  const apiKey = process.env.NEWS_API_KEY;
  if (!isKeyValid(apiKey, 'your_news_api_key')) return [];
  try {
    const res = await fetch(`https://newsapi.org/v2/top-headlines?category=technology&language=en&pageSize=25&apiKey=${apiKey.trim()}`, {
      headers: { 'User-Agent': 'CampusOrbit-StudyHub/1.0' },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.articles)) return [];
    return data.articles
      .filter((art) => art.title && art.title !== '[Removed]' && art.url)
      .map((art, i) => {
        const source = art.source?.name || 'NewsAPI';
        const { title } = splitTitleSource(art.title, source);
        const cat = detectCategory(`${art.title} ${art.description || ''}`);
        const summary = art.description ? cleanHtml(art.description) : title;
        return {
          id: `newsapi-${i}-${Date.now().toString(36)}`,
          title,
          summary: truncate(summary),
          fullContent: [
            summary,
            art.content ? cleanHtml(art.content.replace(/\[\+\d+ chars\]/, '')) : '',
            `Reported by ${source} and served directly via official News API integration. Verified real-time coverage from leading tech newsrooms.`,
          ].filter(Boolean),
          keyPoints: [`Top syndicated story reported by ${source}.`, `Directly relevant to ${cat.toUpperCase()} industry movements.`, 'Verified live dispatch via NewsAPI.org.'],
          studentTakeaway: 'Industry Pulse: Staying aware of headline developments like this helps you discuss modern industry trends in technical rounds and GDs.',
          category: cat,
          source,
          sourceBadgeText: source.slice(0, 3).toUpperCase(),
          sourceBadgeBg: 'bg-blue-600',
          sourceBadgeColor: 'text-white',
          url: art.url,
          publishedAt: formatRelativeTime(art.publishedAt),
          readTime: '3 min read',
          tags: ['NewsAPI', cat.toUpperCase(), 'LiveHeadlines'],
          isHot: i < 3,
          imageUrl: art.urlToImage || CATEGORY_IMAGES[cat] || CATEGORY_IMAGES.software,
          author: art.author || source,
          likesCount: Math.floor(Math.random() * 250) + 120,
          origin: 'news-api',
        };
      });
  } catch (err) {
    console.warn('[NewsService] Failed to fetch from NewsAPI:', err?.message);
    return [];
  }
}

async function fetchFromGNews() {
  const apiKey = process.env.GNEWS_API_KEY;
  if (!isKeyValid(apiKey, 'your_gnews_api_key')) return [];
  try {
    const res = await fetch(`https://gnews.io/api/v4/top-headlines?category=technology&lang=en&max=15&apikey=${apiKey.trim()}`);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data.articles)) return [];
    return data.articles.map((art, i) => {
      const source = art.source?.name || 'GNews';
      const summary = cleanHtml(art.description || art.title);
      return {
        id: `gnews-${i}-${Date.now().toString(36)}`,
        title: art.title,
        summary,
        fullContent: [summary, cleanHtml(art.content || '')].filter(Boolean),
        keyPoints: [`GNews verified dispatch by ${source}.`],
        studentTakeaway: 'Great real-world case study for engineering discussions and placement interviews.',
        category: 'software',
        source,
        sourceBadgeText: source.slice(0, 3).toUpperCase(),
        sourceBadgeBg: 'bg-emerald-600',
        sourceBadgeColor: 'text-white',
        url: art.url,
        publishedAt: formatRelativeTime(art.publishedAt),
        readTime: '3 min read',
        tags: ['GNews', 'TechLive'],
        isHot: i < 2,
        imageUrl: art.image || CATEGORY_IMAGES.software,
        likesCount: Math.floor(Math.random() * 180) + 90,
        origin: 'gnews',
      };
    });
  } catch (err) {
    console.warn('[NewsService] Failed to fetch GNews:', err?.message);
    return [];
  }
}

async function aggregateLiveNews(forceRefresh = false) {
  if (!forceRefresh && memoryNewsCache?.items?.length && Date.now() - memoryNewsCache.lastFetchedAt < CACHE_TTL_MS) {
    lastFetchedAt = memoryNewsCache.lastFetchedAt;
    return memoryNewsCache.items;
  }
  if (!forceRefresh && newsFetchInFlight) return newsFetchInFlight;

  const fetchPromise = (async () => {
    const now = Date.now();
    const batches = await Promise.all([
      fetchFromNewsApi(),
      fetchFromGNews(),
      fetchTheVergeFeed(),
      fetchGoogleNewsRSS('https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-IN&gl=IN&ceid=IN:en', 'software', 'Technology'),
      fetchGoogleNewsRSS('https://news.google.com/rss/search?q=Artificial+Intelligence+technology+news&hl=en-IN&gl=IN&ceid=IN:en', 'ai', 'ArtificialIntelligence'),
      fetchGoogleNewsRSS('https://news.google.com/rss/search?q=campus+placements+engineering+hiring+IT+jobs+India&hl=en-IN&gl=IN&ceid=IN:en', 'placements', 'Placements'),
      fetchGoogleNewsRSS('https://news.google.com/rss/search?q=cybersecurity+software+security+advisory&hl=en-IN&gl=IN&ceid=IN:en', 'cyber', 'CyberSecurity'),
      fetchDevToArticles(),
      fetchHackerNewsTop(),
    ]);

    const seenUrls = new Set();
    const seenTitles = new Set();
    const combined = [];
    for (const item of batches.flat()) {
      const normUrl = item.url.trim().toLowerCase();
      const normTitle = item.title.trim().toLowerCase().slice(0, 40);
      if (!seenUrls.has(normUrl) && !seenTitles.has(normTitle)) {
        seenUrls.add(normUrl);
        seenTitles.add(normTitle);
        combined.push(item);
      }
    }

    if (combined.length > 0) {
      lastFetchedAt = now;
      memoryNewsCache = { items: combined, lastFetchedAt: now };
      return combined;
    }
    return memoryNewsCache?.items || [];
  })();

  newsFetchInFlight = fetchPromise;
  try {
    return await fetchPromise;
  } finally {
    if (newsFetchInFlight === fetchPromise) newsFetchInFlight = null;
  }
}

router.get('/', async (req, res) => {
  try {
    const category = req.query.category || 'all';
    const query = (req.query.q || '').trim().toLowerCase();
    const limit = parseInt(req.query.limit) || 60;
    let filtered = await aggregateLiveNews(req.query.refresh === 'true');
    if (category !== 'all') filtered = filtered.filter((n) => n.category === category);
    if (query) {
      filtered = filtered.filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          n.summary.toLowerCase().includes(query) ||
          n.source.toLowerCase().includes(query) ||
          n.tags.some((t) => t.toLowerCase().includes(query)),
      );
    }
    const hasApiKey = Boolean(process.env.NEWS_API_KEY || process.env.GNEWS_API_KEY);
    res.json({
      success: true,
      total: filtered.length,
      lastUpdated: new Date(lastFetchedAt).toISOString(),
      isLive: true,
      apiKeyActive: hasApiKey,
      provider: hasApiKey ? (process.env.NEWS_API_KEY ? 'NewsAPI.org' : 'GNews.io') : 'Live Feeds & RSS',
      data: filtered.slice(0, limit),
    });
  } catch (error) {
    return sendGenericError(res, error, { context: 'NewsListError', status: 500, req, message: 'Failed to load live news feed. Please try again.' });
  }
});

router.get('/trending', async (req, res) => {
  try {
    const trending = (await aggregateLiveNews(false)).filter((n) => n.isHot).slice(0, 6);
    res.json({ success: true, total: trending.length, data: trending });
  } catch (error) {
    return sendGenericError(res, error, { context: 'NewsTrendingError', status: 500, req, message: 'Failed to load trending news.' });
  }
});

router.post('/refresh', requireAuth, async (req, res) => {
  try {
    const refreshed = await aggregateLiveNews(true);
    res.json({ success: true, message: 'News cache successfully refreshed', count: refreshed.length, lastUpdated: new Date(lastFetchedAt).toISOString() });
  } catch (error) {
    return sendGenericError(res, error, { context: 'NewsRefreshError', status: 500, req, message: 'Failed to refresh news feed. Please try again.' });
  }
});

export default router;
