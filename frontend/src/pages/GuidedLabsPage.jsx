import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FlaskConical,
  Code2,
  ShieldCheck,
  BrainCircuit,
  Activity,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Network,
  KeyRound,
  SearchCode,
  Terminal,
  Cpu,
  Bot,
  BarChart3,
} from "lucide-react";

const ProgrammingIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M15 26a7 7 0 0 1-.5-13.9A9 9 0 0 1 32 14a6 6 0 0 1 1 11.9H15Z"
      fill="#BAE6FD"
      stroke="#0369A1"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M16 25l-6 5 6 5M32 25l6 5-6 5M26 23l-4 14"
      stroke="#0F766E"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const NetworksIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <circle cx="24" cy="12" r="4.5" fill="#A5F3FC" stroke="#0E7490" strokeWidth="2" />
    <circle cx="12" cy="34" r="4.5" fill="#A5F3FC" stroke="#0E7490" strokeWidth="2" />
    <circle cx="36" cy="34" r="4.5" fill="#A5F3FC" stroke="#0E7490" strokeWidth="2" />
    <path
      d="M21.5 16l-7 14M26.5 16l7 14M16.5 34h15"
      stroke="#0284C7"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

const CryptographyIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <circle cx="17" cy="24" r="8" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
    <circle cx="17" cy="24" r="3" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.8" />
    <path
      d="M25 24h15M34 24v5M39 24v7"
      stroke="#D97706"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

const CyberIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M24 6L10 11.5v10.8c0 9 5.9 16.9 14 19.7 8.1-2.8 14-10.7 14-19.7V11.5L24 6Z"
      fill="#DBEAFE"
      stroke="#1E3A8A"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <rect x="18" y="19" width="12" height="10" rx="2" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.8" />
    <path d="M20.5 19v-3a3.5 3.5 0 0 1 7 0v3" stroke="#1E3A8A" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="24" cy="24" r="1.4" fill="#FFFFFF" />
    <rect x="25" y="27" width="14" height="11" rx="2" fill="#1E293B" stroke="#FFFFFF" strokeWidth="1.5" />
    <path d="M28.5 31l2.5 2-2.5 2M33 35h3" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ForensicsIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <rect x="10" y="9" width="22" height="28" rx="3" fill="#E0E7FF" stroke="#3730A3" strokeWidth="2" />
    <path d="M15 16h12M15 22h9M15 28h7" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" />
    <circle cx="31" cy="30" r="7" fill="#C7D2FE" stroke="#312E81" strokeWidth="2" />
    <path d="M36 35l5 5" stroke="#312E81" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const PentestIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <rect x="8" y="10" width="32" height="28" rx="4" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2" />
    <path d="M8 17h32" stroke="#0F766E" strokeWidth="2" />
    <path
      d="M15 24l5 4-5 4M23 32h9"
      stroke="#115E59"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const MlIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M11 16l9-5 9 6M11 26l9-5 9 5M11 35l9-4 9-5M20 11v20M11 16v19"
      stroke="#BE123C"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <circle cx="11" cy="16" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="11" cy="26" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="11" cy="35" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="20" cy="11" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="20" cy="21" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="20" cy="31" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <path
      d="M32 12a6 6 0 0 1 6 6c1.8 1 2.5 3.5 1.5 5.5A5 5 0 0 1 35 30h-4V12h1Z"
      fill="#FFE4E6"
      stroke="#9F1239"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M34 17c1.5 0 2.5 1 2.5 2.5M34 23c1.2 0 2 1 2 2" stroke="#BE123C" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const AiIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <rect x="13" y="13" width="22" height="22" rx="5" fill="#FED7AA" stroke="#C2410C" strokeWidth="2" />
    <rect x="19" y="19" width="10" height="10" rx="2" fill="#FB923C" stroke="#9A3412" strokeWidth="1.6" />
    <path
      d="M19 8v5M24 8v5M29 8v5M19 35v5M24 35v5M29 35v5M8 19h5M8 24h5M8 29h5M35 19h5M35 24h5M35 29h5"
      stroke="#EA580C"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const StatSimulationIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path d="M8 38h32M8 10v28" stroke="#4C1D95" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M10 38c4 0 6.5-18 11.5-18s7.5 18 11.5 18H10Z"
      fill="#DDD6FE"
      stroke="#5B21B6"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M21.5 13v25" stroke="#6D28D9" strokeWidth="1.6" strokeDasharray="3 2" />
    <circle cx="15" cy="31" r="2" fill="#7C3AED" />
    <circle cx="21.5" cy="20" r="2" fill="#7C3AED" />
    <circle cx="28" cy="29" r="2" fill="#7C3AED" />
    <path d="M31 24v14M35 20v18M39 27v11" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const GUIDED_LABS = [
  {
    id: "programming",
    tag: "CODE & CLOUD",
    title: "Programming",
    desc: "Practice full-stack development, C/C++, Java, Python, Git workflows, and cloud sandboxes.",
    level: "Beginner – Advanced",
    topics: ["Python", "C / C++", "Java", "Data Structures", "Git"],
    labUrl: "https://replit.com/",
    labLabel: "Open Replit Sandbox",
    icon: Code2,
    Illustration: ProgrammingIllustration,
    tileClass:
      "bg-emerald-50/90 border-emerald-100/90 hover:border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:hover:border-emerald-700/60",
  },
  {
    id: "computer-networks",
    tag: "NETWORKING",
    title: "Computer Networks",
    desc: "Explore TCP/IP, subnetting, DNS, Wireshark packet inspection, routing, and socket labs.",
    level: "Intermediate",
    topics: ["TCP/IP", "Subnetting", "Wireshark", "DNS & Routing", "Sockets"],
    labUrl: "https://www.netacad.com/courses/packet-tracer",
    labLabel: "Open Packet Tracer",
    icon: Network,
    Illustration: NetworksIllustration,
    tileClass:
      "bg-cyan-50/90 border-cyan-100/90 hover:border-cyan-200 dark:bg-cyan-950/30 dark:border-cyan-800/40 dark:hover:border-cyan-700/60",
  },
  {
    id: "cryptography",
    tag: "CRYPTOGRAPHY",
    title: "Cryptography",
    desc: "Practice symmetric & asymmetric ciphers, AES, RSA, hashing, key exchange, and PKI.",
    level: "Intermediate",
    topics: ["AES / DES", "RSA & ECC", "SHA Hashing", "PKI", "CryptoHack"],
    labUrl: "https://cryptohack.org/",
    labLabel: "Open CryptoHack",
    icon: KeyRound,
    Illustration: CryptographyIllustration,
    tileClass:
      "bg-amber-50/90 border-amber-100/90 hover:border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/40 dark:hover:border-amber-700/60",
  },
  {
    id: "ethical-hacking",
    tag: "SECURITY",
    title: "Ethical Hacking",
    desc: "Hands-on ethical hacking rooms, Linux wargames, OWASP Top 10, and CTF challenges.",
    level: "Beginner – Intermediate",
    topics: ["OWASP Top 10", "Linux Security", "Nmap", "Web App Sec", "CTF"],
    labUrl: "https://tryhackme.com/",
    labLabel: "Open TryHackMe",
    icon: ShieldCheck,
    Illustration: CyberIllustration,
    tileClass:
      "bg-blue-50/90 border-blue-100/90 hover:border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/40 dark:hover:border-blue-700/60",
  },
  {
    id: "cyber-forensics",
    tag: "DFIR & LOGS",
    title: "Cyber Forensics",
    desc: "Investigate disk images, memory dumps, network PCAP captures, and incident logs.",
    level: "Intermediate",
    topics: ["PCAP Analysis", "Memory Forensics", "Log Triage", "Autopsy", "SIEM"],
    labUrl: "https://cyberdefenders.org/",
    labLabel: "Open CyberDefenders",
    icon: SearchCode,
    Illustration: ForensicsIllustration,
    tileClass:
      "bg-indigo-50/90 border-indigo-100/90 hover:border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800/40 dark:hover:border-indigo-700/60",
  },
  {
    id: "penetration",
    tag: "PENTESTING",
    title: "Penetration Testing",
    desc: "Practice reconnaissance, Burp Suite testing, SQLi/XSS exploitation, and privilege escalation.",
    level: "Intermediate – Advanced",
    topics: ["Recon", "Burp Suite", "SQLi & XSS", "PrivEsc", "Reporting"],
    labUrl: "https://portswigger.net/web-security",
    labLabel: "Open PortSwigger Labs",
    icon: Terminal,
    Illustration: PentestIllustration,
    tileClass:
      "bg-teal-50/90 border-teal-100/90 hover:border-teal-200 dark:bg-teal-950/30 dark:border-teal-800/40 dark:hover:border-teal-700/60",
  },
  {
    id: "ml-labs",
    tag: "MACHINE LEARNING",
    title: "ML Labs",
    desc: "Interactive Python, Scikit-Learn, regression, clustering, and model training with free GPUs.",
    level: "Beginner – Advanced",
    topics: ["Scikit-Learn", "Regression", "Classification", "Clustering", "Kaggle"],
    labUrl: "https://colab.research.google.com/",
    labLabel: "Open Google Colab",
    icon: Cpu,
    Illustration: MlIllustration,
    tileClass:
      "bg-rose-50/90 border-rose-100/90 hover:border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/40 dark:hover:border-rose-700/60",
  },
  {
    id: "ai",
    tag: "AI & DEEP LEARNING",
    title: "AI Labs",
    desc: "Experiment with neural networks, deep learning, transformers, LLMs, and computer vision.",
    level: "Intermediate – Advanced",
    topics: ["Neural Nets", "PyTorch", "Transformers", "LLMs", "Vision"],
    labUrl: "https://playground.tensorflow.org/",
    labLabel: "Open TensorFlow Playground",
    icon: Bot,
    Illustration: AiIllustration,
    tileClass:
      "bg-orange-50/90 border-orange-100/90 hover:border-orange-200 dark:bg-orange-950/30 dark:border-orange-800/40 dark:hover:border-orange-700/60",
  },
  {
    id: "statistical-testing",
    tag: "SIMULATIONS",
    title: "Statistical Testing",
    desc: "Visual hypothesis testing, t-tests, ANOVA, chi-square, p-values, and probability models.",
    level: "Beginner – Intermediate",
    topics: ["Hypothesis Testing", "t-Test & ANOVA", "Chi-Square", "p-Values", "R / Python"],
    labUrl: "https://seeing-theory.brown.edu/",
    labLabel: "Open Seeing Theory",
    icon: BarChart3,
    Illustration: StatSimulationIllustration,
    tileClass:
      "bg-violet-50/90 border-violet-100/90 hover:border-violet-200 dark:bg-violet-950/30 dark:border-violet-800/40 dark:hover:border-violet-700/60",
  },
];

const GuidedLabsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get("category") || "all";
  const [selectedLabId, setSelectedLabId] = useState(
    GUIDED_LABS.some((l) => l.id === initialCat) ? initialCat : "all"
  );

  useEffect(() => {
    const urlCat = searchParams.get("category") || "all";
    if (urlCat === "all" || GUIDED_LABS.some((l) => l.id === urlCat)) {
      setSelectedLabId(urlCat);
    }
  }, [searchParams]);

  const handleSelectLab = (labId) => {
    setSelectedLabId(labId);
    if (labId === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ category: labId });
    }
  };

  const activeLab = GUIDED_LABS.find((l) => l.id === selectedLabId);
  const ActiveIcon = activeLab?.icon || FlaskConical;

  return (
    <div className="bg-background">
      {selectedLabId === "all" || !activeLab ? (
        <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <div className="mb-7">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              Guided Labs
            </h1>
            <div className="mt-1.5 h-1 w-10 rounded-full bg-indigo-600 dark:bg-indigo-400" />
            <p className="mt-3 text-sm sm:text-base text-muted-foreground">
              Explore interactive hands-on labs across programming, networks, cybersecurity, AI/ML, and statistical testing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {GUIDED_LABS.map(({ id, tag, title, desc, Illustration, tileClass }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectLab(id)}
                className={`group flex items-center gap-4 sm:gap-5 rounded-2xl border p-5 sm:p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tileClass}`}
              >
                <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-card/90 p-2 shadow-xs">
                  <Illustration />
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 text-center leading-tight">
                    {tag}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-foreground leading-snug">
                    {title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                </div>

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card/90 text-slate-700 dark:text-foreground shadow-xs transition-transform duration-200 group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="border-b border-border bg-card/50">
            <div className="container mx-auto max-w-7xl px-4 py-3.5">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                Guided Labs — {activeLab.title}
              </h1>
            </div>
          </div>

          <div className="container mx-auto max-w-4xl px-4 py-6 space-y-6">
            <div>
              <button
                type="button"
                onClick={() => handleSelectLab("all")}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground -ml-2"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Guided Labs
              </button>
            </div>

            <div className={`rounded-2xl border p-6 sm:p-8 shadow-xs space-y-5 ${activeLab.tileClass}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white dark:bg-card shadow-xs">
                    <activeLab.Illustration />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-semibold transition-colors">{activeLab.tag}</span>
                      <span className="text-xs font-medium text-muted-foreground">
                        {activeLab.level}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-foreground mt-1">
                      {activeLab.title}
                    </h2>
                  </div>
                </div>
                <ActiveIcon className="h-6 w-6 text-muted-foreground hidden sm:block" aria-hidden="true" />
              </div>

              <p className="text-sm sm:text-base text-slate-700 dark:text-muted-foreground leading-relaxed">
                {activeLab.desc}
              </p>

              <div className="flex flex-wrap gap-2">
                {activeLab.topics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-lg bg-white/80 dark:bg-card px-3 py-1 text-xs font-medium text-foreground border border-border/60"
                  >
                    {topic}
                  </span>
                ))}
              </div>

              <div className="pt-2">
                <a
                  href={activeLab.labUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8"
                >
                  {activeLab.labLabel}
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default GuidedLabsPage;
