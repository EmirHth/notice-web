import { ReactNode, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Megaphone,
  Newspaper,
} from "lucide-react";
import { AnnouncementApi, NewsApi } from "../api/events";
import type { EventResponse } from "../types";
import { imageUrl } from "../api/client";

/** Ensure a user-entered link is absolute so it opens as a real external page. */
function toUrl(link: string): string {
  return /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`;
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/** A deterministic gradient per item so media-less tiles still feel distinct. */
function gradient(seed: number, type: EventResponse["type"]): string {
  const hue = (seed * 47) % 360;
  const base = type === "NEWS" ? hue : (hue + 180) % 360;
  return `linear-gradient(160deg, hsl(${base} 55% 22%), hsl(${(base + 40) % 360} 60% 12%))`;
}

const BAND_NOTES = [
  "From every corner of the world.",
  "Stories worth watching.",
  "Real moments, real communities.",
  "Look closer — it's happening now.",
  "Voices that matter, everywhere.",
  "Press play on the world.",
];

type Block =
  | { kind: "hero"; item: EventResponse }
  | { kind: "band"; items: EventResponse[]; note: string; flip: boolean };

/** Compose the editorial rhythm: one full-screen reel, two scattered small-reel
 *  rows (with a line of copy), then another full-screen reel, and so on. */
function buildBlocks(items: EventResponse[]): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  let note = 0;
  while (i < items.length) {
    blocks.push({ kind: "hero", item: items[i] });
    i += 1;
    for (let row = 0; row < 2 && i < items.length; row++) {
      const rowItems = items.slice(i, i + 3);
      i += rowItems.length;
      blocks.push({
        kind: "band",
        items: rowItems,
        note: BAND_NOTES[note % BAND_NOTES.length],
        flip: row % 2 === 1,
      });
      note += 1;
    }
  }
  return blocks;
}

/** Media element that plays its video only while on screen (many small reels
 *  would otherwise all decode at once). Falls back to image, then gradient. */
function ReelMedia({ item }: { item: EventResponse }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (item.video) {
    return (
      <video
        ref={ref}
        className="reel-media"
        src={imageUrl(item.video)}
        poster={item.image ? imageUrl(item.image) : undefined}
        muted
        loop
        playsInline
        preload="none"
      />
    );
  }
  if (item.image) {
    return <img className="reel-media" src={imageUrl(item.image)} alt="" loading="lazy" />;
  }
  return <div className="reel-media" style={{ background: gradient(item.id, item.type) }} />;
}

function Tag({ item }: { item: EventResponse }) {
  const isAnn = item.type === "ANNOUNCEMENT";
  return (
    <span className={isAnn ? "reel-chip ann" : "reel-chip news"}>
      {isAnn ? <Megaphone size={13} /> : <Newspaper size={13} />}
      {isAnn ? "Announcement" : "News"}
    </span>
  );
}

function Hero({ item, onOpen }: { item: EventResponse; onOpen: (e: EventResponse) => void }) {
  return (
    <section className="reel-hero" onClick={() => onOpen(item)}>
      <div className="reel-bg">
        <ReelMedia item={item} />
        <div className="reel-scrim" />
      </div>
      <div className="reel-content">
        <Tag item={item} />
        <h2 className="reel-headline">{item.title}</h2>
        {item.content && <p className="reel-text">{item.content}</p>}
        <div className="reel-meta">
          <CalendarDays size={14} />
          {item.validUntil ? `Valid until ${formatDate(item.validUntil)}` : "No expiry"}
        </div>
        {item.link && (
          <div className="reel-actions">
            <a
              className="reel-btn primary"
              href={toUrl(item.link)}
              target="_blank"
              rel="noreferrer noopener"
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink size={15} /> Open article
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

/** One editorial row: small reels scattered at varying heights, plus a line of copy. */
function Band({
  items,
  note,
  flip,
  onOpen,
}: {
  items: EventResponse[];
  note: string;
  flip: boolean;
  onOpen: (e: EventResponse) => void;
}) {
  const tiles: ReactNode[] = items.map((item) => {
    // Deterministic scatter so tiles don't jump around on re-render.
    const offset = ((item.id * 37) % 70) - 35;
    const width = 210 + ((item.id * 53) % 130);
    return (
      <figure
        key={item.id}
        className="mini-reel"
        style={{ transform: `translateY(${offset}px)`, width: `${width}px` }}
        onClick={() => onOpen(item)}
      >
        <div className="mini-bg">
          <ReelMedia item={item} />
          <div className="reel-scrim" />
        </div>
        <figcaption>
          <Tag item={item} />
          <span className="mini-title">{item.title}</span>
        </figcaption>
      </figure>
    );
  });

  const noteBlock = (
    <p key="note" className="band-note">
      {note}
    </p>
  );

  // Drop the copy roughly in the middle, and mirror the order on alternate rows.
  const children = flip
    ? [...tiles.slice(0, 1), noteBlock, ...tiles.slice(1)]
    : [tiles[0], ...tiles.slice(1), noteBlock];

  return <section className={flip ? "reel-band flip" : "reel-band"}>{children}</section>;
}

export default function ReelsPage() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const openItem = (e: EventResponse) =>
    e.type === "ANNOUNCEMENT"
      ? navigate(`/dashboard?open=${e.slug ?? e.id}`)
      : navigate(`/news/${e.slug ?? e.id}`);

  useEffect(() => {
    Promise.all([
      NewsApi.list().catch(() => []),
      AnnouncementApi.list().catch(() => []),
    ]).then(([n, a]) => {
      const hasMedia = (e: EventResponse) => Boolean(e.image || e.video);
      const news = n.filter(hasMedia);
      const anns = a.filter(hasMedia);
      const merged: EventResponse[] = [];
      const max = Math.max(news.length, anns.length);
      for (let i = 0; i < max; i++) {
        if (news[i]) merged.push(news[i]);
        if (anns[i]) merged.push(anns[i]);
      }
      setBlocks(buildBlocks(merged));
      setLoading(false);
    });
  }, []);

  return (
    <div className="reels-ed">
      <div className="reels-ed-top">
        <button className="reels-icon-btn" onClick={() => navigate("/dashboard")} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <span className="reels-kicker">News Reels · news &amp; notices</span>
      </div>

      {loading && <div className="reels-loading">Loading reels…</div>}
      {!loading && blocks.length === 0 && (
        <div className="reels-loading">No reels to show yet.</div>
      )}

      {blocks.map((block, i) =>
        block.kind === "hero" ? (
          <Hero key={`h${i}`} item={block.item} onOpen={openItem} />
        ) : (
          <Band
            key={`b${i}`}
            items={block.items}
            note={block.note}
            flip={block.flip}
            onOpen={openItem}
          />
        )
      )}
    </div>
  );
}
