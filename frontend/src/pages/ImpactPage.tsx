import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Mail,
  MapPin,
  Phone,
  PlaySquare,
  Send,
} from "lucide-react";
import { AnnouncementApi, NewsApi } from "../api/events";
import type { EventResponse } from "../types";
import { imageUrl } from "../api/client";
import SiteHeader from "../components/SiteHeader";
import CountUp from "../components/CountUp";
import { SPONSOR_LOGOS } from "../data/sponsorLogos";

/**
 * Reveals every `.reveal-up` element on the page as it scrolls into view.
 * Re-scans when `deps` change so late-loading cards animate in too.
 */
function useScrollReveal(deps: unknown[]) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal-up:not(.in)"));
    if (typeof IntersectionObserver === "undefined" || els.length === 0) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const IMG = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=85&auto=format`;

/** Alternating milestone rows with a headline metric. */
const IMPACT = [
  {
    img: IMG("1516026672322-bc52d61a55d5", 1400),
    eyebrow: "Environment",
    stat: "1,000,000",
    unit: "hectares of rainforest restored",
    title: "The largest community-led reforestation on record",
    body: "Our coalition of NGOs and local communities pledged and began restoring degraded rainforest across the Amazon basin — measured, mapped and stewarded by the people who live there.",
    points: ["Coalition across 6 nations", "Local stewardship model", "Independently verified"],
  },
  {
    img: IMG("1466611653911-95081537e5b7", 1400),
    eyebrow: "Clean energy",
    stat: "310 MW",
    unit: "of clean power added to the grid",
    title: "A whole region, moved toward renewable electricity",
    body: "The Turkana wind corridor was built with our energy sponsors and regional authorities — pairing grid-scale turbines with a storage pilot that keeps the lights on after dark.",
    points: ["Largest wind farm in the region", "Public–private partnership", "Grid-scale storage pilot"],
  },
];

/** Deterministic accent gradient so an image-less story tile still feels branded. */
function gradient(seed: number, type: EventResponse["type"]): string {
  const hue = (seed * 47) % 360;
  const base = type === "NEWS" ? hue : (hue + 180) % 360;
  return `linear-gradient(150deg, hsl(${base} 45% 30%), hsl(${(base + 40) % 360} 50% 18%))`;
}

/** One real brand mark rendered from its single SVG path. */
function Brand({ path, name }: { path: string; name: string }) {
  return (
    <svg className="pt-brand" viewBox="0 0 24 24" role="img" aria-label={name}>
      <title>{name}</title>
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export default function ImpactPage() {
  const [items, setItems] = useState<EventResponse[]>([]);
  const [sent, setSent] = useState(false);
  const [active, setActive] = useState(-1); // no image until a row is hovered
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      NewsApi.list().catch(() => []),
      AnnouncementApi.list().catch(() => []),
    ]).then(([n, a]) => {
      const merged: EventResponse[] = [];
      const max = Math.max(n.length, a.length);
      for (let i = 0; i < max; i++) {
        if (n[i]) merged.push(n[i]);
        if (a[i]) merged.push(a[i]);
      }
      setItems(merged);
    });
  }, []);

  const feed = useMemo(() => items.filter((i) => i.image).slice(0, 5), [items]);

  useScrollReveal([feed.length]);

  const openItem = (item: EventResponse) =>
    item.type === "ANNOUNCEMENT"
      ? navigate(`/dashboard?open=${item.slug ?? item.id}`)
      : navigate(`/news/${item.slug ?? item.id}`);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => setSent(false), 3500);
  };

  return (
    <>
      <SiteHeader overHero />

      {/* HERO — full-bleed dark, navbar sits transparent over it */}
      <section className="pt-hero pt-hero--dark">
        <div className="pt-hero-bg" aria-hidden="true" />
        <div className="pt-hero-inner reveal-up in">
          <span className="hero-eyebrow light">
            <Award size={15} /> Our impact
          </span>
          <h1 className="pt-hero-title">
            Backed by great partners.
            <br />
            <span className="hero-accent">Built for real impact.</span>
          </h1>
          <p className="pt-hero-sub">
            Every milestone on this page was reached with our sponsors and thousands of
            volunteers — from climate action to education. Here's what we've achieved together.
          </p>
          <div className="hero-cta">
            <button className="btn primary icon-text" onClick={() => navigate("/reels")}>
              <PlaySquare size={16} /> Watch the stories
            </button>
            <a className="btn light icon-text" href="#contact">
              <Mail size={16} /> Get in touch
            </a>
          </div>
          <p className="pt-trust">Trusted by 80+ member organizations worldwide</p>
        </div>
      </section>

      {/* SPONSOR BELT — full-bleed, real brand logos, always moving */}
      <section className="pt-band">
        <span className="pt-band-label">Our sponsors &amp; partners</span>
        <div className="pt-band-viewport">
          <div className="pt-band-track">
            {[0, 1].map((copy) => (
              <div className="pt-band-seg" key={copy} aria-hidden={copy === 1}>
                {SPONSOR_LOGOS.map((l) => (
                  <Brand key={l.name} path={l.path} name={l.name} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="page partners">
        {/* ACHIEVEMENTS SO FAR — cinematic full-bleed bands with a giant
            ghost number and a frosted content card */}
        <section className="pt-section">
          <div className="pt-section-head reveal-up">
            <h2>Achievements so far</h2>
            <p className="muted">Milestones reached together with our sponsors.</p>
          </div>
          <div className="ach-bands">
            {IMPACT.map((row, i) => (
              <article className={`ach-band reveal-up${i % 2 === 1 ? " flip" : ""}`} key={row.title}>
                <div className="ach-band-bg">
                  <img src={row.img} alt="" loading="lazy" />
                  <div className="ach-band-scrim" />
                </div>
                <span className="ach-ghost" aria-hidden="true">
                  {row.stat}
                </span>
                <div className="ach-card">
                  <span className="ach-band-eyebrow">{row.eyebrow}</span>
                  <div className="ach-figure">
                    <CountUp className="ach-stat" value={row.stat} />
                    <span className="ach-unit">{row.unit}</span>
                  </div>
                  <h3>{row.title}</h3>
                  <p>{row.body}</p>
                  <ul className="ach-points">
                    {row.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* LATEST FROM THE NETWORK — editorial overlay tiles */}
        <section className="pt-section">
          <div className="pt-section-head row-between reveal-up">
            <div>
              <h2>Latest from our network</h2>
              <p className="muted">Fresh news and announcements from partners and members.</p>
            </div>
            <button className="text-link" onClick={() => navigate("/dashboard")}>
              See the feed <ArrowRight size={15} />
            </button>
          </div>
          {feed.length === 0 ? (
            <div className="empty">Nothing published yet — check back soon.</div>
          ) : (
            <div className={`latest-index${active >= 0 ? " shift" : ""}`}>
              <ul className="latest-list" onMouseLeave={() => setActive(-1)}>
                {feed.map((item, i) => {
                  const isAnn = item.type === "ANNOUNCEMENT";
                  return (
                    <li
                      key={item.id}
                      className={`latest-row${active === i ? " active" : ""}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={() => openItem(item)}
                      onKeyDown={(e) => e.key === "Enter" && openItem(item)}
                      tabIndex={0}
                      role="button"
                    >
                      <span className="latest-num">{String(i + 1).padStart(2, "0")}</span>
                      <span className="latest-thumb">
                        {item.image ? (
                          <img src={imageUrl(item.image)} alt="" loading="lazy" />
                        ) : (
                          <span className="latest-fill" style={{ background: gradient(item.id, item.type) }} />
                        )}
                      </span>
                      <div className="latest-main">
                        <span className={isAnn ? "latest-kind ann" : "latest-kind news"}>
                          {isAnn ? "Announcement" : "News"}
                        </span>
                        <h3>{item.title}</h3>
                      </div>
                      <ArrowUpRight className="latest-arrow" size={22} />
                    </li>
                  );
                })}
              </ul>
              <div className="latest-preview" aria-hidden="true">
                {feed.map((item, i) => (
                  <div key={item.id} className={`latest-figure${active === i ? " on" : ""}`}>
                    {item.image ? (
                      <img src={imageUrl(item.image)} alt="" />
                    ) : (
                      <span className="latest-fill" style={{ background: gradient(item.id, item.type) }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* CONTACT — frameless: illustration left, form right */}
        <section className="contact frameless reveal-up" id="contact">
          <div className="contact-visual">
            <img
              src="/contact-illustration.png"
              alt="Our team is ready to help"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          </div>
          <div className="contact-form-wrap">
            <span className="hero-eyebrow">
              <Mail size={15} /> Contact
            </span>
            <h2>Get in touch</h2>
            <p className="contact-lead">
              Interested in partnering, sponsoring a program, or sharing a story? Send us a
              message and we'll get back to you.
            </p>

            {sent ? (
              <div className="contact-sent">
                <Send size={18} /> Thanks — your message has been sent.
              </div>
            ) : (
              <form className="contact-form" onSubmit={submit}>
                <div className="cf-row">
                  <span className="field">
                    <input required placeholder="Your name" aria-label="Your name" />
                  </span>
                  <span className="field">
                    <input required type="email" placeholder="Email address" aria-label="Email address" />
                  </span>
                </div>
                <span className="field">
                  <textarea required rows={4} placeholder="How can we help?" aria-label="Message" />
                </span>
                <button type="submit" className="btn primary icon-text">
                  <Send size={15} /> Send message
                </button>
              </form>
            )}

            <div className="contact-info">
              <span className="ci-item">
                <Mail size={15} /> hello@nexanews.com
              </span>
              <span className="ci-item">
                <Phone size={15} /> +1 (555) 010-2040
              </span>
              <span className="ci-item">
                <MapPin size={15} /> Geneva · Global
              </span>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

