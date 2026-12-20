import { memo } from "react";
import { Search } from "lucide-react";

const SearchBar = ({ value, onChange, placeholder = "Search by subject, title, or keyword..." }) => {
    return (<div className="relative">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="flex h-11 w-full rounded-md border border-input bg-card pl-10 pr-3 py-2 text-sm placeholder:text-muted-foreground transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"/>
    </div>);
};
export default memo(SearchBar);
