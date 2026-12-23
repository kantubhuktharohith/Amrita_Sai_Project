import {
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

const VlabIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <rect x="8" y="10" width="32" height="22" rx="3" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2" />
    <path d="M18 38h12M24 32v6" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M15 24l4-5 4 3 6-7 4 5" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CircuitsIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <rect x="14" y="14" width="20" height="20" rx="3" fill="#D1FAE5" stroke="#047857" strokeWidth="2" />
    <circle cx="24" cy="24" r="4" fill="#10B981" />
    <path
      d="M8 20h6M8 28h6M34 20h6M34 28h6M20 8v6M28 8v6M20 34v6M28 34v6"
      stroke="#059669"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const IotIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <rect x="13" y="18" width="22" height="20" rx="3" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
    <path d="M18 14a8.5 8.5 0 0 1 12 0M14 10a14 14 0 0 1 20 0" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
    <circle cx="20" cy="28" r="2.5" fill="#F59E0B" />
    <circle cx="28" cy="28" r="2.5" fill="#F59E0B" />
  </svg>
);

const LogicIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M14 14h10a10 10 0 0 1 0 20H14V14Z"
      fill="#EDE9FE"
      stroke="#6D28D9"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M8 19h6M8 29h6M34 24h6" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const PhysicsIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <ellipse cx="24" cy="24" rx="16" ry="7" transform="rotate(30 24 24)" stroke="#BE123C" strokeWidth="1.8" fill="#FFE4E6" fillOpacity="0.4" />
    <ellipse cx="24" cy="24" rx="16" ry="7" transform="rotate(-30 24 24)" stroke="#E11D48" strokeWidth="1.8" />
    <circle cx="24" cy="24" r="3.2" fill="#9F1239" />
  </svg>
);

const ChemistryIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M19 10h10M21 10v9l-8 15a3 3 0 0 0 2.6 4.5h16.8A3 3 0 0 0 35 34l-8-15v-9"
      fill="#CCFBF1"
      stroke="#0F766E"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path d="M16 30h16" stroke="#14B8A6" strokeWidth="2" />
  </svg>
);

// Paste your external lab source links in each `labUrl` field below.
// When `labUrl` is set, clicking the card redirects directly to that external URL.
const VIRTUAL_LABS = [
  {
    id: "moe-vlab",
    tag: "IIT / MOE",
    title: "Computer Science and Engineering Lab",
    desc: "Official Ministry of Education & IIT remote-access engineering labs across CSE.",
    labUrl: "https://www.vlab.co.in/broad-area-computer-science-and-engineering",
    Illustration: VlabIllustration,
    tileClass:
      "bg-blue-50/90 border-blue-100/90 hover:border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/40 dark:hover:border-blue-700/60",
  },
  {
    id: "electronics-circuits",
    tag: "CIRCUITS",
    title: "Electronics & Circuits Lab",
    desc: "Design and simulate analog & digital circuits, op-amps, filters, and oscilloscopes in real time.",
    labUrl: "https://www.vlab.co.in/broad-area-electrical-engineering",
    Illustration: CircuitsIllustration,
    tileClass:
      "bg-emerald-50/90 border-emerald-100/90 hover:border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:hover:border-emerald-700/60",
  },
  {
    id: "iot-embedded",
    tag: "IOT & MCU",
    title: "IoT & Embedded Systems",
    desc: "Simulate Arduino, ESP32, Raspberry Pi Pico, sensors, LCDs, and serial monitors right in the browser.",
    labUrl: "https://www.vlab.co.in/broad-area-electronics-and-communications",
    Illustration: IotIllustration,
    tileClass:
      "bg-amber-50/90 border-amber-100/90 hover:border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/40 dark:hover:border-amber-700/60",
  },
  {
    id: "Practical Connections",
    tag: "DIGITAL ASSEMBLING",
    title: "Mechanical Simulation Lab",
    desc: "design, analyze, manufacture, and maintain mechanical systems—ranging from tiny sensors and medical devices to engines, robots, and aircraft.",
    labUrl: "https://www.vlab.co.in/broad-area-mechanical-engineering",
    Illustration: LogicIllustration,
    tileClass:
      "bg-violet-50/90 border-violet-100/90 hover:border-violet-200 dark:bg-violet-950/30 dark:border-violet-800/40 dark:hover:border-violet-700/60",
  },
  {
    id: "physics-sims",
    tag: "PHYSICS",
    title: "Physics & Mechanics Sims",
    desc: "Interactive wave optics, electromagnetism, kinematics, circuits, and quantum physics simulations.",
    labUrl: "https://www.vlab.co.in/broad-area-physical-sciences",
    Illustration: PhysicsIllustration,
    tileClass:
      "bg-rose-50/90 border-rose-100/90 hover:border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/40 dark:hover:border-rose-700/60",
  },
  {
    id: "chemistry-lab",
    tag: "CHEMISTRY",
    title: "Chemistry & Materials Lab",
    desc: "Virtual acid-base titrations, molecular geometry, reaction kinetics, and spectroscopy experiments.",
    labUrl: "https://www.vlab.co.in/broad-area-chemical-sciences",
    Illustration: ChemistryIllustration,
    tileClass:
      "bg-teal-50/90 border-teal-100/90 hover:border-teal-200 dark:bg-teal-950/30 dark:border-teal-800/40 dark:hover:border-teal-700/60",
  },
];

const VirtualLabsPage = () => {
  return (
    <div className="bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
        <div className="mb-7">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Virtual Labs
          </h1>
          <div className="mt-1.5 h-1 w-10 rounded-full bg-indigo-600 dark:bg-indigo-400" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {VIRTUAL_LABS.map(({ id, tag, title, desc, labUrl, Illustration, tileClass }) => {
            const cardContent = (
              <>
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
                  {labUrl ? (
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
              </>
            );

            const cardClass = `group flex items-center gap-4 sm:gap-5 rounded-2xl border p-5 sm:p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tileClass}`;

            return labUrl ? (
              <a
                key={id}
                href={labUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cardClass}
              >
                {cardContent}
              </a>
            ) : (
              <button
                key={id}
                type="button"
                onClick={() => toast.info(`External link for "${title}" has not been added yet.`)}
                className={cardClass}
              >
                {cardContent}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default VirtualLabsPage;
