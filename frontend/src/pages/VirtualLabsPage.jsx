import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  MonitorPlay,
  Cpu,
  CircuitBoard,
  Atom,
  FlaskRound,
  Binary,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";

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

const VIRTUAL_LABS = [
  {
    id: "moe-vlab",
    tag: "IIT / MOE",
    title: "Virtual Labs (IIT & MoE)",
    desc: "Official Ministry of Education & IIT remote-access engineering labs across CSE, ECE, EEE, Mechanical, and Civil.",
    level: "All Departments",
    topics: ["CSE", "ECE / EEE", "Mechanical", "Civil", "Remote Experiments"],
    labUrl: "https://www.vlab.co.in/",
    labLabel: "Open Virtual Labs",
    icon: MonitorPlay,
    Illustration: VlabIllustration,
    tileClass:
      "bg-blue-50/90 border-blue-100/90 hover:border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/40 dark:hover:border-blue-700/60",
  },
  {
    id: "electronics-circuits",
    tag: "CIRCUITS",
    title: "Electronics & Circuits Lab",
    desc: "Design and simulate analog & digital circuits, op-amps, filters, and oscilloscopes in real time.",
    level: "Beginner – Advanced",
    topics: ["Analog Circuits", "Op-Amps", "RLC", "Oscilloscope", "AC / DC"],
    labUrl: "https://www.falstad.com/circuit/",
    labLabel: "Open CircuitJS Simulator",
    icon: CircuitBoard,
    Illustration: CircuitsIllustration,
    tileClass:
      "bg-emerald-50/90 border-emerald-100/90 hover:border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:hover:border-emerald-700/60",
  },
  {
    id: "iot-embedded",
    tag: "IOT & MCU",
    title: "IoT & Embedded Systems",
    desc: "Simulate Arduino, ESP32, Raspberry Pi Pico, sensors, LCDs, and serial monitors right in the browser.",
    level: "Beginner – Intermediate",
    topics: ["Arduino", "ESP32", "Sensors", "PWM & I2C", "MicroPython"],
    labUrl: "https://wokwi.com/",
    labLabel: "Open Wokwi Simulator",
    icon: Cpu,
    Illustration: IotIllustration,
    tileClass:
      "bg-amber-50/90 border-amber-100/90 hover:border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/40 dark:hover:border-amber-700/60",
  },
  {
    id: "digital-logic",
    tag: "DIGITAL LOGIC",
    title: "Digital Logic & COA Lab",
    desc: "Build logic gates, adders, flip-flops, multiplexers, registers, and CPU datapaths interactively.",
    level: "Beginner – Intermediate",
    topics: ["Logic Gates", "Flip-Flops", "Counters", "MUX", "CPU Design"],
    labUrl: "https://circuitverse.org/simulator",
    labLabel: "Open CircuitVerse",
    icon: Binary,
    Illustration: LogicIllustration,
    tileClass:
      "bg-violet-50/90 border-violet-100/90 hover:border-violet-200 dark:bg-violet-950/30 dark:border-violet-800/40 dark:hover:border-violet-700/60",
  },
  {
    id: "physics-sims",
    tag: "PHYSICS",
    title: "Physics & Mechanics Sims",
    desc: "Interactive wave optics, electromagnetism, kinematics, circuits, and quantum physics simulations.",
    level: "First Year – B.Tech",
    topics: ["Optics", "Electromagnetism", "Mechanics", "Waves", "Quantum"],
    labUrl: "https://phet.colorado.edu/en/simulations/filter?subjects=physics",
    labLabel: "Open PhET Physics",
    icon: Atom,
    Illustration: PhysicsIllustration,
    tileClass:
      "bg-rose-50/90 border-rose-100/90 hover:border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/40 dark:hover:border-rose-700/60",
  },
  {
    id: "chemistry-lab",
    tag: "CHEMISTRY",
    title: "Chemistry & Materials Lab",
    desc: "Virtual acid-base titrations, molecular geometry, reaction kinetics, and spectroscopy experiments.",
    level: "First Year – B.Tech",
    topics: ["Titration", "Molecules", "Thermodynamics", "pH Scale", "Kinetics"],
    labUrl: "https://phet.colorado.edu/en/simulations/filter?subjects=chemistry",
    labLabel: "Open PhET Chemistry",
    icon: FlaskRound,
    Illustration: ChemistryIllustration,
    tileClass:
      "bg-teal-50/90 border-teal-100/90 hover:border-teal-200 dark:bg-teal-950/30 dark:border-teal-800/40 dark:hover:border-teal-700/60",
  },
];

const VirtualLabsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLab = searchParams.get("lab") || "all";
  const [selectedLabId, setSelectedLabId] = useState(
    VIRTUAL_LABS.some((l) => l.id === initialLab) ? initialLab : "all"
  );

  useEffect(() => {
    const urlLab = searchParams.get("lab") || "all";
    if (urlLab === "all" || VIRTUAL_LABS.some((l) => l.id === urlLab)) {
      setSelectedLabId(urlLab);
    }
  }, [searchParams]);

  const handleSelectLab = (labId) => {
    setSelectedLabId(labId);
    if (labId === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ lab: labId });
    }
  };

  const activeLab = VIRTUAL_LABS.find((l) => l.id === selectedLabId);
  const ActiveIcon = activeLab?.icon || MonitorPlay;

  return (
    <div className="bg-background">
      {selectedLabId === "all" || !activeLab ? (
        <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <div className="mb-7">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              Virtual Labs
            </h1>
            <div className="mt-1.5 h-1 w-10 rounded-full bg-indigo-600 dark:bg-indigo-400" />
            <p className="mt-3 text-sm sm:text-base text-muted-foreground">
              Run interactive engineering simulations, virtual circuits, IoT boards, and science experiments online.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {VIRTUAL_LABS.map(({ id, tag, title, desc, Illustration, tileClass }) => (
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
                Virtual Labs — {activeLab.title}
              </h1>
            </div>
          </div>

          <div className="container mx-auto max-w-4xl px-4 py-6 space-y-6">
            <div>
              <button
                type="button"
                onClick={() => handleSelectLab("all")}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 gap-1.5 text-muted-foreground hover:text-foreground -ml-2"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Virtual Labs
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
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-transparent bg-secondary text-secondary-foreground">{activeLab.tag}</span>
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
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-11 rounded-md px-8 gap-2"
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

export default VirtualLabsPage;
