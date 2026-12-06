import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
const SearchBar = ({ value, onChange, placeholder = "Search by subject, title, or keyword..." }) => {
    return (<div className="relative">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="pl-10 h-11 bg-card"/>
    </div>);
};
export default SearchBar;
