import { Link } from "react-router-dom";
import { User, LogOut, Shield, FolderUp, Upload } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const UserAccountMenu = ({ user, isAdmin, signOut }) => {
  const getUserInitial = () => {
    if (!user) return "U";
    if (user.name) return user.name.charAt(0).toUpperCase();
    if (user.email) return user.email.charAt(0).toUpperCase();
    return "R";
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary border border-primary/30 font-bold text-sm shadow-xs transition hover:ring-2 hover:ring-primary/20 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          title={user.email || "Account"}
          aria-label="Open account menu"
        >
          {getUserInitial()}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <div className="px-3 py-2 border-b border-border/50">
          <p className="text-xs font-semibold text-foreground truncate">
            {user.email}
          </p>
          <p className="text-[10px] text-muted-foreground">Student Account</p>
        </div>

        <DropdownMenuItem asChild>
          <Link to="/profile" className="cursor-pointer">
            <User className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>

        {isAdmin && (
          <>
            <DropdownMenuItem asChild>
              <Link to="/upload" className="cursor-pointer">
                <Upload className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>Upload Notes</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link to="/my-uploads" className="cursor-pointer">
                <FolderUp className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>My Uploads</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/admin" className="cursor-pointer text-primary font-medium">
                <Shield className="mr-2 h-4 w-4 text-primary" />
                <span>Admin Panel</span>
              </Link>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={signOut}
          className="cursor-pointer text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserAccountMenu;
