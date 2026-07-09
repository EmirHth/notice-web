import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { AnnouncementApi, NewsApi } from "../api/events";
import type { EventResponse } from "../types";
import ThemeToggle from "./ThemeToggle";
import Logo from "./Logo";

const LINKS = [
  { to: "/dashboard", label: "News & Notices" },
  { to: "/gallery", label: "Notices Wall" },
  { to: "/reels", label: "News Reels" },
  { to: "/impact", label: "Impact" },
];

/** Fallback headlines shown in the ticker until real content loads. */
const MARQUEE = [
  "Breaking news and announcements, refreshed all day",
  "Your headlines, curated every morning",
  "Never miss an important notice",
  "Clarity over noise — that's Nexa News",
];

/** One clickable item in the live headline ticker. */
type Ticker = { title: string; type: "NEWS" | "ANNOUNCEMENT"; key: string };

interface Props {
  /** True on pages with a dark full-bleed hero: the bar is transparent at the
   *  top and turns solid on scroll. Elsewhere it is solid from the start. */
  overHero?: boolean;
}

/**
 * Site-wide header modeled on the reference candle site: a dark marquee strip
 * above a fixed navbar (logo · centered uppercase nav · account actions) that is
 * transparent over a hero and fades to a solid, shadowed bar on scroll.
 */
export default function SiteHeader({ overHero = false }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [ticker, setTicker] = useState<Ticker[]>([]);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Pull the latest news + notices for the clickable headline ticker.
  useEffect(() => {
    Promise.all([
      NewsApi.list().catch(() => [] as EventResponse[]),
      AnnouncementApi.list().catch(() => [] as EventResponse[]),
    ]).then(([n, a]) => {
      const items = [...n, ...a]
        .sort((x, y) => y.id - x.id)
        .slice(0, 10)
        .map((e) => ({ title: e.title, type: e.type, key: String(e.slug ?? e.id) }));
      setTicker(items);
    });
  }, []);

  // Clicking a headline jumps to its detail: news pages navigate to the article,
  // announcements deep-link into the dashboard modal via ?open=<slug|id>.
  const openTicker = (t: Ticker) => {
    if (t.type === "NEWS") navigate(`/news/${t.key}`);
    else navigate(`/dashboard?open=${encodeURIComponent(t.key)}`);
  };

  // Green at the top of every page; fades to a white bar once you scroll.
  const solid = scrolled || open;
  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      <header className={`site-header${solid ? " site-header--white" : ""}`}>
        <div className="site-marquee">
          <span className="site-marquee-live">
            <span className="site-live-pip" /> Live
          </span>
          <div className="site-marquee-viewport">
            <div className="site-marquee-track">
              {Array.from({ length: 4 }).map((_, copy) => (
                <div className="site-marquee-seg" key={copy}>
                  {ticker.length > 0
                    ? ticker.map((t, i) => (
                        <button
                          key={i}
                          className="site-marquee-item"
                          onClick={() => openTicker(t)}
                          tabIndex={copy === 0 ? 0 : -1}
                          title={t.title}
                        >
                          <span className={`site-marquee-kind ${t.type === "NEWS" ? "news" : "ann"}`}>
                            {t.type === "NEWS" ? "News" : "Notice"}
                          </span>
                          {t.title}
                          <span className="site-marquee-sep">•</span>
                        </button>
                      ))
                    : MARQUEE.map((m, i) => (
                        <span key={i}>
                          {m}
                          <span className="site-marquee-sep">•</span>
                        </span>
                      ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="navbar">
          <div className="navbar__container">
            <button
              className="navbar__hamburger"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>

            <button className="navbar__logo" onClick={() => go("/impact")}>
              <Logo size={30} />
              <span className="navbar__logo-text">Nexa News</span>
            </button>

            <nav className="navbar__primary">
              <ul className="navbar__nav-list">
                {LINKS.map((l) => (
                  <li className="navbar__nav-item" key={l.to}>
                    <button
                      className={pathname === l.to ? "navbar__nav-link active" : "navbar__nav-link"}
                      onClick={() => go(l.to)}
                    >
                      {l.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="navbar__secondary">
              <ThemeToggle />
              <button className="navbar__icon-btn" onClick={logout} aria-label="Sign out" title="Sign out">
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile dropdown */}
        <div className={`navbar__mobile${open ? " open" : ""}`}>
          {LINKS.map((l) => (
            <button
              key={l.to}
              className={pathname === l.to ? "navbar__mobile-link active" : "navbar__mobile-link"}
              onClick={() => go(l.to)}
            >
              {l.label}
            </button>
          ))}
          <button className="navbar__mobile-link" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      {!overHero && <div className="site-header-spacer" />}
    </>
  );
}
