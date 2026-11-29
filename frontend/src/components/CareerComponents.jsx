import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ArrowRight,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  CheckCircle,
  FileCheck,
  Building2,
  HelpCircle,
  Sparkles,
  Lightbulb,
  ShieldCheck,
  ChevronRight,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  ListTree,
  TrendingUp,
  Award,
  ExternalLink,
  Layers,
  Compass,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BRANCH_INTERVIEW_PREP,
  CAREER_QUIZ_QUESTIONS,
  CAREER_PATHS,
} from "@/data/careerData";

/* =========================================================================
   1. CareerPathCard
   ========================================================================= */
export const CareerPathCard = ({ career, onSelect }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      onClick={() => onSelect(career)}
      className="group flex flex-col justify-between rounded-xl border bg-card p-5 shadow-card hover:shadow-card-hover transition-all duration-300 hover:border-primary/50 relative overflow-hidden cursor-pointer"
    >
      {/* Decorative top accent */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/40 via-primary to-orange-400 opacity-0 group-hover:opacity-100 transition-opacity" />

      <div>
        {/* Branch / Department */}
        <div className="mb-3">
          <Badge
            variant="outline"
            className="text-xs font-medium border-primary/20 bg-primary/5 text-primary py-1 px-2.5"
          >
            <GraduationCap className="h-3.5 w-3.5 mr-1.5 shrink-0" />
            {career.department}
          </Badge>
        </div>

        {/* Course / Role Name */}
        <div className="mb-5">
          <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
            {career.title}
          </h3>
        </div>
      </div>

      {/* Action CTA */}
      <Button
        onClick={(e) => {
          e.stopPropagation();
          onSelect(career);
        }}
        variant="outline"
        size="sm"
        className="w-full text-xs font-medium group-hover:bg-hero-gradient group-hover:text-primary-foreground group-hover:border-transparent transition-all duration-200"
      >
        View Course Roadmap
        <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </Button>
    </motion.div>
  );
};

/* =========================================================================
   2. CourseMindMapRoadmap & Mind Map Data
   ========================================================================= */
