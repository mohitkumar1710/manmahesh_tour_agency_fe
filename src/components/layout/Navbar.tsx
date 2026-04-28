import { Receipt, LogOut } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const linkBase = "px-4 py-2 rounded-md text-sm font-medium transition-colors";
const linkInactive = "text-muted-foreground hover:text-foreground hover:bg-secondary";
const linkActive = "bg-primary/10 text-primary font-semibold";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white border-b border-border shadow-sm">
      <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">

        {/* Business Name */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary text-primary-foreground grid place-items-center shrink-0">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold text-sm leading-tight text-foreground">
              Manmahesh Tour 'N' Travels
            </p>
            <p className="text-xs text-muted-foreground leading-tight">
              Approved by H.P. Tourism Deptt.
            </p>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex items-center gap-1">
          <NavLink to="/" end
            className={({ isActive }) => `${linkBase} ${isActive ? linkActive : linkInactive}`}>
            Dashboard
          </NavLink>
          <NavLink to="/new-bill"
            className={({ isActive }) => `${linkBase} ${isActive ? linkActive : linkInactive}`}>
            New Bill
          </NavLink>
          <NavLink to="/bills"
            className={({ isActive }) => `${linkBase} ${isActive ? linkActive : linkInactive}`}>
            Bill History
          </NavLink>
        </nav>

        {/* User + Logout */}
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {user?.businessName || user?.username || "Account"}
          </span>
          <button onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-foreground hover:bg-secondary transition-colors border border-border">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>

      </div>
    </header>
  );
}