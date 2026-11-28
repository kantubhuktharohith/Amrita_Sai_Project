import { Code2, Layers, Cpu, BookOpen } from "lucide-react";

export const BASE_COURSES = [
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

const STORAGE_KEY = "campusorbit_custom_courses";
const DELETED_KEY = "campusorbit_deleted_courses";

export const coursesStore = {
  getCourses: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const custom = stored ? JSON.parse(stored) : [];
      const deleted = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");
      
      const activeBase = BASE_COURSES.filter((c) => !deleted.includes(c.id));
      const activeCustom = custom.filter((c) => !deleted.includes(c.id));
      
      return [...activeCustom, ...activeBase];
    } catch {
      return BASE_COURSES;
    }
  },

  addCourse: (course) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const custom = stored ? JSON.parse(stored) : [];
      const newCourse = {
        ...course,
        id: course.id || `custom-course-${Date.now()}`,
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      custom.unshift(newCourse);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
      return newCourse;
    } catch (e) {
      console.error("Failed to add course:", e);
      return null;
    }
  },

  deleteCourse: (id) => {
    try {
      // Add to deleted set
      const deleted = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");
      if (!deleted.includes(id)) {
        deleted.push(id);
        localStorage.setItem(DELETED_KEY, JSON.stringify(deleted));
      }
      // Remove from custom list
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const custom = JSON.parse(stored).filter((c) => c.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
      }
      return true;
    } catch (e) {
      console.error("Failed to delete course:", e);
      return false;
    }
  },
};
