export const RESUME_STORAGE_KEY = "campusorbit_resume_builder_v1";

export const RESUME_TEMPLATES = [
  {
    id: "classic",
    name: "Classic ATS",
    description: "Clean single-column layout optimized for applicant tracking systems",
  },
  {
    id: "modern",
    name: "Modern Accent",
    description: "Crisp header bar with accent highlights for tech & product roles",
  },
  {
    id: "minimal",
    name: "Minimalist",
    description: "Compact typography-first layout that fits maximum detail on one page",
  },
];

export const ACCENT_COLORS = [
  { id: "emerald", label: "Emerald", hex: "#15803d" },
  { id: "navy", label: "Navy", hex: "#1e3a8a" },
  { id: "slate", label: "Slate", hex: "#334155" },
  { id: "teal", label: "Teal", hex: "#0f766e" },
  { id: "burgundy", label: "Burgundy", hex: "#9f1239" },
];

export const SUGGESTED_SKILLS = {
  languages: ["C", "C++", "Java", "Python", "JavaScript", "TypeScript", "SQL"],
  frameworks: ["React", "Node.js", "Express", "Tailwind CSS", "Next.js", "Spring Boot", "Git"],
  core: ["Data Structures & Algorithms", "DBMS", "Operating Systems", "Computer Networks", "OOP"],
};

export const SUMMARY_STARTERS = [
  {
    label: "CSE / IT Fresher",
    text: "Final-year Computer Science undergraduate with strong foundations in Data Structures, Algorithms, and full-stack web development. Built scalable academic and personal projects using React, Node.js, and SQL. Seeking an entry-level Software Engineer role to contribute clean, reliable code.",
  },
  {
    label: "AI / Data Enthusiast",
    text: "Detail-oriented engineering student passionate about Machine Learning, Python, and data-driven problem solving. Experienced in building predictive models, REST APIs, and interactive dashboards. Eager to join a collaborative engineering team as an AI/ML or Data Analyst intern.",
  },
  {
    label: "Core / ECE Engineer",
    text: "Motivated Electronics & Communication undergraduate with hands-on experience in embedded systems, IoT prototyping, and C/C++ programming. Strong analytical and teamwork skills demonstrated through hardware-software integration projects.",
  },
];

export function createEmptyResume() {
  return {
    template: "classic",
    accentColor: "#15803d",
    personal: {
      fullName: "",
      headline: "",
      email: "",
      phone: "",
      location: "",
      linkedin: "",
      github: "",
      portfolio: "",
    },
    summary: "",
    education: [
      {
        id: "edu-1",
        institution: "Amrita Sai Institute of Science and Technology",
        degree: "B.Tech in Computer Science and Engineering",
        duration: "2022 – 2026",
        score: "",
        coursework: "",
      },
    ],
    skills: {
      languages: [],
      frameworks: [],
      core: [],
      tools: [],
    },
    projects: [
      {
        id: "proj-1",
        title: "",
        techStack: "",
        duration: "",
        link: "",
        bullets: [""],
      },
    ],
    experience: [],
    certifications: [],
  };
}

