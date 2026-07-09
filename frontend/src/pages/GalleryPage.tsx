import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Globe2, Megaphone, Search, X } from "lucide-react";
import { AnnouncementApi } from "../api/events";
import type { EventResponse } from "../types";
import { imageUrl } from "../api/client";
import SiteHeader from "../components/SiteHeader";
import Pager, { pageSlice, pageCount } from "../components/Pager";

const PAGE_SIZE = 8;

/** Ensure a user-entered link is absolute so it opens as a real external page. */
function toUrl(link: string): string {
  return /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`;
}

/** Deterministic gradient so image-less tiles still vary like a real gallery. */
function gradient(seed: number): string {
  const hue = (seed * 47 + 180) % 360;
  return `linear-gradient(150deg, hsl(${hue} 45% 32%), hsl(${(hue + 40) % 360} 52% 20%))`;
}

function match(e: EventResponse, q: string): boolean {
  if (!q) return true;
  return `${e.title} ${e.content ?? ""}`.toLowerCase().includes(q.toLowerCase());
}

export default function GalleryPage() {
  const [items, setItems] = useState<EventResponse[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    AnnouncementApi.list()
      .catch(() => [])
      .then(setItems);
  }, []);

  useEffect(() => setPage(1), [query]);

  // Only real, sourced announcements (they carry an external link) reach the wall,
  // so there are no empty placeholder or leftover test tiles.
  const shown = useMemo(
    () => items.filter((e) => e.link && e.image && match(e, query)),
    [items, query]
  );

  const count = pageCount(shown.length, PAGE_SIZE);
  const paged = pageSlice(shown, Math.min(page, count), PAGE_SIZE);

  const open = (e: EventResponse) => {
    if (e.link) window.open(toUrl(e.link), "_blank", "noopener,noreferrer");
    else navigate(`/dashboard?open=${e.slug ?? e.id}`);
  };

  return (
    <>
      <SiteHeader />
      <div className="page gallery">

      <section className="gallery-head">
        <span className="hero-eyebrow">
          <Globe2 size={15} /> World announcements
        </span>
        <h1>Notices from everywhere</h1>
        <p className="muted">
          A living wall of announcements from communities across the globe.
        </p>

        <div className="toolbar">
          <div className={query ? "search open" : "search"}>
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search announcements…"
              aria-label="Search"
            />
            {query && (
              <button className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="gallery-masonry">
        {paged.map((item) => (
          <article key={item.id} className="tile" onClick={() => open(item)}>
            <div className="tile-media">
              {item.image ? (
                <img src={imageUrl(item.image)} alt="" loading="lazy" />
              ) : (
                <div className="tile-fill" style={{ background: gradient(item.id) }} />
              )}
              <div className="tile-overlay">
                <span className="svc-tag ann">
                  <Megaphone size={12} /> Announcement
                </span>
                <div className="tile-overlay-foot">
                  <h3>{item.title}</h3>
                  <span className="tile-open">
                    {item.link ? "Visit" : "View"} <ArrowUpRight size={15} />
                  </span>
                </div>
              </div>
            </div>
          </article>
        ))}
        {shown.length === 0 && <div className="empty">No announcements match your search.</div>}
      </div>
      <Pager page={Math.min(page, count)} count={count} onChange={setPage} />
      </div>
    </>
  );
}
