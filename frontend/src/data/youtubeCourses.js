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
          ? `https://www.youtube.com/embed/${videoId}?list=${encodeURIComponent(listId)}&rel=0`
          : `https://www.youtube.com/embed/${videoId}?rel=0`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      };
    }

    if (listId) {
      return {
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&rel=0`,
        thumbnailUrl: null,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export const YOUTUBE_COURSES = [
  {
    id: "yt-cs50-harvard",
    title: "CS50's Introduction to Computer Science",
    provider: "Harvard University",
    dept: "Computer Science & Engineering",
    level: "Beginner",
    duration: "25 Hours",
    topics: ["C", "Python", "SQL", "Algorithms", "Web Development"],
    description:
      "Harvard's flagship introduction to computer science and programming, covering abstraction, algorithms, data structures, and web development.",
    youtube_url: "https://www.youtube.com/watch?v=8mAITcNt710",
  },
  {
    id: "yt-dsa-freecodecamp",
    title: "Data Structures & Algorithms Full Course",
    provider: "freeCodeCamp",
    dept: "Computer Science & Engineering",
    level: "Core Course",
    duration: "5 Hours",
    topics: ["Arrays", "Linked Lists", "Trees", "Graphs", "Sorting"],
    description:
      "Complete beginner-to-intermediate guide to data structures, Big-O complexity, recursion, and algorithmic problem solving.",
    youtube_url: "https://www.youtube.com/watch?v=8hly31xKli0",
  },
  {
    id: "yt-sql-dbms",
    title: "SQL & Relational Databases Full Course",
    provider: "freeCodeCamp",
    dept: "Computer Science & Engineering",
    level: "Core Course",
    duration: "4.5 Hours",
    topics: ["SQL", "ER Diagrams", "Joins", "Normalization", "MySQL"],
    description:
      "Hands-on database design and SQL querying course covering schemas, primary/foreign keys, nested queries, and joins.",
    youtube_url: "https://www.youtube.com/watch?v=HXV3zeQKqGY",
  },
  {
    id: "yt-os-gatesmashers",
    title: "Operating Systems Complete Playlist",
    provider: "Gate Smashers",
    dept: "Computer Science & Engineering",
    level: "Core Course",
    duration: "Full Playlist",
    topics: ["Process Scheduling", "Deadlocks", "Paging", "Virtual Memory"],
    description:
      "University syllabus and GATE-focused lectures on processes, CPU scheduling, synchronization, deadlocks, and memory management.",
    youtube_url:
      "https://www.youtube.com/playlist?list=PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p",
  },
  {
    id: "yt-cn-gatesmashers",
    title: "Computer Networks Complete Playlist",
    provider: "Gate Smashers",
    dept: "Computer Science & Engineering",
    level: "Core Course",
    duration: "Full Playlist",
    topics: ["OSI Model", "TCP/IP", "Routing", "Subnetting", "HTTP/DNS"],
    description:
      "Step-by-step computer networks lectures covering OSI layers, IP addressing, routing protocols, TCP congestion control, and DNS.",
    youtube_url:
      "https://www.youtube.com/playlist?list=PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_",
  },
  {
    id: "yt-python-everybody",
    title: "Python for Everybody – Full University Course",
    provider: "Dr. Chuck / freeCodeCamp",
    dept: "Programming & Tech",
    level: "Beginner",
    duration: "13.5 Hours",
    topics: ["Python", "Data Structures", "APIs", "Databases"],
    description:
      "Complete Python programming course covering variables, loops, functions, files, dictionaries, network APIs, and SQLite.",
    youtube_url: "https://www.youtube.com/watch?v=8DvywoWv6fI",
  },
  {
    id: "yt-webdev-fullstack",
    title: "Full Stack Web Development Course",
    provider: "freeCodeCamp",
    dept: "Programming & Tech",
    level: "Core Course",
    duration: "7.5 Hours",
    topics: ["HTML", "CSS", "JavaScript", "Node.js", "APIs"],
    description:
      "Build complete web applications from scratch using HTML5, modern CSS, JavaScript, backend APIs, and deployment basics.",
    youtube_url: "https://www.youtube.com/watch?v=nu_pCVPKzTk",
  },
  {
    id: "yt-ml-freecodecamp",
    title: "Machine Learning for Everybody – Full Course",
    provider: "freeCodeCamp",
    dept: "Computer Science & Engineering (AI & ML)",
    level: "Advanced Course",
    duration: "4 Hours",
    topics: ["Supervised Learning", "Classification", "Regression", "Neural Networks"],
    description:
      "Practical introduction to machine learning algorithms, model evaluation, k-NN, Naive Bayes, SVMs, and neural networks.",
    youtube_url: "https://www.youtube.com/watch?v=i_LwzRVP7bg",
  },
  {
    id: "yt-git-github",
    title: "Git and GitHub for Beginners – Crash Course",
    provider: "freeCodeCamp",
    dept: "Programming & Tech",
    level: "Beginner",
    duration: "1 Hour",
    topics: ["Git", "GitHub", "Branching", "Pull Requests"],
    description:
      "Essential version control workflow for every developer: commits, branches, merging, resolving conflicts, and GitHub collaboration.",
    youtube_url: "https://www.youtube.com/watch?v=RGOj5yH7evk",
  },
];