export const COURSE_MIND_MAPS = {
  // 1. Full Stack Software Engineer
  "cse-fullstack-dev": {
    left: [
      {
        name: "Frontend",
        color:
          "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30",
        strokeColor: "#f59e0b",
        side: "left",
        subBranches: [
          {
            name: "Basic Web Tech",
            items: [
              "HTML5 Semantic",
              "CSS3 & Flex/Grid",
              "JavaScript (ES6+)",
              "TypeScript",
            ],
          },
          {
            name: "Frontend Frameworks",
            items: [
              "React / Next.js",
              "State (Redux/Zustand)",
              "Tailwind CSS",
              "shadcn/ui & Radix",
            ],
          },
          {
            name: "Build Tools & IDEs",
            items: [
              "VS Code",
              "Vite / Webpack",
              "NPM & PNPM",
              "Chrome DevTools",
            ],
          },
        ],
      },
      {
        name: "Deployment & Cloud",
        color:
          "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
        strokeColor: "#06b6d4",
        side: "left",
        subBranches: [
          {
            name: "Cloud Hosting",
            items: [
              "Vercel / Netlify",
              "AWS (EC2, S3, CloudFront)",
              "Render / Railway",
            ],
          },
          {
            name: "Containers & CI/CD",
            items: [
              "Docker Basics",
              "GitHub Actions CI/CD",
              "Nginx Reverse Proxy",
            ],
          },
        ],
      },
    ],
    right: [
      {
        name: "Backend",
        color:
          "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/30",
        strokeColor: "#3b82f6",
        side: "right",
        subBranches: [
          {
            name: "Runtime & APIs",
            items: [
              "Node.js & Express",
              "Java Spring Boot / Python",
              "RESTful Architecture",
              "WebSockets",
            ],
          },
          {
            name: "Security & Auth",
            items: [
              "JWT Authentication",
              "OAuth 2.0 / Google",
              "Password Hashing (Bcrypt)",
              "CORS & Rate Limiting",
            ],
          },
        ],
      },
      {
        name: "Databases & Storage",
        color:
          "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/30",
        strokeColor: "#8b5cf6",
        side: "right",
        subBranches: [
          {
            name: "Relational (RDBMS)",
            items: [
              "PostgreSQL",
              "MySQL",
              "Prisma / Hibernate ORM",
              "SQL Indexing & Joins",
            ],
          },
          {
            name: "NoSQL & Caching",
            items: [
              "MongoDB",
              "Redis In-Memory Cache",
              "Supabase / Firebase",
            ],
          },
        ],
      },
      {
        name: "Tools & Testing",
        color:
          "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        strokeColor: "#10b981",
        side: "right",
        subBranches: [
          {
            name: "Dev Tools",
            items: [
              "Git & GitHub",
              "Postman / Thunder Client",
              "Linux CLI Terminal",
              "Docker CLI",
            ],
          },
          {
            name: "Testing & Quality",
            items: [
              "Unit Testing (Jest/Vitest)",
              "API Integration Testing",
              "E2E Testing (Playwright)",
            ],
          },
        ],
      },
    ],
  },
  // 2. Machine Learning & AI Engineer
  "aiml-ml-engineer": {
    left: [
      {
        name: "Mathematics & Data",
        color:
          "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30",
        strokeColor: "#f59e0b",
        side: "left",
        subBranches: [
          {
            name: "Mathematical Core",
            items: [
              "Linear Algebra (Matrices/Vectors)",
              "Multivariate Calculus",
              "Probability & Statistics",
            ],
          },
          {
            name: "Data Wrangling",
            items: [
              "Python (NumPy, Pandas)",
              "Data Cleaning & Imputation",
              "Feature Engineering",
            ],
          },
          {
            name: "Data Visualization",
            items: [
              "Matplotlib & Seaborn",
              "Plotly Dashboards",
              "Power BI / Tableau",
            ],
          },
        ],
      },
      {
        name: "MLOps & Deployment",
        color:
          "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
        strokeColor: "#06b6d4",
        side: "left",
        subBranches: [
          {
            name: "Model Serving",
            items: [
              "FastAPI REST Microservices",
              "Docker for ML Models",
              "Streamlit & Gradio UIs",
            ],
          },
          {
            name: "Pipeline Tracking",
            items: [
              "MLflow Experiment Tracker",
              "Weights & Biases",
              "AWS SageMaker",
            ],
          },
        ],
      },
    ],
    right: [
      {
        name: "Core Machine Learning",
        color:
          "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/30",
        strokeColor: "#3b82f6",
        side: "right",
        subBranches: [
          {
            name: "Supervised Learning",
            items: [
              "Linear & Logistic Regression",
              "Decision Trees & Random Forests",
              "XGBoost & LightGBM",
            ],
          },
          {
            name: "Unsupervised Learning",
            items: [
              "K-Means Clustering",
              "PCA Dimensionality Reduction",
              "KNN & Anomaly Detection",
            ],
          },
        ],
      },
      {
        name: "Deep Learning & GenAI",
        color:
          "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/30",
        strokeColor: "#8b5cf6",
        side: "right",
        subBranches: [
          {
            name: "Neural Networks",
            items: [
              "PyTorch & TensorFlow",
              "CNNs (Computer Vision / YOLO)",
              "RNNs & LSTMs",
            ],
          },
          {
            name: "Generative AI & LLMs",
            items: [
              "Hugging Face Transformers",
              "RAG Pipelines (Retrieval Augmentation)",
              "LangChain & LlamaIndex",
              "Vector DBs (Chroma/Pinecone)",
            ],
          },
        ],
      },
      {
        name: "Toolkits & Hardware",
        color:
          "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        strokeColor: "#10b981",
        side: "right",
        subBranches: [
          {
            name: "Environments",
            items: [
              "JupyterLab & Colab",
              "VS Code with Python",
              "Git / GitHub Version Control",
            ],
          },
          {
            name: "Accelerated Compute",
            items: [
              "CUDA / NVIDIA GPUs",
              "TensorRT",
              "Google Cloud TPUs",
            ],
          },
        ],
      },
    ],
  },
  // 3. Cloud & DevOps Engineer
  "cse-cloud-devops": {
    left: [
      {
        name: "Linux & Networking",
        color:
          "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30",
        strokeColor: "#f59e0b",
        side: "left",
        subBranches: [
          {
            name: "Linux Administration",
            items: [
              "Bash Scripting",
              "Systemd & Process Management",
              "SSH, Permissions & Crontab",
            ],
          },
          {
            name: "Cloud Networking",
            items: [
              "TCP/IP & Subnetting (CIDR)",
              "DNS, Route 53 & SSL/TLS",
              "VPC, NAT Gateways & Firewalls",
            ],
          },
        ],
      },
      {
        name: "CI/CD & Automation",
        color:
          "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
        strokeColor: "#06b6d4",
        side: "left",
        subBranches: [
          {
            name: "Automation Pipelines",
            items: [
              "GitHub Actions Workflows",
              "Jenkins Declarative Pipelines",
              "GitLab CI",
            ],
          },
          {
            name: "Security in CI/CD",
            items: [
              "Trivy Container Scanner",
              "SonarQube Code Analysis",
              "Secret Management (Vault)",
            ],
          },
        ],
      },
    ],
    right: [
      {
        name: "Containers & K8s",
        color:
          "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/30",
        strokeColor: "#3b82f6",
        side: "right",
        subBranches: [
          {
            name: "Containerization",
            items: [
              "Docker Architecture",
              "Multi-stage Dockerfiles",
              "Docker Compose Multi-Container",
            ],
          },
          {
            name: "Kubernetes (K8s)",
            items: [
              "Pods, Services & Deployments",
              "Ingress Controllers",
              "Helm Package Manager",
              "EKS / GKE Clusters",
            ],
          },
        ],
      },
      {
        name: "Infrastructure as Code",
        color:
          "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/30",
        strokeColor: "#8b5cf6",
        side: "right",
        subBranches: [
          {
            name: "IaC Tools",
            items: [
              "Terraform HCL Modules",
              "Ansible Playbooks",
              "CloudFormation",
            ],
          },
          {
            name: "Public Clouds",
            items: [
              "AWS (EC2, S3, IAM, RDS)",
              "Microsoft Azure Core",
              "Google Cloud Platform",
            ],
          },
        ],
      },
      {
        name: "Monitoring & Observability",
        color:
          "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        strokeColor: "#10b981",
        side: "right",
        subBranches: [
          {
            name: "Metrics & Logs",
            items: [
              "Prometheus Metrics Exporter",
              "Grafana Dashboards",
              "ELK / Loki Log Stacks",
            ],
          },
          {
            name: "Reliability Engineering",
            items: [
              "SLAs, SLOs & Error Budgets",
              "Incident Management & PagerDuty",
              "Chaos Engineering",
            ],
          },
        ],
      },
    ],
  },
  // 4. Cyber Security & Ethical Hacking
  "cse-cyber-security": {
    left: [
      {
        name: "Foundations & Networks",
        color:
          "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30",
        strokeColor: "#f59e0b",
        side: "left",
        subBranches: [
          {
            name: "Network Protocol Security",
            items: [
              "OSI 7 Layers",
              "Packet Inspection (Wireshark)",
              "VPNs, Firewalls & IDS/IPS",
            ],
          },
          {
            name: "Operating System Auditing",
            items: [
              "Kali Linux & Parrot OS",
              "Windows Active Directory & Kerberos",
              "Bash & Python for Hackers",
            ],
          },
        ],
      },
      {
        name: "Security Operations (Blue)",
        color:
          "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
        strokeColor: "#06b6d4",
        side: "left",
        subBranches: [
          {
            name: "SOC & SIEM",
            items: [
              "Splunk Enterprise SIEM",
              "Wazuh EDR & Snort IDS",
              "Log Analysis & Threat Detection",
            ],
          },
          {
            name: "Incident Response",
            items: [
              "Digital Forensics (Autopsy/Volatility)",
              "Malware Sandboxing",
              "Root Cause Incident Reports",
            ],
          },
        ],
      },
    ],
    right: [
      {
        name: "Offensive Security (Red)",
        color:
          "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/30",
        strokeColor: "#f43f5e",
        side: "right",
        subBranches: [
          {
            name: "Web Application Pentesting",
            items: [
              "OWASP Top 10 Vulnerabilities",
              "Burp Suite Professional",
              "SQL Injection, XSS, CSRF",
              "API Security Testing",
            ],
          },
          {
            name: "Network Penetration",
            items: [
              "Nmap Port Scanning",
              "Metasploit Framework",
              "Privilege Escalation (Linux/Windows)",
            ],
          },
        ],
      },
      {
        name: "Cloud & Cryptography",
        color:
          "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/30",
        strokeColor: "#8b5cf6",
        side: "right",
        subBranches: [
          {
            name: "Cryptography",
            items: [
              "Symmetric (AES) & Asymmetric (RSA)",
              "Hashing (SHA-256) & Salt",
              "Public Key Infrastructure (PKI)",
            ],
          },
          {
            name: "Cloud Security",
            items: [
              "AWS IAM Least Privilege",
              "CloudTrail & GuardDuty",
              "Kubernetes Pod Security",
            ],
          },
        ],
      },
      {
        name: "CTF Platforms & Certs",
        color:
          "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        strokeColor: "#10b981",
        side: "right",
        subBranches: [
          {
            name: "Hands-on Practice",
            items: [
              "TryHackMe Learning Paths",
              "HackTheBox Active Labs",
              "PicoCTF & OverTheWire",
            ],
          },
          {
            name: "Certifications",
            items: [
              "CompTIA Security+",
              "eJPT (Junior Penetration Tester)",
              "CEH (Certified Ethical Hacker)",
            ],
          },
        ],
      },
    ],
  },
};