export function createSampleResume() {
  return {
    template: "classic",
    accentColor: "#15803d",
    personal: {
      fullName: "Aarav Sharma",
      headline: "Full Stack Developer | B.Tech CSE '26",
      email: "aarav.sharma@example.com",
      phone: "+91 98765 43210",
      location: "Vijayawada, Andhra Pradesh",
      linkedin: "linkedin.com/in/aaravsharma",
      github: "github.com/aaravsharma",
      portfolio: "aaravsharma.dev",
    },
    summary:
      "Final-year Computer Science undergraduate with a 8.85 CGPA and hands-on experience building full-stack web applications using React, Node.js, and PostgreSQL. Solved 300+ DSA problems and led a 4-member team to build an AI-assisted campus study platform.",
    education: [
      {
        id: "edu-sample-1",
        institution: "Amrita Sai Institute of Science and Technology",
        degree: "B.Tech in Computer Science and Engineering",
        duration: "2022 – 2026",
        score: "8.85 CGPA",
        coursework: "Data Structures, Algorithms, DBMS, Operating Systems, Computer Networks",
      },
      {
        id: "edu-sample-2",
        institution: "Narayana Junior College",
        degree: "Intermediate (MPC)",
        duration: "2020 – 2022",
        score: "94.6%",
        coursework: "",
      },
    ],
    skills: {
      languages: ["Java", "JavaScript", "Python", "SQL", "C++"],
      frameworks: ["React", "Node.js", "Express.js", "Tailwind CSS", "PostgreSQL"],
      core: ["Data Structures & Algorithms", "OOP", "DBMS", "REST APIs", "Operating Systems"],
      tools: ["Git", "GitHub", "VS Code", "Postman", "Docker"],
    },
    projects: [
      {
        id: "proj-sample-1",
        title: "CampusOrbit – Academic Resource & Interview Hub",
        techStack: "React, Node.js, Express, Supabase, Tailwind CSS",
        duration: "Jan 2026 – Present",
        link: "github.com/aaravsharma/campusorbit",
        bullets: [
          "Engineered a centralized study portal serving 500+ students with notes, past exam papers, and AI mock interviews.",
          "Implemented role-based authentication, real-time search filtering, and PDF document viewing, reducing resource lookup time by 60%.",
        ],
      },
      {
        id: "proj-sample-2",
        title: "Smart Attendance & Analytics Dashboard",
        techStack: "Python, FastAPI, React, PostgreSQL",
        duration: "Aug 2025 – Nov 2025",
        link: "github.com/aaravsharma/smart-attendance",
        bullets: [
          "Built automated attendance tracking REST APIs with CSV export and weekly shortage alerts for faculty.",
          "Optimized SQL queries with composite indexing, improving dashboard load latency by 40%.",
        ],
      },
    ],
    experience: [
      {
        id: "exp-sample-1",
        role: "Software Development Intern",
        company: "TechNova Solutions",
        duration: "May 2025 – Jul 2025",
        location: "Hyderabad (Remote)",
        bullets: [
          "Developed 6 reusable React UI components and integrated REST endpoints for an internal CRM dashboard.",
          "Collaborated in agile sprints, wrote unit tests with Vitest, and resolved 15+ UI responsiveness bugs.",
        ],
      },
    ],
    certifications: [
      {
        id: "cert-sample-1",
        title: "AWS Academy Cloud Foundations",
        issuer: "Amazon Web Services",
        year: "2025",
      },
      {
        id: "cert-sample-2",
        title: "NPTEL Programming in Java (Elite + Silver)",
        issuer: "IIT Kharagpur",
        year: "2024",
      },
    ],
  };
}

export function calculateAtsScore(resume) {
  const checks = [
    {
      label: "Full Name & Contact (Email, Phone)",
      passed: Boolean(
        resume.personal?.fullName?.trim() &&
          resume.personal?.email?.trim() &&
          resume.personal?.phone?.trim()
      ),
      weight: 15,
    },
    {
      label: "LinkedIn or GitHub profile link",
      passed: Boolean(resume.personal?.linkedin?.trim() || resume.personal?.github?.trim()),
      weight: 10,
    },
    {
      label: "Professional Summary (40+ chars)",
      passed: (resume.summary?.trim().length || 0) >= 40,
      weight: 15,
    },
    {
      label: "Education details added",
      passed: (resume.education || []).some(
        (e) => e.institution?.trim() && e.degree?.trim()
      ),
      weight: 15,
    },
    {
      label: "At least 5 skills listed",
      passed:
        Object.values(resume.skills || {}).reduce(
          (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
          0
        ) >= 5,
      weight: 15,
    },
    {
      label: "At least 2 Projects with bullet points",
      passed:
        (resume.projects || []).filter(
          (p) =>
            p.title?.trim() &&
            (p.bullets || []).some((b) => b.trim().length > 10)
        ).length >= 2,
      weight: 20,
    },
    {
      label: "Experience or Certifications added",
      passed:
        (resume.experience || []).some((e) => e.role?.trim() && e.company?.trim()) ||
        (resume.certifications || []).some((c) => c.title?.trim()),
      weight: 10,
    },
  ];

  const score = checks.reduce((sum, item) => sum + (item.passed ? item.weight : 0), 0);
  return { score, checks };
}
