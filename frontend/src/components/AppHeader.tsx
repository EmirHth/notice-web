import { Award, LayoutGrid, LogOut, PlaySquare, Rss } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import ThemeToggle from "./ThemeToggle";
import Logo from "./Logo";

interface Props {
  section: string;
}

const NAV = [
  { to: "/dashboard", label: "News & Notices", icon: Rss },
  { to: "/gallery", label: "Notices Wall", icon: LayoutGrid },
  { to: "/reels", label: "News Reels", icon: PlaySquare },
  { to: "/partners", label: "Partners", icon: Award },
];

export default function AppHeader({ section }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <header className="app-header">
      <div className="brand">
        <Logo size={38} />
        <div>
          <span className="brand-name">Nexa News</span>
          <span className="brand-sub">{section}</span>
        </div>
      </div>

      <nav className="app-nav">
        {NAV.map(({ to, label, icon: Icon }) => (
          <button
            key={to}
            className={pathname === to ? "nav-link active" : "nav-link"}
            onClick={() => navigate(to)}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </nav>

      <div className="header-right">
        <span className="user-chip">
          <span className="dot" /> {user?.email}
        </span>
        <span className="tag role">{user?.role}</span>
        <ThemeToggle />
        <button className="btn ghost small icon-text" onClick={logout}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </header>
  );
}
