import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Search,
  Code2,
  Cpu,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { coursesStore } from "@/lib/coursesStore";

const allCourses = [
  {
    id: "cse-python",
    title: "Python Programming & Scripting",
    dept: "Computer Science & Engineering",
    code: "CS201",
    semester: 3,
    level: "Core Course",
    modules: 5,
    icon: Code2,
    description: "Fundamental and object-oriented Python, file operations, exceptions, standard libraries, and algorithm scripting.",
    topics: ["Syntax & Types", "OOP Architecture", "File I/O", "Data Analysis Modules"],
  },
  {
    id: "cse-dsa",
    title: "Data Structures & Algorithms",
    dept: "Computer Science & Engineering",
    code: "CS202",
    semester: 3,
    level: "Core Course",
    modules: 6,
    icon: Layers,
    description: "Arrays, Linked Lists, Stacks, Queues, Trees, Binary Search Trees, Graphs, Sorting, and Time Complexity Analysis.",
    topics: ["Linear Structures", "Non-linear Trees", "Graph Algorithms", "Dynamic Programming"],
  },
  {
    id: "cse-dbms",
    title: "Database Management Systems",
    dept: "Computer Science & Engineering",
    code: "CS301",
    semester: 5,
    level: "Core Course",
    modules: 5,
    icon: Layers,
    description: "Relational model, SQL querying, normalization, transaction management, indexing, and ACID property handling.",
    topics: ["Entity Relationship", "SQL Mastery", "Normalization (1NF-BCNF)", "Concurrency Control"],
  },
  {
    id: "ece-de",
    title: "Digital Electronics & Logic Design",
    dept: "Electronics & Communication",
    code: "EC201",
    semester: 3,
    level: "Core Course",
    modules: 5,
    icon: Cpu,
    description: "Boolean algebra, combinational circuits, sequential flip-flops, registers, counters, and digital logic synthesis.",
    topics: ["Karnaugh Maps", "Multiplexers & Decoders", "Flip-Flops & Registers", "Finite State Machines"],
  },
  {
    id: "ece-vlsi",
    title: "VLSI Design & Embedded Systems",
    dept: "Electronics & Communication",
    code: "EC302",
    semester: 6,
    level: "Advanced Course",
    modules: 5,
    icon: Cpu,
    description: "CMOS technology, Verilog HDL coding, FPGA architecture, semiconductor fabrication principles, and testing.",
    topics: ["MOSFET Characteristics", "Verilog HDL", "FPGA Flow", "Testing & Verification"],
  },
  {
    id: "eee-circuits",
    title: "Electric Circuit Theory & Networks",
    dept: "Electrical & Electronics",
    code: "EE201",
    semester: 3,
    level: "Core Course",
    modules: 5,
    icon: Cpu,
    description: "Kirchhoff's laws, nodal & mesh analysis, AC network theorems, resonance, Laplace transforms, and two-port networks.",
    topics: ["Mesh & Nodal Analysis", "Thevenin & Norton Theorems", "AC Power & Phasors", "Two-Port Networks"],
  },
  {
    id: "mech-thermo",
    title: "Applied Thermodynamics & Fluid Flow",
    dept: "Mechanical Engineering",
    code: "ME202",
    semester: 4,
    level: "Core Course",
    modules: 5,
    icon: Layers,
    description: "First & Second Laws, Otto & Diesel cycles, Rankine cycles, steam turbines, heat transfer, and refrigeration cycles.",
    topics: ["Laws of Thermodynamics", "Air Standard Cycles", "Steam Generators", "Heat Transfer Principles"],
  },
  {
    id: "civil-som",
    title: "Strength of Materials & Structural Design",
    dept: "Civil Engineering",
    code: "CE201",
    semester: 3,
    level: "Core Course",
    modules: 5,
    icon: Layers,
    description: "Stress & strain, bending moments, shear force diagrams, deflection of beams, columns, and torsion analysis.",
    topics: ["Stress-Strain Curves", "Shear Force & Bending Moment", "Deflection Theorems", "Column Buckling"],
  },
];

const departments = [
  "All Departments",
  "Computer Science & Engineering",
  "Electronics & Communication",
  "Electrical & Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
];

const CoursesPage = () => {
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [search, setSearch] = useState("");
  const allCourses = useMemo(() => coursesStore.getCourses(), []);

  const filteredCourses = allCourses.filter((course) => {
    const matchesDept =
      selectedDept === "All Departments" || course.dept === selectedDept;
    const matchesSearch =
      search === "" ||
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.code.toLowerCase().includes(search.toLowerCase()) ||
      course.dept.toLowerCase().includes(search.toLowerCase());
    return matchesDept && matchesSearch;
  });

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* ================= HERO ================= */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-xs relative overflow-hidden"
      >
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Academic Curricula & Skill Courses</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Semester Courses & Study Modules
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Explore syllabus-mapped subjects, lecture notes, question banks, and learning resources across all engineering departments.
          </p>
        </div>
      </motion.div>

      {/* ================= FILTERS & SEARCH ================= */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Department Pills */}
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedDept === dept
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {dept === "All Departments" ? "All Courses" : dept.replace("Engineering", "Eng.")}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search course title or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs bg-card"
          />
        </div>
      </div>

      {/* ================= COURSE CARDS GRID ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCourses.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.04 }}
            className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-emerald-300 transition-all duration-200"
          >
            <div className="space-y-3">
              {/* Badge & Code */}
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 px-2 py-0.5 rounded-md">
                  Sem {c.semester} • {c.code}
                </span>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {c.modules} Modules
                </span>
              </div>

              {/* Title & Description */}
              <div>
                <h3 className="font-display text-base font-bold text-foreground leading-tight">
                  {c.title}
                </h3>
                <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                  {c.dept}
                </p>
                <p className="text-xs text-muted-foreground/90 mt-2 leading-relaxed">
                  {c.description}
                </p>
              </div>

              {/* Topics chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {c.topics.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[10px] text-muted-foreground font-medium"
                  >
                    <CheckCircle2 className="h-2.5 w-2.5 text-primary" />
                    <span>{t}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-5 mt-4 border-t border-border/60 flex items-center justify-between gap-2">
              <Link
                to={`/browse?search=${encodeURIComponent(c.title.split(" ")[0])}`}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <span>Study Notes</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
              <Link
                to={`/exam-papers?search=${encodeURIComponent(c.title.split(" ")[0])}`}
                className="text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Past Papers
              </Link>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredCourses.length === 0 && (
        <div className="py-12 text-center text-muted-foreground text-sm">
          No courses found matching &quot;{search}&quot;. Try adjusting your search term.
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