function generateDynamicMindMap(career) {
  const tools = career.toolsAndFrameworks || [];
  const primary = career.primarySkills || [];
  const secondary = career.secondarySkills || [];
  const college = career.recommendedCoursesInCollege || [];

  return {
    left: [
      {
        name: "Core Foundations",
        color:
          "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30",
        strokeColor: "#f59e0b",
        side: "left",
        subBranches: [
          {
            name: "Fundamental Concepts",
            items:
              primary.slice(0, 3).length > 0
                ? primary.slice(0, 3)
                : ["Basics & Principles", "Problem Solving", "Core Logic"],
          },
          {
            name: "Academic Subjects",
            items:
              college.slice(0, 3).length > 0
                ? college.slice(0, 3)
                : [
                    "Theory & Lab Practice",
                    "Department Core Courses",
                  ],
          },
        ],
      },
      {
        name: "Tools & Frameworks",
        color:
          "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
        strokeColor: "#06b6d4",
        side: "left",
        subBranches: [
          {
            name: "Software & IDEs",
            items:
              tools.slice(0, 4).length > 0
                ? tools.slice(0, 4)
                : [
                    "Industry Standard Software",
                    "Development Environments",
                  ],
          },
        ],
      },
    ],
    right: [
      {
        name: "Specialized Stack",
        color:
          "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/30",
        strokeColor: "#3b82f6",
        side: "right",
        subBranches: [
          {
            name: "Technical Competencies",
            items: primary
              .slice(3)
              .concat(secondary.slice(0, 2))
              .slice(0, 4),
          },
        ],
      },
      {
        name: "Advanced & Industry",
        color:
          "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/30",
        strokeColor: "#8b5cf6",
        side: "right",
        subBranches: [
          {
            name: "Projects & Production",
            items:
              career.projectIdeas?.map((p) => p.title).slice(0, 3) || [
                "Capstone Industry Project",
                "Practical Mini Project",
              ],
          },
        ],
      },
      {
        name: "Career & Credentials",
        color:
          "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        strokeColor: "#10b981",
        side: "right",
        subBranches: [
          {
            name: "Certifications",
            items:
              career.keyCertifications?.map((c) => c.name).slice(0, 2) || [
                "Professional Certificate",
                "Industry Endorsement",
              ],
          },
        ],
      },
    ],
  };
}

