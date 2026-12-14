import { api } from "@/lib/api";

const STORAGE_KEY = "campusorbit_student_perks";

export const DEFAULT_STUDENT_PERKS = [
  {
    id: "github-copilot",
    name: "GitHub Copilot Pro",
    provider: "GitHub Education",
    category: "ai",
    badge: "Free with Student Pack",
    benefit: "AI code autocomplete, chat, and debugging inside VS Code & JetBrains.",
    how_to_claim: "Verify your student email or college ID in GitHub Education.",
    url: "https://education.github.com/pack",
  },
  {
    id: "gemini-students",
    name: "Google Gemini for Students",
    provider: "Google",
    category: "ai",
    badge: "Student Offer",
    benefit: "AI study assistant, research summaries, and NotebookLM workflows for coursework.",
    how_to_claim: "Check eligibility and verify your university email on Google's student page.",
    url: "https://gemini.google/students/",
  },
  {
    id: "perplexity-students",
    name: "Perplexity for Students",
    provider: "Perplexity AI",
    category: "ai",
    badge: "AI Research",
    benefit: "Citation-backed AI search for academic papers, coding doubts, and exam prep.",
    how_to_claim: "Sign up with your college email and complete student verification.",
    url: "https://www.perplexity.ai/students",
  },
  {
    id: "cursor-students",
    name: "Cursor for Students",
    provider: "Cursor",
    category: "ai",
    badge: "AI Code Editor",
    benefit: "AI-powered code editor for building projects, debugging, and learning faster.",
    how_to_claim: "Verify your eligible university email on the Cursor Students page.",
    url: "https://www.cursor.com/students",
  },
  {
    id: "github-pack",
    name: "GitHub Student Developer Pack",
    provider: "GitHub",
    category: "dev",
    badge: "100+ Free Tools",
    benefit: "Bundle of free domains, cloud credits, CI/CD, and pro developer tools.",
    how_to_claim: "Apply with your student email or uploaded college ID card.",
    url: "https://education.github.com/pack",
  },
  {
    id: "jetbrains-pack",
    name: "JetBrains All Products Pack",
    provider: "JetBrains",
    category: "dev",
    badge: "100% Free",
    benefit: "Free IntelliJ IDEA Ultimate, PyCharm Pro, WebStorm, CLion, and DataGrip.",
    how_to_claim: "Register with your official college email or GitHub Student Pack.",
    url: "https://www.jetbrains.com/community/education/#students",
  },
  {
    id: "postman-student",
    name: "Postman Student Program",
    provider: "Postman",
    category: "dev",
    badge: "API Learning",
    benefit: "Free API testing training, student certification, and collaboration tools.",
    how_to_claim: "Join with your student email via the Postman Student Program.",
    url: "https://www.postman.com/student-program/",
  },
  {
    id: "azure-students",
    name: "Microsoft Azure for Students",
    provider: "Microsoft",
    category: "cloud",
    badge: "$100 Free Credit",
    benefit: "$100 Azure cloud credit + free VMs, databases, and AI APIs—no credit card needed.",
    how_to_claim: "Sign in with your college email and verify student status.",
    url: "https://azure.microsoft.com/en-us/free/students/",
  },
  {
    id: "aws-educate",
    name: "AWS Educate",
    provider: "Amazon Web Services",
    category: "cloud",
    badge: "Free Labs",
    benefit: "Free hands-on cloud computing labs, badges, and beginner sandbox.",
    how_to_claim: "Create a free AWS Educate account using your student email.",
    url: "https://aws.amazon.com/education/awseducate/",
  },
  {
    id: "digitalocean-students",
    name: "DigitalOcean Student Credit",
    provider: "DigitalOcean",
    category: "cloud",
    badge: "$200 Credit",
    benefit: "$200 platform credit for 1 year to host web apps, APIs, and databases.",
    how_to_claim: "Claim through your verified GitHub Student Developer Pack.",
    url: "https://www.digitalocean.com/github-students",
  },
  {
    id: "namecheap-domain",
    name: "Free .me Domain & SSL",
    provider: "Namecheap",
    category: "cloud",
    badge: "Free 1 Year",
    benefit: "Free .me domain name + SSL certificate for your student portfolio website.",
    how_to_claim: "Activate via GitHub Student Developer Pack on nc.me.",
    url: "https://nc.me/",
  },
  {
    id: "figma-education",
    name: "Figma Education Plan",
    provider: "Figma",
    category: "design",
    badge: "Free Pro Plan",
    benefit: "Unlimited Figma design files, FigJam boards, and Dev Mode for UI/UX projects.",
    how_to_claim: "Verify your student status on Figma Education.",
    url: "https://www.figma.com/education/",
  },
  {
    id: "notion-education",
    name: "Notion Education Plus",
    provider: "Notion",
    category: "design",
    badge: "Free Plus Plan",
    benefit: "Unlimited blocks, file uploads, and study templates for notes & project tracking.",
    how_to_claim: "Sign up with your school email and enable Education Plus in settings.",
    url: "https://www.notion.so/product/notion-for-education",
  },
  {
    id: "microsoft-365",
    name: "Microsoft 365 Education",
    provider: "Microsoft",
    category: "design",
    badge: "Free Office Suite",
    benefit: "Free Word, Excel, PowerPoint, OneNote, and Teams with eligible college email.",
    how_to_claim: "Enter your school email on Microsoft 365 Education.",
    url: "https://www.microsoft.com/en-us/education/products/office",
  },
  {
    id: "canva-education",
    name: "Canva for Education",
    provider: "Canva",
    category: "design",
    badge: "Design & Slides",
    benefit: "Create project presentations, seminar posters, and resumes with templates.",
    how_to_claim: "Check campus/student eligibility with your college email.",
    url: "https://www.canva.com/education/",
  },
];

let inMemoryPerks = [...DEFAULT_STUDENT_PERKS];
try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed) && parsed.length > 0) {
      inMemoryPerks = parsed;
    }
  }
} catch {
  inMemoryPerks = [...DEFAULT_STUDENT_PERKS];
}

export const studentPerksStore = {
  getStudentPerks: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      /* ignore storage errors */
    }
    return inMemoryPerks;
  },

  fetchStudentPerks: async () => {
    try {
      const res = await api.studentPerks.list();
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        inMemoryPerks = res.data;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
        return res.data;
      }
    } catch (err) {
      console.warn("[studentPerksStore] Fetch failed, using cached perks:", err);
    }
    return studentPerksStore.getStudentPerks();
  },

  addStudentPerk: async (perk) => {
    const res = await api.studentPerks.create(perk);
    const created = res?.data || {
      ...perk,
      id: perk.id || `perk-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    inMemoryPerks = [
      created,
      ...inMemoryPerks.filter((item) => item.id !== created.id),
    ];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryPerks));
    } catch {
      /* ignore storage errors */
    }
    return created;
  },

  deleteStudentPerk: async (id) => {
    await api.studentPerks.delete(id);
    inMemoryPerks = inMemoryPerks.filter((item) => item.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryPerks));
    } catch {
      /* ignore storage errors */
    }
    return true;
  },
};
