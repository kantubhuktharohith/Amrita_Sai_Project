import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { User, LogOut, Shield, FolderUp, Upload } from "lucide-react";

const UserAccountMenu = ({ user, isAdmin, signOut }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const getUserInitial = () => {
    if (!user) return "U";
    if (user.name) return user.name.charAt(0).toUpperCase();
    if (user.email) return user.email.charAt(0).toUpperCase();
    return "R";
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary border border-primary/30 font-bold text-sm shadow-xs transition hover:ring-2 hover:ring-primary/20 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        title={user.email || "Account"}
        aria-label="Open account menu"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span aria-hidden="true">{getUserInitial()}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-52 origin-top-right rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md z-50"
        >
          <div className="px-3 py-2 border-b border-border/50">
            <p className="text-xs font-semibold text-foreground truncate">
              {user.email}
            </p>
            <p className="text-[10px] text-muted-foreground">Student Account</p>
          </div>

          <Link
            to="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer"
          >
            <User className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Profile</span>
          </Link>

          {isAdmin && (
            <>
              <Link
                to="/upload"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer"
              >
                <Upload className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>Upload Notes</span>
              </Link>

              <Link
                to="/my-uploads"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer"
              >
                <FolderUp className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>My Uploads</span>
              </Link>

              <div className="-mx-1 my-1 h-px bg-muted" />
              <Link
                to="/admin"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent cursor-pointer text-primary font-medium"
              >
                <Shield className="mr-2 h-4 w-4 text-primary" />
                <span>Admin Panel</span>
              </Link>
            </>
          )}

          <div className="-mx-1 my-1 h-px bg-muted" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
            className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent cursor-pointer text-destructive focus:text-destructive"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default UserAccountMenu;
