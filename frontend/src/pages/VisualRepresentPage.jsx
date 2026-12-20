import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  Globe,
  Loader2,
  Presentation,
  Search,
} from "lucide-react";

function getDomain(rawUrl) {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function getYouTubeId(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] || null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      return parsed.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

function getPreviewImageUrl(rawUrl) {
  const ytId = getYouTubeId(rawUrl);
  if (ytId) {
    return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  }
  return `https://s.wordpress.com/mshots/v1/${encodeURIComponent(rawUrl)}?w=800`;
}

function normalizeUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const VisualCard = ({ item }) => {
  const [imgStage, setImgStage] = useState("screenshot"); // "screenshot" | "favicon" | "icon"
  const safeUrl = normalizeUrl(item.url);
  const domain = getDomain(safeUrl);
  const screenshotUrl = getPreviewImageUrl(safeUrl);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`
    : "";

  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={item.title}
      className="group flex flex-col rounded-2xl border bg-card overflow-hidden shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer touch-manipulation"
    >
      {/* Website Preview Image */}
      <div className="relative aspect-video w-full overflow-hidden bg-muted/40 border-b flex items-center justify-center">
        {imgStage === "screenshot" ? (
          <img
            src={screenshotUrl}
            alt={item.title}
            className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
            loading="lazy"
            onError={() => setImgStage(faviconUrl ? "favicon" : "icon")}
          />
        ) : imgStage === "favicon" && faviconUrl ? (
          <div className="flex flex-col items-center justify-center p-4 bg-gradient-to-br from-primary/5 to-primary/15 w-full h-full">
            <img
              src={faviconUrl}
              alt={item.title}
              className="h-12 w-12 rounded-xl shadow-xs bg-white p-1.5"
              onError={() => setImgStage("icon")}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-4 bg-gradient-to-br from-primary/5 to-primary/15 w-full h-full">
            <Globe className="h-10 w-10 text-primary/60" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4">
        <h2 className="font-display text-base font-semibold text-foreground leading-snug truncate group-hover:text-primary transition-colors">
          {item.title}
        </h2>
      </div>
    </a>
  );
};

const VisualRepresentPage = () => {
  const [search, setSearch] = useState("");

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["visual-represent-items"],
    queryFn: async () => {
      const res = await api.visualRepresent.list();
      return res?.data || [];
    },
    staleTime: 60 * 1000,
  });

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.url?.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Presentation className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Visual Represent
            </h1>
            <p className="text-sm text-muted-foreground">
              Interactive visual resources curated by your admin.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pl-9 h-9 text-xs bg-background"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">
            Loading visual representations...
          </p>
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <VisualCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center">
          <Presentation
            className="h-9 w-9 text-muted-foreground mx-auto mb-3"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold text-foreground">
            No Visual Representations Found
          </h2>
          <p className="text-sm text-muted-foreground mt-1.5">
            {items.length === 0
              ? "Resources added through the Admin Panel will appear here."
              : "Try adjusting your search."}
          </p>
        </div>
      )}
    </div>
  );
};

export default VisualRepresentPage;
