import { ReactNode, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CalendarDays,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  LayoutGrid,
  MapPin,
  Megaphone,
  Newspaper,
  Play,
  PlaySquare,
  Search,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import { AnnouncementApi, NewsApi } from "../api/events";
import type { EventResponse } from "../types";
import { imageUrl } from "../api/client";
import SiteHeader from "../components/SiteHeader";
import CountUp from "../components/CountUp";
import Pager, { pageSlice, pageCount } from "../components/Pager";

const PAGE_SIZE = 8;

type Filter = "all" | "news" | "announcements";

/** Ensure a user-entered link is absolute so it opens as a real external page. */
function toUrl(link: string): string {
  return /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`;
}

/** Prefer the readable slug for the news URL, falling back to the numeric id. */
function newsPath(e: EventResponse): string {
  return `/news/${e.slug ?? e.id}`;
}

/** Rough reading-time estimate in minutes from the body text. */
function readTime(text: string | null): number {
  const words = text?.trim().split(/\s+/).filter(Boolean).length ?? 0;
  return Math.max(1, Math.ceil(words / 180));
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/** Split a date into a { day, mon } pair for the calendar-style notice tile. */
function dateTile(value: string | null): { day: string; mon: string } | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return {
    day: String(d.getDate()).padStart(2, "0"),
    mon: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
  };
}

/** Derive a validity status from the expiry date. */
function status(validUntil: string | null): { label: string; kind: string } | null {
  if (!validUntil) return null;
  const end = new Date(validUntil);
  if (Number.isNaN(end.getTime())) return null;
  const now = new Date();
  const days = Math.ceil((end.getTime() - now.getTime()) / 86_400_000);
  if (days < 0) return { label: "Expired", kind: "expired" };
  if (days <= 7) return { label: days === 0 ? "Ends today" : `${days}d left`, kind: "warn" };
  return { label: "Active", kind: "ok" };
}

function match(e: EventResponse, q: string): boolean {
  if (!q) return true;
  const hay = `${e.title} ${e.content ?? ""} ${e.location ?? ""}`.toLowerCase();
  return hay.includes(q.toLowerCase());
}

export default function DashboardPage() {
  const [news, setNews] = useState<EventResponse[]>([]);
  const [announcements, setAnnouncements] = useState<EventResponse[]>([]);
  const [selected, setSelected] = useState<EventResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [newsPage, setNewsPage] = useState(1);
  const [annPage, setAnnPage] = useState(1);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      NewsApi.list().catch(() => []),
      AnnouncementApi.list().catch(() => []),
    ]).then(([n, a]) => {
      setNews(n);
      setAnnouncements(a);
      setLoading(false);
    });
  }, []);

  // Deep-link: other pages navigate here with ?open=<slug|id> to reveal an item.
  useEffect(() => {
    const key = params.get("open");
    if (!key) return;
    const found = [...news, ...announcements].find(
      (e) => e.slug === key || String(e.id) === key
    );
    if (found) setSelected(found);
  }, [params, news, announcements]);

  // Reset to the first page whenever the search, filter or place changes.
  useEffect(() => {
    setNewsPage(1);
    setAnnPage(1);
  }, [query, filter, place]);

  // Lock body scroll while the detail modal is open.
  useEffect(() => {
    document.body.style.overflow = selected ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selected]);

  const closeModal = () => {
    setSelected(null);
    if (params.get("open")) setParams({}, { replace: true });
  };

  // Distinct, sorted locations across everything — powers the place chips.
  const places = useMemo(() => {
    const set = new Set<string>();
    [...news, ...announcements].forEach((e) => {
      const loc = e.location?.trim();
      if (loc) set.add(loc);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [news, announcements]);

  const placeOk = (e: EventResponse) => !place || (e.location ?? "").trim() === place;

  const shownNews = useMemo(
    () => news.filter((n) => match(n, query) && placeOk(n)),
    [news, query, place]
  );
  const shownAnn = useMemo(
    () => announcements.filter((a) => match(a, query) && placeOk(a)),
    [announcements, query, place]
  );

  // Headline stats for the animated band (independent of the active filter).
  const activeCount = useMemo(
    () =>
      [...news, ...announcements].filter((e) => {
        const s = status(e.validUntil);
        return !s || s.kind !== "expired";
      }).length,
    [news, announcements]
  );

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const showNews = filter === "all" || filter === "news";
  const showAnn = filter === "all" || filter === "announcements";

  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  // The single front-page lead: prefer top news, else top announcement.
  const heroIsNews = showNews && shownNews.length > 0 && newsPage === 1 && annPage === 1;
  const heroIsAnn = !heroIsNews && showAnn && shownAnn.length > 0 && annPage === 1;
  const hero = heroIsNews ? shownNews[0] : heroIsAnn ? shownAnn[0] : null;

  const newsList = heroIsNews ? shownNews.slice(1) : shownNews;
  const annList = heroIsAnn ? shownAnn.slice(1) : shownAnn;

  const newsPageCount = pageCount(newsList.length, PAGE_SIZE);
  const annPageCount = pageCount(annList.length, PAGE_SIZE);
  const pagedNews = pageSlice(newsList, Math.min(newsPage, newsPageCount), PAGE_SIZE);
  const pagedAnn = pageSlice(annList, Math.min(annPage, annPageCount), PAGE_SIZE);

  const openHero = () => {
    if (!hero) return;
    if (hero.type === "NEWS") navigate(newsPath(hero));
    else setSelected(hero);
  };

  return (
    <>
      <SiteHeader />
      <div className="nx-wire">
        {/* ============ CINEMATIC FRONT-PAGE LEAD ============ */}
        {!loading && hero && (
          <motion.section
            className="nx-hero"
            onClick={openHero}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          >
            <div className="nx-hero-media">
              {hero.image ? (
                <motion.img
                  src={imageUrl(hero.image)}
                  alt={hero.title}
                  initial={{ scale: 1.08 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
                />
              ) : (
                <div className={`nx-hero-fallback ${hero.type === "NEWS" ? "news" : "ann"}`}>
                  {hero.type === "NEWS" ? <Newspaper size={90} /> : <Megaphone size={90} />}
                </div>
              )}
            </div>
            <div className="nx-hero-shade" />
            <motion.div
              className="nx-hero-content"
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="nx-hero-kicker">
                <span className="nx-live-dot" /> {today} · Front page
              </span>
              <span className={`nx-hero-tag ${hero.type === "NEWS" ? "news" : "ann"}`}>
                {hero.type === "NEWS" ? "Featured story" : "Featured notice"}
              </span>
              <h1>{hero.title}</h1>
              {hero.content && <p>{hero.content}</p>}
              <div className="nx-hero-meta">
                <span>
                  <CalendarDays size={14} /> {formatDate(hero.validUntil) ?? "No expiry"}
                </span>
                {hero.type === "NEWS" && (
                  <span>
                    <Clock size={14} /> {readTime(hero.content)} min read
                  </span>
                )}
                {hero.location && (
                  <span>
                    <MapPin size={14} /> {hero.location}
                  </span>
                )}
              </div>
              <span className="nx-hero-cta">
                {hero.type === "NEWS" ? "Read the story" : "Open notice"} <ArrowUpRight size={16} />
              </span>
            </motion.div>
          </motion.section>
        )}

        {/* ============ ANIMATED STAT BAND ============ */}
        {!loading && (news.length > 0 || announcements.length > 0) && (
          <motion.div
            className="nx-stats"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <StatTile icon={<Newspaper size={18} />} k="Stories" v={news.length} tone="news" />
            <StatTile icon={<Megaphone size={18} />} k="Notices" v={announcements.length} tone="ann" />
            <StatTile icon={<Zap size={18} />} k="Active now" v={activeCount} tone="ok" />
            <StatTile icon={<Globe size={18} />} k="Places covered" v={places.length} tone="accent" />
          </motion.div>
        )}

        {/* ============ STICKY CONTROL BAR ============ */}
        <div className="nx-bar">
          <div className={query ? "nx-search open" : "nx-search"}>
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stories, notices, places…"
              aria-label="Search"
            />
            {query && (
              <button className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="nx-seg" role="tablist">
            {(["all", "news", "announcements"] as Filter[]).map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                className={filter === f ? "nx-seg-btn active" : "nx-seg-btn"}
                onClick={() => setFilter(f)}
              >
                {filter === f && <motion.span layoutId="segpill" className="nx-seg-pill" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <span className="nx-seg-label">
                  {f === "all" ? "All" : f === "news" ? "News" : "Notices"}
                </span>
              </button>
            ))}
          </div>

          <div className="nx-jump">
            <button className="nx-jump-btn" onClick={() => navigate("/gallery")} title="Notices Wall">
              <LayoutGrid size={15} />
            </button>
            <button className="nx-jump-btn" onClick={() => navigate("/impact")} title="Impact">
              <Award size={15} />
            </button>
            <button className="nx-jump-btn accent" onClick={() => navigate("/reels")} title="News Reels">
              <PlaySquare size={15} /> Reels
            </button>
          </div>
        </div>

        {/* ============ PLACE FILTER CHIPS ============ */}
        {!loading && places.length > 0 && (
          <div className="nx-places">
            <button
              className={place === null ? "nx-chip active" : "nx-chip"}
              onClick={() => setPlace(null)}
            >
              <Globe size={13} /> All places
            </button>
            {places.map((p) => (
              <button
                key={p}
                className={place === p ? "nx-chip active" : "nx-chip"}
                onClick={() => setPlace(place === p ? null : p)}
              >
                <MapPin size={13} /> {p}
              </button>
            ))}
          </div>
        )}

        {loading && <SkeletonFeed />}

        {/* ============ NEWS ============ */}
        {!loading && showNews && (
          <section className="nx-sec">
            <header className="nx-sec-head">
              <div>
                <span className="eyebrow">Latest</span>
                <h2>News</h2>
              </div>
              <span className="nx-count">
                {shownNews.length} article{shownNews.length === 1 ? "" : "s"}
              </span>
            </header>

            <div className="nx-grid nx-bento">
              {pagedNews.map((n, i) =>
                i === 0 ? (
                  /* Wide overlay feature card — first slot of every page. */
                  <motion.article
                    key={n.id}
                    className="nx-feat"
                    onClick={() => navigate(newsPath(n))}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className={n.image ? "nx-feat-media" : "nx-feat-media ph"}>
                      {n.image ? (
                        <img src={imageUrl(n.image)} alt={n.title} loading="lazy" />
                      ) : (
                        <Newspaper size={72} />
                      )}
                    </div>
                    <div className="nx-feat-shade" />
                    <div className="nx-feat-body">
                      <span className="nx-cat news static">
                        <TrendingUp size={12} /> Top story
                      </span>
                      <h3>{n.title}</h3>
                      <p>{n.content}</p>
                      <div className="nx-meta light">
                        <span className="nx-meta-item">
                          <CalendarDays size={13} /> {formatDate(n.validUntil) ?? "No expiry"}
                        </span>
                        <span className="nx-meta-item">
                          <Clock size={13} /> {readTime(n.content)} min
                        </span>
                        {n.location && (
                          <span className="nx-meta-item">
                            <MapPin size={13} /> {n.location}
                          </span>
                        )}
                      </div>
                      <span className="nx-more light">
                        Read the story <ArrowUpRight size={15} />
                      </span>
                    </div>
                  </motion.article>
                ) : (
                  <motion.article
                    key={n.id}
                    className="nx-card"
                    onClick={() => navigate(newsPath(n))}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.5, delay: (i % PAGE_SIZE) * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -6 }}
                  >
                    <div className={n.image ? "nx-card-media" : "nx-card-media ph news"}>
                      {n.image ? (
                        <img src={imageUrl(n.image)} alt={n.title} loading="lazy" />
                      ) : (
                        <Newspaper size={40} />
                      )}
                      <span className="nx-card-scrim" />
                      <span className="nx-cat news">
                        <Newspaper size={11} /> News
                      </span>
                      {n.video && (
                        <span className="nx-play" aria-hidden="true">
                          <Play size={15} fill="currentColor" />
                        </span>
                      )}
                      {(() => {
                        const st = status(n.validUntil);
                        return st ? <span className={`nx-onmedia ${st.kind}`}>{st.label}</span> : null;
                      })()}
                    </div>
                    <div className="nx-card-body">
                      <div className="nx-card-kicker">
                        <span>
                          <CalendarDays size={12} /> {formatDate(n.validUntil) ?? "No expiry"}
                        </span>
                        <span className="nx-dot" />
                        <span>
                          <Clock size={12} /> {readTime(n.content)} min read
                        </span>
                      </div>
                      <h3>{n.title}</h3>
                      <p className="nx-excerpt">{n.content}</p>
                      <div className="nx-card-foot">
                        {n.location ? (
                          <span className="nx-loc">
                            <MapPin size={12} /> {n.location}
                          </span>
                        ) : (
                          <span className="nx-loc muted-empty">
                            <Globe size={12} /> Global
                          </span>
                        )}
                        <span className="nx-read-btn">
                          Read <ArrowRight size={14} />
                        </span>
                      </div>
                    </div>
                  </motion.article>
                )
              )}
              {newsList.length === 0 && (
                <Empty
                  icon={<Newspaper size={22} />}
                  text={query ? "No news matches your search." : "No news has been published yet."}
                />
              )}
            </div>
            <Pager page={Math.min(newsPage, newsPageCount)} count={newsPageCount} onChange={setNewsPage} />
          </section>
        )}

        {/* ============ ANNOUNCEMENTS ============ */}
        {!loading && showAnn && (
          <section className="nx-sec">
            <header className="nx-sec-head">
              <div>
                <span className="eyebrow">Notices</span>
                <h2>Announcements</h2>
              </div>
              <span className="nx-count">
                {shownAnn.length} item{shownAnn.length === 1 ? "" : "s"}
              </span>
            </header>

            <div className="nx-notice-grid">
              {pagedAnn.map((a, i) => {
                const st = status(a.validUntil);
                return (
                  <motion.article
                    key={a.id}
                    className="nx-notice"
                    onClick={() => setSelected(a)}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.5, delay: (i % PAGE_SIZE) * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -4 }}
                  >
                    <div className={`nx-notice-spine${a.image ? " has-img" : ""}`}>
                      {a.image ? (
                        <img src={imageUrl(a.image)} alt={a.title} loading="lazy" />
                      ) : (() => {
                        const dt = dateTile(a.validUntil);
                        return dt ? (
                          <span className="nx-cal">
                            <span className="nx-cal-day">{dt.day}</span>
                            <span className="nx-cal-mon">{dt.mon}</span>
                          </span>
                        ) : (
                          <Megaphone size={26} />
                        );
                      })()}
                    </div>
                    <div className="nx-notice-body">
                      <div className="nx-notice-head">
                        <span className="tag announcement">
                          <Megaphone size={11} /> Notice
                        </span>
                        <StatusPill status={st} />
                      </div>
                      <h3>{a.title}</h3>
                      <p className="nx-excerpt">{a.content}</p>
                      <div className="nx-notice-foot">
                        {a.location && (
                          <span className="nx-loc">
                            <MapPin size={12} /> {a.location}
                          </span>
                        )}
                        <span className="nx-meta-item">
                          <CalendarDays size={12} /> {formatDate(a.validUntil) ?? "No expiry"}
                        </span>
                        <span className="nx-read-link">
                          View <ArrowUpRight size={14} />
                        </span>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
              {annList.length === 0 && (
                <Empty
                  icon={<Megaphone size={22} />}
                  text={query ? "No announcements match your search." : "No announcements have been posted yet."}
                />
              )}
            </div>
            <Pager page={Math.min(annPage, annPageCount)} count={annPageCount} onChange={setAnnPage} />
          </section>
        )}

        {/* ============ DETAIL MODAL ============ */}
        <AnimatePresence>
          {selected && (
            <motion.div
              className="modal-overlay"
              onClick={closeModal}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <motion.div
                className="modal nx-modal"
                onClick={(e) => e.stopPropagation()}
                initial={{ opacity: 0, scale: 0.94, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
              >
                <button className="modal-close" onClick={closeModal} aria-label="Close">
                  <X size={18} />
                </button>

                {selected.image ? (
                  <div className="modal-media">
                    <img src={imageUrl(selected.image)} alt={selected.title} />
                  </div>
                ) : (
                  <div className={`modal-media placeholder ${selected.type === "NEWS" ? "news" : "ann"}`}>
                    {selected.type === "NEWS" ? (
                      <Newspaper className="lead-ph-icon" size={56} />
                    ) : (
                      <Megaphone className="lead-ph-icon" size={56} />
                    )}
                  </div>
                )}

                <div className="modal-body">
                  <div className="modal-tags">
                    <span className={selected.type === "NEWS" ? "tag news" : "tag announcement"}>
                      {selected.type === "NEWS" ? "News" : "Announcement"}
                    </span>
                    <StatusPill status={status(selected.validUntil)} />
                  </div>
                  <h2>{selected.title}</h2>
                  <div className="meta-row">
                    <span className="meta-item">
                      <CalendarDays size={14} />
                      {selected.validUntil ? `Valid until ${formatDate(selected.validUntil)}` : "No expiry date"}
                    </span>
                    {selected.location && (
                      <span className="meta-item">
                        <MapPin size={14} /> {selected.location}
                      </span>
                    )}
                  </div>
                  <p>{selected.content}</p>

                  <div className="modal-actions">
                    {selected.link && (
                      <a
                        className="btn primary icon-text"
                        href={toUrl(selected.link)}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        <ExternalLink size={15} /> Open full article
                      </a>
                    )}
                    <button className="btn icon-text" onClick={copyLink}>
                      {copied ? <Check size={15} /> : <Copy size={15} />}
                      {copied ? "Copied" : "Copy link"}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

function StatusPill({ status }: { status: { label: string; kind: string } | null }) {
  if (!status) return null;
  return <span className={`status ${status.kind}`}>{status.label}</span>;
}

function StatTile({
  icon,
  k,
  v,
  tone,
}: {
  icon: ReactNode;
  k: string;
  v: number;
  tone: "news" | "ann" | "ok" | "accent";
}) {
  return (
    <div className={`nx-stat ${tone}`}>
      <span className="nx-stat-ic">{icon}</span>
      <div className="nx-stat-txt">
        <CountUp className="nx-stat-num" value={String(v)} />
        <span className="nx-stat-k">{k}</span>
      </div>
    </div>
  );
}

function Empty({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="empty">
      <span className="empty-icon">{icon}</span>
      {text}
    </div>
  );
}

function SkeletonFeed() {
  return (
    <div className="sk-wrap" aria-hidden="true">
      <div className="sk-lead">
        <div className="sk-block" />
        <div className="sk-lines">
          <span className="sk-line w40" />
          <span className="sk-line w80" />
          <span className="sk-line w60" />
        </div>
      </div>
      <div className="nx-grid">
        {Array.from({ length: 3 }).map((_, i) => (
          <div className="sk-card" key={i}>
            <div className="sk-block short" />
            <span className="sk-line w70" />
            <span className="sk-line w90" />
            <span className="sk-line w50" />
          </div>
        ))}
      </div>
    </div>
  );
}
