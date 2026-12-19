export function getYouTubeInfo(url) {
  if (!url || typeof url !== "string") return null;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let videoId = null;
    const listId = parsed.searchParams.get("list");

    if (host === "youtu.be") {
      videoId = parsed.pathname.slice(1).split("/")[0] || null;
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/watch")) {
        videoId = parsed.searchParams.get("v");
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/embed/")[1]?.split("/")[0] || null;
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.split("/shorts/")[1]?.split("/")[0] || null;
      } else if (parsed.pathname.startsWith("/live/")) {
        videoId = parsed.pathname.split("/live/")[1]?.split("/")[0] || null;
      }
    }

    if (videoId) {
      return {
        embedUrl: listId
          ? `https://www.youtube.com/embed/${videoId}?list=${encodeURIComponent(listId)}&rel=0&enablejsapi=1`
          : `https://www.youtube.com/embed/${videoId}?rel=0&enablejsapi=1`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      };
    }

    if (listId) {
      return {
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&rel=0&enablejsapi=1`,
        thumbnailUrl: null,
      };
    }
  } catch {
    return null;
  }
  return null;
}
