import { memo } from "react";
import { DEPARTMENTS, SEMESTERS, YEARS } from "@/data/academicConstants";
const FilterPanel = ({ department, semester, subject, subjects = [], year, onDepartmentChange, onSemesterChange, onSubjectChange, onYearChange, showSubject = false, showYear = true }) => {
    return (<div className="flex flex-wrap gap-3">
      <select
        aria-label="Filter by branch"
        value={department}
        onChange={(e) => onDepartmentChange(e.target.value)}
        className="flex h-10 rounded-md border border-input px-3 py-2 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 w-full min-w-[140px] sm:w-[200px] bg-card"
      >
        <option value="all">All Branches</option>
        {DEPARTMENTS.map((d) => (<option key={d} value={d}>{d}</option>))}
      </select>

      <select
        aria-label="Filter by semester"
        value={semester}
        onChange={(e) => onSemesterChange(e.target.value)}
        className="flex h-10 rounded-md border border-input px-3 py-2 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 w-full min-w-[120px] sm:w-[140px] bg-card"
      >
        <option value="all">All Semesters</option>
        {SEMESTERS.map((s) => (<option key={s} value={String(s)}>Semester {s}</option>))}
      </select>

      {showSubject && (
        <select
          aria-label="Filter by subject"
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
          className="flex h-10 rounded-md border border-input px-3 py-2 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 w-full min-w-[140px] sm:w-[180px] bg-card"
        >
          <option value="all">All Subjects</option>
          {subjects.map((sub) => (<option key={sub} value={sub}>{sub}</option>))}
        </select>
      )}

      {showYear && (
        <select
          aria-label="Filter by year"
          value={year}
          onChange={(e) => onYearChange(e.target.value)}
          className="flex h-10 rounded-md border border-input px-3 py-2 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 w-full min-w-[100px] sm:w-[120px] bg-card"
        >
          <option value="all">All Years</option>
          {YEARS.map((y) => (<option key={y} value={String(y)}>Year {y}</option>))}
        </select>
      )}
    </div>);
};
export default memo(FilterPanel);