export const CourseMindMapRoadmap = ({ career }) => {
  const navigate = useNavigate();
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeBranch, setActiveBranch] = useState(null);
  const [completedItems, setCompletedItems] = useState({});

  const toggleItemComplete = (item) => {
    setCompletedItems((prev) => ({ ...prev, [item]: !prev[item] }));
  };

  const handleBrowseNotes = (item) => {
    const searchTerm = item
      .replace(/\s*\(.*?\)\s*/g, "")
      .replace(/\s*\/\s*/g, " ")
      .trim();
    navigate(`/browse?search=${encodeURIComponent(searchTerm)}`);
  };

  const mindMapData = useMemo(() => {
    return COURSE_MIND_MAPS[career.id] || generateDynamicMindMap(career);
  }, [career]);

  const handleZoom = (delta) => {
    setZoomLevel((prev) =>
      Math.min(1.4, Math.max(0.65, Number((prev + delta).toFixed(2))))
    );
  };

  const handleResetZoom = () => setZoomLevel(1);

  return (
    <div
      className={`relative w-full rounded-xl border bg-card/60 backdrop-blur-xs overflow-hidden flex flex-col transition-all duration-300 ${
        isFullscreen
          ? "fixed inset-2 sm:inset-6 z-50 bg-background/95 shadow-2xl border-primary/40 flex flex-col"
          : "min-h-[550px]"
      }`}
    >
      {/* Mind Map Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 sm:px-4 border-b bg-muted/30 shrink-0">
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="text-xs bg-primary/10 border-primary/30 text-primary py-0.5 px-2 font-semibold flex items-center gap-1"
          >
            <ListTree className="h-3.5 w-3.5" /> Interactive Tree Mind Map
          </Badge>
          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            Hover branches or click concepts to track learning
          </span>
        </div>

        {/* Zoom & View Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleZoom(-0.1)}
            title="Zoom Out"
            className="h-7 w-7 p-0"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-xs font-mono px-1 text-muted-foreground min-w-[42px] text-center">
            {Math.round(zoomLevel * 100)}%
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleZoom(0.1)}
            title="Zoom In"
            className="h-7 w-7 p-0"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetZoom}
            title="Reset Zoom"
            className="h-7 px-2 text-xs"
          >
            <RotateCcw className="h-3 w-3 sm:mr-1" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Mind Map"}
            className="h-7 px-2 text-xs"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3 w-3 sm:mr-1" />
                <span className="hidden sm:inline">Exit</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3 w-3 sm:mr-1" />
                <span className="hidden sm:inline">Expand</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Pannable / Scrollable SVG & HTML Mind Map Canvas */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center min-h-[460px] relative select-none">
        <motion.div
          animate={{ scale: zoomLevel }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="origin-center w-full max-w-5xl py-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-11 items-center gap-4 lg:gap-2">
            {/* LEFT SIDE BRANCHES */}
            <div className="lg:col-span-4 flex flex-col gap-6 lg:items-end order-2 lg:order-1">
              {mindMapData.left.map((branch) => (
                <div
                  key={branch.name}
                  onMouseEnter={() => setActiveBranch(branch.name)}
                  onMouseLeave={() => setActiveBranch(null)}
                  className={`w-full max-w-sm rounded-xl border p-3.5 sm:p-4 transition-all duration-300 shadow-xs relative ${
                    activeBranch === branch.name
                      ? "ring-2 ring-primary/40 shadow-md scale-[1.01]"
                      : ""
                  } ${branch.color}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5 pb-1.5 border-b border-border/50">
                    <span className="font-bold text-xs sm:text-sm tracking-tight flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: branch.strokeColor }}
                      />
                      {branch.name}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] px-1.5 py-0 h-4"
                    >
                      {branch.subBranches.reduce(
                        (acc, sb) => acc + sb.items.length,
                        0
                      )}
                      {" "}items
                    </Badge>
                  </div>

                  <div className="space-y-3">
                    {branch.subBranches.map((sub) => (
                      <div key={sub.name} className="space-y-1">
                        <div className="text-[11px] font-semibold text-foreground/80 flex items-center gap-1">
                          <span
                            className="inline-block h-1 w-3 rounded-full"
                            style={{ backgroundColor: branch.strokeColor }}
                          />
                          {sub.name}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pl-3">
                          {sub.items.map((item) => {
                            const isDone = completedItems[item];
                            return (
                              <div
                                key={item}
                                className="flex items-center gap-0.5"
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleItemComplete(item)}
                                  className={`text-[11px] px-2 py-1 rounded-md border text-left transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                                    isDone
                                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 line-through"
                                      : "bg-background/80 hover:bg-background text-foreground/90 hover:border-primary/50 shadow-xs"
                                  }`}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                                  ) : (
                                    <span
                                      className="h-1.5 w-1.5 rounded-full shrink-0 opacity-60"
                                      style={{
                                        backgroundColor: branch.strokeColor,
                                      }}
                                    />
                                  )}
                                  <span>{item}</span>
                                </button>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleBrowseNotes(item);
                                      }}
                                      className="h-5 w-5 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors shrink-0"
                                      aria-label={`Browse notes for ${item}`}
                                    >
                                      <BookOpen className="h-3 w-3" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="top"
                                    className="text-[11px]"
                                  >
                                    Browse notes for "{item}"
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* CENTER ROOT NODE */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center p-2 order-1 lg:order-2">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-amber-500 via-primary to-blue-500 rounded-2xl blur-xs opacity-75 group-hover:opacity-100 transition duration-300" />
                <div className="relative bg-card border-2 border-primary/40 rounded-xl p-4 sm:p-5 text-center shadow-xl max-w-xs mx-auto">
                  <Badge className="bg-hero-gradient text-white text-[10px] uppercase tracking-wider mb-2 font-bold px-2 py-0.5 border-0">
                    Target Role Roadmap
                  </Badge>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-foreground leading-snug">
                    {career.title}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 line-clamp-2">
                    {career.department} · {career.category}
                  </p>
                  <div className="mt-3 pt-2 border-t text-[10px] text-primary font-semibold flex items-center justify-center gap-1">
                    <Sparkles className="h-3 w-3" /> Branching Concept Map
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE BRANCHES */}
            <div className="lg:col-span-4 flex flex-col gap-6 lg:items-start order-3">
              {mindMapData.right.map((branch) => (
                <div
                  key={branch.name}
                  onMouseEnter={() => setActiveBranch(branch.name)}
                  onMouseLeave={() => setActiveBranch(null)}
                  className={`w-full max-w-sm rounded-xl border p-3.5 sm:p-4 transition-all duration-300 shadow-xs relative ${
                    activeBranch === branch.name
                      ? "ring-2 ring-primary/40 shadow-md scale-[1.01]"
                      : ""
                  } ${branch.color}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5 pb-1.5 border-b border-border/50">
                    <span className="font-bold text-xs sm:text-sm tracking-tight flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: branch.strokeColor }}
                      />
                      {branch.name}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] px-1.5 py-0 h-4"
                    >
                      {branch.subBranches.reduce(
                        (acc, sb) => acc + sb.items.length,
                        0
                      )}
                      {" "}items
                    </Badge>
                  </div>

                  <div className="space-y-3">
                    {branch.subBranches.map((sub) => (
                      <div key={sub.name} className="space-y-1">
                        <div className="text-[11px] font-semibold text-foreground/80 flex items-center gap-1">
                          <span
                            className="inline-block h-1 w-3 rounded-full"
                            style={{ backgroundColor: branch.strokeColor }}
                          />
                          {sub.name}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pl-3">
                          {sub.items.map((item) => {
                            const isDone = completedItems[item];
                            return (
                              <div
                                key={item}
                                className="flex items-center gap-0.5"
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleItemComplete(item)}
                                  className={`text-[11px] px-2 py-1 rounded-md border text-left transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                                    isDone
                                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 line-through"
                                      : "bg-background/80 hover:bg-background text-foreground/90 hover:border-primary/50 shadow-xs"
                                  }`}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                                  ) : (
                                    <span
                                      className="h-1.5 w-1.5 rounded-full shrink-0 opacity-60"
                                      style={{
                                        backgroundColor: branch.strokeColor,
                                      }}
                                    />
                                  )}
                                  <span>{item}</span>
                                </button>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleBrowseNotes(item);
                                      }}
                                      className="h-5 w-5 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors shrink-0"
                                      aria-label={`Browse notes for ${item}`}
                                    >
                                      <BookOpen className="h-3 w-3" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="top"
                                    className="text-[11px]"
                                  >
                                    Browse notes for "{item}"
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Footer Instructions / Progress Tracking status */}
      <div className="p-2.5 sm:px-4 border-t bg-muted/20 flex flex-wrap items-center justify-between text-xs text-muted-foreground gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-primary" />
          <span>
            Learned:{" "}
            <strong className="text-foreground">
              {Object.values(completedItems).filter(Boolean).length}
            </strong>{" "}
            topics
          </span>
        </div>
        <div className="text-[11px]">
          Tip: Click any concept to mark as learned · Click the 📖 icon to browse related notes!
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   3. CareerDetailModal
   ========================================================================= */
export const CareerDetailModal = ({ career, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState("roadmap");

  if (!career) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl lg:max-w-5xl w-full h-[92vh] max-h-[92vh] p-0 overflow-hidden flex flex-col gap-0 border rounded-xl shadow-2xl">
        {/* Header with gradient accent */}
        <div className="bg-hero-gradient p-5 sm:p-6 text-primary-foreground shrink-0 relative">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge
              variant="secondary"
              className="bg-white/20 hover:bg-white/30 text-white border-0 text-xs backdrop-blur-sm"
            >
              {career.department}
            </Badge>
            <Badge
              variant="secondary"
              className="bg-white/20 hover:bg-white/30 text-white border-0 text-xs backdrop-blur-sm"
            >
              {career.category}
            </Badge>
            <Badge className="bg-emerald-500/90 text-white border-0 text-xs flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> Demand: {career.demandLevel}
            </Badge>
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-1.5">
            {career.title}
          </DialogTitle>
          <DialogDescription className="text-white/90 text-xs sm:text-sm leading-relaxed max-w-2xl line-clamp-2">
            {career.summary}
          </DialogDescription>

          <div className="mt-3 flex flex-wrap items-center gap-4 pt-2.5 border-t border-white/20 text-xs">
            <div className="flex items-center gap-1.5 font-medium">
              <Briefcase className="h-3.5 w-3.5" /> Average Package:{" "}
              <span className="font-bold text-white text-xs sm:text-sm">
                {career.avgSalary}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate max-w-md">
              <Building2 className="h-3.5 w-3.5 shrink-0" />{" "}
              <span className="truncate">
                Recruiters: {career.topRecruiters.slice(0, 4).join(", ")} + more
              </span>
            </div>
          </div>
        </div>

        {/* Tabs and Scrollable Content */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col min-h-0 w-full overflow-hidden"
        >
          {/* Fixed Tab Navigation Header */}
          <div className="bg-muted/40 border-b p-2 sm:p-3 shrink-0">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger
                value="roadmap"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <ListTree className="h-3.5 w-3.5 hidden sm:inline" /> Course
                Roadmap
              </TabsTrigger>
              <TabsTrigger
                value="skills"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <Sparkles className="h-3.5 w-3.5 hidden sm:inline" /> Skills &
                Tools
              </TabsTrigger>
              <TabsTrigger
                value="projects"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <Lightbulb className="h-3.5 w-3.5 hidden sm:inline" /> Projects &
                Certs
              </TabsTrigger>
              <TabsTrigger
                value="resources"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <ExternalLink className="h-3.5 w-3.5 hidden sm:inline" /> Free
                Resources
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: Course Learning Roadmap */}
          <TabsContent
            value="roadmap"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 min-h-0 focus-visible:outline-none"
          >
            <div className="space-y-4">
              <CourseMindMapRoadmap career={career} />

              {/* Key College Subjects to Master */}
              <div className="rounded-lg border p-4 bg-card/60">
                <h5 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-primary" /> Key College
                  Subjects Connected to this Roadmap
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {career.recommendedCoursesInCollege.map((subject, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs py-1">
                      {subject}
                    </Badge>
                  ))}
                </div>
                <div className="mt-2.5">
                  <Link to="/browse" onClick={onClose}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-primary px-1 hover:bg-primary/10"
                    >
                      Find study notes for these subjects →
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
            <div className="h-6" />
          </TabsContent>

          {/* Tab 2: Skills & Tools */}
          <TabsContent
            value="skills"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 min-h-0 focus-visible:outline-none"
          >
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Primary Technical Skills (Must-Have)
              </h4>
              <div className="flex flex-wrap gap-2">
                {career.primarySkills.map((skill, idx) => (
                  <Badge
                    key={idx}
                    className="bg-primary/15 text-primary border border-primary/20 hover:bg-primary/25 px-2.5 py-1 text-xs"
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Secondary & Good-to-Have Skills
              </h4>
              <div className="flex flex-wrap gap-2">
                {career.secondarySkills.map((skill, idx) => (
                  <Badge key={idx} variant="secondary" className="px-2.5 py-1 text-xs">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Industry Tools & Frameworks
              </h4>
              <div className="flex flex-wrap gap-2">
                {career.toolsAndFrameworks.map((tool, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 rounded-md border bg-card px-2.5 py-1.5 text-xs font-medium"
                  >
                    <Layers className="h-3 w-3 text-primary" /> {tool}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Top Hiring Companies for this Profile
              </h4>
              <div className="flex flex-wrap gap-2">
                {career.topRecruiters.map((company, idx) => (
                  <Badge
                    key={idx}
                    variant="outline"
                    className="px-2.5 py-1 text-xs bg-muted/40"
                  >
                    {company}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="h-6" />
          </TabsContent>

          {/* Tab 3: Projects & Certifications */}
          <TabsContent
            value="projects"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 min-h-0 focus-visible:outline-none"
          >
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Resume-Worthy
                Project Ideas
              </h4>
              <div className="space-y-3">
                {career.projectIdeas.map((project, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border bg-card p-4 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h5 className="font-semibold text-sm text-foreground">
                        {project.title}
                      </h5>
                      <Badge
                        variant="secondary"
                        className={`text-[10px] uppercase shrink-0 ${
                          project.difficulty === "Advanced"
                            ? "bg-red-500/10 text-red-600 dark:text-red-400"
                            : project.difficulty === "Intermediate"
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {project.difficulty}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {project.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-primary" /> Recognized
                Industry Certifications
              </h4>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {career.keyCertifications.map((cert, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border bg-muted/20 p-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="font-medium text-xs text-foreground mb-0.5">
                        {cert.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Issued by: {cert.issuer}
                      </div>
                    </div>
                    {cert.isFree && (
                      <span className="mt-2 inline-block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        ✓ Free / NPTEL Supported
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="h-6" />
          </TabsContent>

          {/* Tab 4: Free Learning Resources */}
          <TabsContent
            value="resources"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 min-h-0 focus-visible:outline-none"
          >
            <div className="rounded-lg border bg-primary/5 p-3 text-xs text-muted-foreground">
              Curated high-quality free roadmaps, video tutorials, and interactive
              repositories to learn without paywalls.
            </div>

            <div className="space-y-2.5">
              {career.freeResources.map((res, idx) => (
                <a
                  key={idx}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border bg-card p-3.5 hover:bg-muted/50 hover:border-primary/50 transition-all group"
                >
                  <div>
                    <div className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                      {res.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Platform: {res.platform}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 group-hover:text-primary shrink-0"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </a>
              ))}
            </div>
            <div className="h-6" />
          </TabsContent>
        </Tabs>

        {/* Modal Footer */}
        <div className="border-t p-3 sm:p-4 flex items-center justify-between bg-card shrink-0">
          <Link to="/browse" onClick={onClose}>
            <Button variant="outline" size="sm" className="text-xs gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> Explore Study Materials
            </Button>
          </Link>
          <Button
            onClick={onClose}
            size="sm"
            className="bg-hero-gradient text-white text-xs"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* =========================================================================
   4. CareerQuizModal
   ========================================================================= */
export const CareerQuizModal = ({ isOpen, onClose, onSelectCareer }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);

  const currentQuestion = CAREER_QUIZ_QUESTIONS[currentStep];

  const handleSelectOption = (optionIndex) => {
    const updated = [...selectedAnswers];
    updated[currentStep] = optionIndex;
    setSelectedAnswers(updated);

    if (currentStep < CAREER_QUIZ_QUESTIONS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setShowResults(true);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setSelectedAnswers([]);
    setShowResults(false);
  };

  const getMatchedCareers = () => {
    if (selectedAnswers.length === 0) {
      return CAREER_PATHS.slice(0, 4).map((c) => ({
        career: c,
        matchPercentage: 85,
      }));
    }

    const scored = CAREER_PATHS.map((career) => {
      let score = 0;
      let maxPossible = 0;

      selectedAnswers.forEach((ansIndex, qIndex) => {
        const q = CAREER_QUIZ_QUESTIONS[qIndex];
        const selectedOpt = q?.options[ansIndex];
        if (!selectedOpt) return;

        maxPossible += 50;
        if (career.category === selectedOpt.suggestedCategory) {
          score += 30;
        }
        if (selectedOpt.suggestedDepartments.includes(career.department)) {
          score += 20;
        } else if (
          career.department === "All Departments" &&
          selectedOpt.suggestedCategory === "Government & Higher Studies"
        ) {
          score += 20;
        }
      });

      const percentage =
        maxPossible > 0
          ? Math.min(98, Math.max(65, Math.round((score / maxPossible) * 100)))
          : 70;

      return {
        career,
        score,
        matchPercentage: score > 0 ? percentage : 50,
      };
    });

    const filtered = scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    const finalResults =
      filtered.length > 0 ? filtered : scored.sort((a, b) => b.score - a.score);

    return finalResults.slice(0, 4);
  };

  const matchedCareers = getMatchedCareers();
  const answeredCount = selectedAnswers.filter((a) => a !== undefined).length;
  const progressPercent = (answeredCount / CAREER_QUIZ_QUESTIONS.length) * 100;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader className="mb-4">
          <div className="inline-flex items-center gap-2 rounded-full border bg-primary/10 px-3 py-1 text-xs text-primary w-fit mb-2">
            <Compass className="h-3.5 w-3.5" /> Career Discovery Wizard
          </div>
          <DialogTitle className="text-2xl font-bold">
            {showResults
              ? "Your Recommended Career Pathways"
              : "Find Your Ideal Engineering Path"}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {showResults
              ? "Based on your technical interests, favorite toolkits, and post-grad aspirations, here are your top matches:"
              : `Question ${currentStep + 1} of ${CAREER_QUIZ_QUESTIONS.length}: Answer 3 quick questions to discover tailored roadmaps.`}
          </DialogDescription>
        </DialogHeader>

        {!showResults ? (
          <div>
            {/* Progress bar and counter */}
            <div className="mb-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Question {currentStep + 1} of {CAREER_QUIZ_QUESTIONS.length}
                </span>
                <span className="text-[11px] font-medium">
                  {answeredCount === 0
                    ? "0% completed"
                    : `${Math.round(progressPercent)}% completed`}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="bg-hero-gradient h-full transition-all duration-300 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Question */}
            <h3 className="font-medium text-base sm:text-lg mb-4 text-foreground">
              {currentQuestion.question}
            </h3>

            {/* Options */}
            <div className="space-y-3">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedAnswers[currentStep] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm"
                        : "border-border bg-card hover:border-primary/50 hover:bg-muted/40"
                    }`}
                  >
                    <div
                      className={`h-6 w-6 rounded-full border flex items-center justify-center shrink-0 mt-0.5 text-xs font-semibold ${
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/30 text-muted-foreground"
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-foreground mb-1">
                        {opt.label}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Navigation Buttons */}
            <div className="mt-6 flex items-center justify-between pt-4 border-t">
              <Button
                variant="ghost"
                size="sm"
                disabled={currentStep === 0}
                onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
              >
                Back
              </Button>
              <div className="text-xs text-muted-foreground">
                {answeredCount} of {CAREER_QUIZ_QUESTIONS.length} answered
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-xl border bg-primary/5 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />
                <span className="text-xs sm:text-sm font-medium">
                  We found{" "}
                  <span className="font-bold text-primary">
                    {matchedCareers.length} top career pathways
                  </span>{" "}
                  matching your profile!
                </span>
              </div>
              <Button
                onClick={handleReset}
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 h-8"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {matchedCareers.map(({ career, matchPercentage }, idx) => (
                <div key={career.id} className="relative group">
                  <div className="absolute top-3 right-3 z-10">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                        idx === 0
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                          : "bg-primary/10 text-primary border border-primary/20"
                      }`}
                    >
                      {idx === 0 ? "🏆 Top Match" : "⭐ Great Fit"} ·{" "}
                      {matchPercentage}%
                    </span>
                  </div>

                  <CareerPathCard
                    career={career}
                    onSelect={(item) => {
                      onClose();
                      onSelectCareer(item);
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="border-t pt-4 flex justify-end">
              <Button
                onClick={onClose}
                size="sm"
                className="bg-hero-gradient text-white text-xs"
              >
                Explore All Pathways
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

/* =========================================================================
   5. BranchInterviewPrepView
   ========================================================================= */
const BRANCHES = [
  { label: "CSE (Core)", value: "Computer Science & Engineering" },
  { label: "CSE (AI & ML)", value: "Computer Science & Engineering (AI & ML)" },
  { label: "CSE (AIDS)", value: "Computer Science & Engineering (AIDS)" },
  {
    label: "CSE (Data Science)",
    value: "Computer Science & Engineering (Data Science)",
  },
  {
    label: "CSE (Cyber Security)",
    value: "Computer Science & Engineering (Cyber Security)",
  },
  {
    label: "CSE (Big Data)",
    value: "Computer Science & Engineering (Big Data Analytics)",
  },
  { label: "ECE", value: "Electronics & Communication" },
  { label: "EEE", value: "Electrical & Electronics" },
  { label: "Mechanical", value: "Mechanical Engineering" },
  { label: "Civil", value: "Civil Engineering" },
];

export const BranchInterviewPrepView = () => {
  const [selectedBranch, setSelectedBranch] = useState(BRANCHES[0].value);
  const prep =
    BRANCH_INTERVIEW_PREP[selectedBranch] ||
    BRANCH_INTERVIEW_PREP["Computer Science & Engineering"];

  return (
    <div className="space-y-8">
      {/* Header with Branch Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <h3 className="text-xl font-bold font-display text-foreground flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-primary" />
            Engineering Campus Placement & Interview Prep
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Technical assessment topics, interview rounds, and frequent questions
            tailored for each branch
          </p>
        </div>

        {/* Branch Buttons */}
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {BRANCHES.map((b) => (
            <Button
              key={b.value}
              size="sm"
              variant={selectedBranch === b.value ? "default" : "outline"}
              onClick={() => setSelectedBranch(b.value)}
              className={`text-xs ${
                selectedBranch === b.value
                  ? "bg-hero-gradient text-white border-transparent shadow-sm"
                  : ""
              }`}
            >
              {b.label}
            </Button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedBranch}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="space-y-8"
        >
          {/* Top Info Banner */}
          <div className="rounded-xl border bg-card p-5 sm:p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="text-xs font-medium border-primary/30 bg-primary/10 text-primary py-1 px-3"
                >
                  <GraduationCap className="h-4 w-4 mr-1.5 text-primary" />
                  {prep.branch}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Official Placement Preparation Blueprint
                </span>
              </div>
            </div>

            {/* Top Recruiters */}
            <div>
              <div className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-primary" />
                Top Campus Recruiters for {prep.shortName}:
              </div>
              <div className="flex flex-wrap gap-2">
                {prep.topRecruiters.map((company, idx) => (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="text-xs py-1 px-3 bg-muted/60 hover:bg-muted font-medium"
                  >
                    {company}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Recruitment Process & Selection Rounds */}
          <div>
            <h4 className="text-base font-bold font-display text-foreground mb-3 flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary" />
              Standard Recruitment Process Stages
            </h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {prep.selectionRounds.map((r, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border bg-card p-4 shadow-card hover:border-primary/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <Badge className="mb-2 bg-primary/15 text-primary border-primary/20 text-[11px] font-semibold">
                      Stage {idx + 1}
                    </Badge>
                    <h5 className="font-semibold text-sm text-foreground mb-1.5">
                      {r.round}
                    </h5>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {r.focus}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Core Topics Checklist */}
          <div>
            <h4 className="text-base font-bold font-display text-foreground mb-3 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Technical Assessment & Core Topics to Revise
            </h4>
            <div className="grid gap-4 md:grid-cols-2">
              {prep.technicalTopics.map((sec, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border bg-card p-5 shadow-card space-y-3"
                >
                  <h5 className="font-bold text-sm text-foreground flex items-center gap-2 border-b pb-2">
                    <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                    {sec.title}
                  </h5>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {sec.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Frequently Asked Technical Interview Questions */}
          <div>
            <h4 className="text-base font-bold font-display text-foreground mb-3 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-amber-500" />
              Frequently Asked Technical Interview Questions
            </h4>
            <div className="space-y-3">
              {prep.frequentQuestions.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border bg-card p-4 sm:p-5 shadow-card hover:border-primary/40 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary mt-0.5">
                      Q{idx + 1}
                    </span>
                    <div className="space-y-1.5 flex-1">
                      <h5 className="font-semibold text-sm text-foreground">
                        {q.question}
                      </h5>
                      <div className="rounded-lg bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-start gap-2">
                        <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-foreground">
                            Key Answer Focus:{" "}
                          </strong>
                          {q.keyFocus}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Portfolio & Project Advice */}
          <div className="rounded-xl border bg-primary/5 border-primary/20 p-5 shadow-card">
            <h4 className="text-sm font-bold text-primary mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Resume & Portfolio Advice for {prep.shortName}
            </h4>
            <ul className="grid gap-2 sm:grid-cols-3 text-xs text-muted-foreground">
              {prep.portfolioAdvice.map((advice, idx) => (
                <li
                  key={idx}
                  className="rounded-lg bg-card border p-3 flex items-start gap-2"
                >
                  <ChevronRight className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>{advice}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Study Hub CTA */}
          <div className="rounded-xl bg-hero-gradient p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-base sm:text-lg mb-1">
                Need Semester Notes & Previous Year Question Papers?
              </h4>
              <p className="text-xs sm:text-sm text-white/90">
                Revise semester-end subjects and mid-exams with verified peer notes
                and question papers.
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link to="/browse">
                <Button
                  variant="secondary"
                  size="sm"
                  className="text-xs bg-white text-primary hover:bg-white/90"
                >
                  <BookOpen className="mr-1.5 h-3.5 w-3.5" /> Notes Hub
                </Button>
              </Link>
              <Link to="/exam-papers">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs border-white/40 text-white hover:bg-white/20"
                >
                  Exam Papers
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
