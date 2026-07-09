import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Megaphone,
  Newspaper,
  X,
} from "lucide-react";
import { AnnouncementApi, NewsApi } from "../api/events";
import { imageUrl } from "../api/client";
import type { EventResponse } from "../types";

const ROTATE_MS = 4200;

function fmt(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function toUrl(link: string): string {
  return /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`;
}

/**
 * A reusable, backend-driven announcement bar pinned to the top of the page.
 * It rotates through the latest notices and news; hovering pauses the
 * rotation and reveals prev/next controls. Selecting an item opens a detail
 * dialog in place, so it works the same on any screen regardless of role.
 */
export default function AnnouncementBar() {
  const [items, setItems] = useState<EventResponse[]>([]);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState<EventResponse | null>(null);
  const navigate = useNavigate();

  const openItem = (it: EventResponse) => {
    if (it.type === "NEWS") navigate(`/news/${it.id}`);
    else setSelected(it);
  };

  useEffect(() => {
    Promise.all([
      AnnouncementApi.list().catch(() => []),
      NewsApi.list().catch(() => []),
    ]).then(([anns, news]) => setItems([...anns, ...news]));
  }, []);

  useEffect(() => {
    if (paused || selected || items.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), ROTATE_MS);
    return () => clearInterval(t);
  }, [paused, selected, items.length]);

  if (items.length === 0) return null;

  const step = (delta: number) => setIdx((i) => (i + delta + items.length) % items.length);

  return (
    <>
      <div
        className="abar"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        role="region"
        aria-label="Announcements"
      >
        <div className="abar-inner">
          <span className="abar-badge">
            <span className="live-pip" aria-hidden="true" /> Live
          </span>

          <button className="abar-arrow" onClick={() => step(-1)} aria-label="Previous announcement">
            <ChevronLeft size={16} />
          </button>

          <div className="abar-viewport">
            <div className="abar-track" style={{ transform: `translateX(-${idx * 100}%)` }}>
              {items.map((it) => (
                <button
                  key={it.id}
                  className="abar-item"
                  onClick={() => openItem(it)}
                  tabIndex={items[idx]?.id === it.id ? 0 : -1}
                >
                  <span className={`abar-kind ${it.type === "NEWS" ? "news" : "ann"}`}>
                    {it.type === "NEWS" ? <Newspaper size={12} /> : <Megaphone size={12} />}
                    {it.type === "NEWS" ? "News" : "Notice"}
                  </span>
                  <span className="abar-text">{it.title}</span>
                  <span className="abar-go">
                    {it.type === "NEWS" && it.link ? "Read article" : "View"}
                    <ArrowUpRight size={13} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button className="abar-arrow" onClick={() => step(1)} aria-label="Next announcement">
            <ChevronRight size={16} />
          </button>

          <div className="abar-dots" aria-hidden="true">
            {items.map((it, i) => (
              <button
                key={it.id}
                className={i === idx ? "abar-dot on" : "abar-dot"}
                onClick={() => setIdx(i)}
                aria-label={`Go to announcement ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">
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
              </div>
              <h2>{selected.title}</h2>
              <div className="meta-row">
                <span className="meta-item">
                  <CalendarDays size={14} />
                  {selected.validUntil ? `Valid until ${fmt(selected.validUntil)}` : "No expiry date"}
                </span>
              </div>
              <p>{selected.content}</p>
              {selected.type === "NEWS" && selected.link && (
                <div className="modal-actions">
                  <a
                    className="btn primary icon-text"
                    href={toUrl(selected.link)}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <ExternalLink size={15} /> Open full article
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
