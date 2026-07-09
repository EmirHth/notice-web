import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  ImagePlus,
  Link2,
  MapPin,
  Megaphone,
  MessageSquare,
  Newspaper,
  Pencil,
  PenLine,
  Pin,
  Plus,
  Radio,
  Rocket,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  Type,
  UserRound,
  X,
} from "lucide-react";
import { AnnouncementApi, NewsApi } from "../api/events";
import type { EventResponse } from "../types";
import { imageUrl } from "../api/client";
import SiteHeader from "../components/SiteHeader";
import { pageSlice, pageCount } from "../components/Pager";
import { useToast } from "../components/Toast";
import { useAuth } from "../auth/AuthContext";

type Kind = "news" | "announcement";

const PAGE_SIZE = 8;

const emptyForm = {
  id: 0,
  title: "",
  content: "",
  validUntil: "",
  link: "",
  location: "",
  image: "",
  video: "",
};

const emptySettings = {
  feature: true,
  pin: false,
  comments: true,
  priority: "normal" as "low" | "normal" | "high",
};
type Settings = typeof emptySettings;

/** Today as an ISO yyyy-mm-dd string, used as the automatic publish/edit date. */
const today = () => new Date().toISOString().slice(0, 10);

/** The four authoring stages shown as icons in the top monitor bar. */
const STEPS = [
  { key: "basics", label: "Type & Title", hint: "What are you publishing?", icon: Type },
  { key: "content", label: "Content", hint: "Write the body", icon: PenLine },
  { key: "media", label: "Media", hint: "Add an image / video", icon: ImagePlus },
  { key: "publish", label: "Schedule & Publish", hint: "Review and send", icon: Rocket },
] as const;

function status(validUntil: string | null): { label: string; kind: string } | null {
  if (!validUntil) return null;
  const end = new Date(validUntil);
  if (Number.isNaN(end.getTime())) return null;
  const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { label: "Expired", kind: "expired" };
  if (days <= 7) return { label: `${Math.max(days, 0)}d left`, kind: "warn" };
  return { label: "Active", kind: "ok" };
}

export default function AdminPage() {
  const toast = useToast();
  const { user } = useAuth();
  const author = user?.email ?? "—";

  const [kind, setKind] = useState<Kind>("news");
  const [step, setStep] = useState(0);

  const [news, setNews] = useState<EventResponse[]>([]);
  const [announcements, setAnnouncements] = useState<EventResponse[]>([]);
  const [query, setQuery] = useState("");
  const [newsPage, setNewsPage] = useState(1);
  const [annPage, setAnnPage] = useState(1);

  const [form, setForm] = useState({ ...emptyForm });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [settings, setSettings] = useState<Settings>({ ...emptySettings });
  const [saving, setSaving] = useState(false);

  const editing = form.id !== 0;

  const loadAll = async () => {
    try {
      const [n, a] = await Promise.all([NewsApi.list(), AnnouncementApi.list()]);
      setNews(n);
      setAnnouncements(a);
    } catch {
      toast.error("Failed to load content.");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetForm = (nextKind: Kind = kind) => {
    setForm({ ...emptyForm });
    setImageFile(null);
    setVideoFile(null);
    setSettings({ ...emptySettings });
    setKind(nextKind);
    setStep(0);
  };

  const pickItem = (item: EventResponse, itemKind: Kind) => {
    setKind(itemKind);
    setForm({
      id: item.id,
      title: item.title,
      content: item.content ?? "",
      validUntil: item.validUntil ?? "",
      link: item.link ?? "",
      location: item.location ?? "",
      image: item.image ?? "",
      video: item.video ?? "",
    });
    setImageFile(null);
    setVideoFile(null);
    setSettings({ ...emptySettings });
    setStep(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!form.title.trim()) {
      setStep(0);
      toast.error("Title is required.");
      return;
    }
    setSaving(true);
    try {
      const base = {
        title: form.title,
        content: form.content,
        validUntil: form.validUntil || null,
        location: form.location,
        image: imageFile,
        video: videoFile,
      };
      if (kind === "news") {
        const fields = { ...base, link: form.link };
        if (editing) await NewsApi.update(form.id, fields);
        else await NewsApi.create(fields);
      } else {
        if (editing) await AnnouncementApi.update(form.id, base);
        else await AnnouncementApi.create(base);
      }
      await loadAll();
      toast.success(
        editing
          ? kind === "news"
            ? "News updated"
            : "Announcement updated"
          : kind === "news"
          ? "News published"
          : "Announcement published"
      );
      resetForm(kind);
    } catch {
      toast.error("Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const remove = (item: EventResponse, itemKind: Kind) => {
    toast.confirm(
      itemKind === "news" ? "Delete this news item?" : "Delete this announcement?",
      async () => {
        try {
          if (itemKind === "news") await NewsApi.remove(item.id);
          else await AnnouncementApi.remove(item.id);
          if (form.id === item.id && kind === itemKind) resetForm(itemKind);
          await loadAll();
          toast.success(itemKind === "news" ? "News deleted" : "Announcement deleted");
        } catch {
          toast.error("Could not delete.");
        }
      }
    );
  };

  // ---- derived ----
  const hasMedia = Boolean(imageFile || videoFile || form.image || form.video);
  const filled = [
    form.title.trim().length > 0,
    form.content.trim().length > 0 || (kind === "news" && form.link.trim().length > 0),
    hasMedia,
    Boolean(form.validUntil),
  ];

  const filter = (items: EventResponse[]) => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => i.title.toLowerCase().includes(q));
  };
  const filteredNews = useMemo(() => filter(news), [news, query]);
  const filteredAnn = useMemo(() => filter(announcements), [announcements, query]);

  // Reset both source lists to their first page whenever the search changes.
  useEffect(() => {
    setNewsPage(1);
    setAnnPage(1);
  }, [query]);

  // 8 items per page in each source list; overflow moves under the arrows.
  const newsCount = pageCount(filteredNews.length, PAGE_SIZE);
  const annCount = pageCount(filteredAnn.length, PAGE_SIZE);
  const nPage = Math.min(newsPage, newsCount);
  const aPage = Math.min(annPage, annCount);
  const pagedNews = pageSlice(filteredNews, nPage, PAGE_SIZE);
  const pagedAnn = pageSlice(filteredAnn, aPage, PAGE_SIZE);

  const canNext = step !== 0 || form.title.trim().length > 0;

  return (
    <>
      <SiteHeader />
      <div className="studio">
        {/* ============ FULL-WIDTH STAGE BAR (spans over the side rails) ============ */}
        <div className="studio-topbar">
          <div className="studio-topbar-head">
            <div>
              <span className="eyebrow">{editing ? "Editing" : "Creating"} · Studio</span>
              <h1 className="studio-title">
                {editing
                  ? kind === "news"
                    ? "Edit news"
                    : "Edit announcement"
                  : "Create new content"}
              </h1>
            </div>
            <button className="btn ghost icon-text" onClick={() => resetForm(kind)}>
              <Plus size={15} /> New
            </button>
          </div>

          <ol className="stepper">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const state = i === step ? "active" : filled[i] ? "done" : "idle";
              return (
                <li key={s.key} className={`step ${state}`}>
                  <button className="step-btn" onClick={() => setStep(i)} type="button">
                    <span className="step-ic">
                      {state === "done" && i !== step ? <Check size={18} /> : <Icon size={18} />}
                    </span>
                    <span className="step-meta">
                      <span className="step-k">Step {i + 1}</span>
                      <span className="step-l">{s.label}</span>
                    </span>
                  </button>
                  {i < STEPS.length - 1 && <span className="step-line" aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        </div>

        {/* ============ BODY — green left · center editor · green right ============ */}
        <div className="studio-body">
          {/* ---------- LEFT: sources for editing ---------- */}
          <aside className="studio-left">
            <div className="studio-aside-head">
              <span className="eyebrow">Sources</span>
              <span className="aside-count">{news.length + announcements.length} items</span>
            </div>

            <div className="studio-search">
              <Search size={15} />
              <input
                placeholder="Search by name…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button className="search-clear" onClick={() => setQuery("")} aria-label="Clear">
                  <X size={14} />
                </button>
              )}
            </div>

            <SourceGroup
              title="News"
              tone="news"
              icon={<Newspaper size={14} />}
              items={pagedNews}
              total={filteredNews.length}
              page={nPage}
              count={newsCount}
              onPage={setNewsPage}
              activeId={kind === "news" ? form.id : 0}
              onPick={(it) => pickItem(it, "news")}
              onRemove={(it) => remove(it, "news")}
            />
            <SourceGroup
              title="Announcements"
              tone="announcement"
              icon={<Megaphone size={14} />}
              items={pagedAnn}
              total={filteredAnn.length}
              page={aPage}
              count={annCount}
              onPage={setAnnPage}
              activeId={kind === "announcement" ? form.id : 0}
              onPick={(it) => pickItem(it, "announcement")}
              onRemove={(it) => remove(it, "announcement")}
            />
          </aside>

          {/* ---------- CENTER: staged editor ---------- */}
          <div className="studio-center">
            <div className="studio-main">
            <form onSubmit={submit} className="studio-form">
              <header className="stage-head">
                <span className="eyebrow">
                  Step {step + 1} / 4 · {STEPS[step].label}
                </span>
                <p className="muted small">{STEPS[step].hint}</p>
              </header>

              {/* Stage 1 — type & title */}
              {step === 0 && (
                <div className="stage">
                  <div className="kind-pick">
                    <button
                      type="button"
                      className={`kind-card${kind === "news" ? " sel" : ""}`}
                      onClick={() => setKind("news")}
                      disabled={editing}
                    >
                      <Newspaper size={20} />
                      <span className="kind-name">News</span>
                      <span className="kind-desc muted small">Editorial story with a source link</span>
                    </button>
                    <button
                      type="button"
                      className={`kind-card${kind === "announcement" ? " sel" : ""}`}
                      onClick={() => setKind("announcement")}
                      disabled={editing}
                    >
                      <Megaphone size={20} />
                      <span className="kind-name">Announcement</span>
                      <span className="kind-desc muted small">Short official notice</span>
                    </button>
                  </div>
                  {editing && (
                    <p className="muted small">
                      Type can’t be changed while editing. Use “New” to start over.
                    </p>
                  )}
                  <label className="field">
                    Title
                    <input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder={kind === "news" ? "News title…" : "Announcement title…"}
                      required
                      autoFocus
                    />
                  </label>
                </div>
              )}

              {/* Stage 2 — content */}
              {step === 1 && (
                <div className="stage">
                  <label className="field">
                    Content
                    <textarea
                      value={form.content}
                      onChange={(e) => setForm({ ...form, content: e.target.value })}
                      rows={7}
                      placeholder="Write your text here…"
                    />
                  </label>
                  <label className="field">
                    <span className="icon-text" style={{ justifyContent: "flex-start" }}>
                      <MapPin size={14} /> Location / source
                    </span>
                    <input
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="Where is this from? e.g. Istanbul, Türkiye"
                    />
                  </label>
                  {kind === "news" && (
                    <label className="field">
                      <span className="icon-text" style={{ justifyContent: "flex-start" }}>
                        <Link2 size={14} /> Source link
                      </span>
                      <input
                        value={form.link}
                        onChange={(e) => setForm({ ...form, link: e.target.value })}
                        placeholder="https://…"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* Stage 3 — media */}
              {step === 2 && (
                <div className="stage">
                  <MediaField
                    label={`Cover image ${editing ? "(choose a new file to replace)" : "(optional)"}`}
                    kind="image"
                    file={imageFile}
                    onFile={setImageFile}
                    currentUrl={form.image ? imageUrl(form.image) : null}
                  />
                  <MediaField
                    label={`Cover video ${editing ? "(choose a new file to replace)" : "(optional)"}`}
                    kind="video"
                    file={videoFile}
                    onFile={setVideoFile}
                    currentUrl={form.video ? imageUrl(form.video) : null}
                  />
                </div>
              )}

              {/* Stage 4 — schedule & publish */}
              {step === 3 && (
                <div className="stage">
                  {/* Auto-captured metadata — author from your session, date is today. */}
                  <div className="meta-grid">
                    <div className="meta-field">
                      <span className="meta-label icon-text">
                        <UserRound size={13} /> Author
                      </span>
                      <input value={author} readOnly disabled />
                      <span className="meta-hint">Automatic — the signed-in editor</span>
                    </div>
                    <div className="meta-field">
                      <span className="meta-label icon-text">
                        <Clock size={13} /> {editing ? "Edited on" : "Publish date"}
                      </span>
                      <input type="date" value={today()} readOnly disabled />
                      <span className="meta-hint">Automatic — set to today</span>
                    </div>
                  </div>

                  <label className="field">
                    <span className="icon-text" style={{ justifyContent: "flex-start" }}>
                      <CalendarClock size={14} /> Valid until
                    </span>
                    <input
                      type="date"
                      value={form.validUntil}
                      onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                    />
                  </label>

                  <ReviewCard
                    kind={kind}
                    form={form}
                    settings={settings}
                    author={author}
                    imageFile={imageFile}
                    videoFile={videoFile}
                  />
                </div>
              )}

              {/* footer nav */}
              <div className="stage-nav">
                <button
                  type="button"
                  className="btn ghost icon-text"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                >
                  <ChevronLeft size={15} /> Back
                </button>

                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    className="btn primary icon-text"
                    onClick={() => canNext && setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                    disabled={!canNext}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                ) : (
                  <button type="submit" className="btn primary icon-text" disabled={saving}>
                    {editing ? <Pencil size={15} /> : <Rocket size={15} />}
                    {saving ? "Saving…" : editing ? "Update" : "Publish"}
                  </button>
                )}
              </div>
            </form>
            </div>
          </div>

          {/* ---------- RIGHT: extra features / distribution ---------- */}
          <aside className="studio-right">
            <div className="studio-aside-head">
              <span className="eyebrow icon-text" style={{ gap: ".45rem" }}>
                <SlidersHorizontal size={14} /> Extra Features
              </span>
            </div>

            <div className="set-group">
              <div className="set-group-head">
                <Radio size={14} /> Placement
              </div>
              <Toggle
                icon={<Star size={15} />}
                label="Feature on homepage"
                on={settings.feature}
                onChange={(v) => setSettings({ ...settings, feature: v })}
              />
              <Toggle
                icon={<Pin size={15} />}
                label="Pin to top"
                on={settings.pin}
                onChange={(v) => setSettings({ ...settings, pin: v })}
              />
              <Toggle
                icon={<MessageSquare size={15} />}
                label="Allow comments"
                on={settings.comments}
                onChange={(v) => setSettings({ ...settings, comments: v })}
              />
            </div>

            <div className="set-group">
              <div className="set-group-head">
                <SlidersHorizontal size={14} /> Priority
              </div>
              <div className="prio-seg">
                {(["low", "normal", "high"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`prio${settings.priority === p ? " sel" : ""}`}
                    onClick={() => setSettings({ ...settings, priority: p })}
                  >
                    {p === "low" ? "Low" : p === "normal" ? "Normal" : "High"}
                  </button>
                ))}
              </div>
            </div>

            <p className="set-note">These options are applied on publish.</p>
          </aside>
        </div>
      </div>
    </>
  );
}

/* ---------------- Left sidebar source group ---------------- */
function SourceGroup({
  title,
  tone,
  icon,
  items,
  total,
  page,
  count,
  onPage,
  activeId,
  onPick,
  onRemove,
}: {
  title: string;
  tone: "news" | "announcement";
  icon: React.ReactNode;
  items: EventResponse[];
  total: number;
  page: number;
  count: number;
  onPage: (page: number) => void;
  activeId: number;
  onPick: (item: EventResponse) => void;
  onRemove: (item: EventResponse) => void;
}) {
  return (
    <div className="src-group">
      <div className={`src-group-head ${tone}`}>
        {icon}
        <span>{title}</span>
        <span className="src-count">{total}</span>
      </div>
      <div className="src-list">
        {items.map((it) => {
          const st = status(it.validUntil);
          return (
            <div key={it.id} className={`src-item${activeId === it.id ? " active" : ""}`}>
              <button className="src-open" onClick={() => onPick(it)} title="Edit">
                <span className="src-title">{it.title}</span>
                {st && <span className={`status ${st.kind}`}>{st.label}</span>}
              </button>
              <button className="src-del" onClick={() => onRemove(it)} aria-label="Delete" title="Delete">
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
        {total === 0 && <div className="src-empty">No records</div>}
      </div>
      {count > 1 && (
        <div className="src-pager">
          <button
            className="src-page-btn"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="src-page-info">
            {page} / {count}
          </span>
          <button
            className="src-page-btn"
            disabled={page >= count}
            onClick={() => onPage(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Right sidebar toggle ---------------- */
function Toggle({
  icon,
  label,
  on,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button type="button" className="set-row" onClick={() => onChange(!on)} aria-pressed={on}>
      <span className="set-ic">{icon}</span>
      <span className="set-label">{label}</span>
      <span className={`switch${on ? " on" : ""}`}>
        <span className="knob" />
      </span>
    </button>
  );
}

/* ---------------- Review preview (stage 4) ---------------- */
function ReviewCard({
  kind,
  form,
  settings,
  author,
  imageFile,
  videoFile,
}: {
  kind: Kind;
  form: typeof emptyForm;
  settings: Settings;
  author: string;
  imageFile: File | null;
  videoFile: File | null;
}) {
  const st = status(form.validUntil);
  const cover = imageFile
    ? URL.createObjectURL(imageFile)
    : form.image
    ? imageUrl(form.image)
    : null;

  useEffect(() => {
    return () => {
      if (imageFile && cover) URL.revokeObjectURL(cover);
    };
  }, [imageFile]);

  const chips = [
    settings.feature && "Featured",
    settings.pin && "Pinned",
    settings.comments && "Comments",
    `Priority: ${settings.priority === "low" ? "Low" : settings.priority === "normal" ? "Normal" : "High"}`,
  ].filter(Boolean) as string[];

  return (
    <div className="review">
      <span className="eyebrow">Preview</span>
      <div className="review-card">
        <div className="review-media">
          {cover ? (
            <img src={cover} alt="" />
          ) : videoFile || form.video ? (
            <span className="review-ph">
              <Film size={20} />
            </span>
          ) : (
            <span className="review-ph">
              {kind === "news" ? <Newspaper size={20} /> : <Megaphone size={20} />}
            </span>
          )}
        </div>
        <div className="review-body">
          <div className="li-head">
            <span className={`tag ${kind === "news" ? "news" : "announcement"}`}>
              {kind === "news" ? "News" : "Announcement"}
            </span>
            {st && <span className={`status ${st.kind}`}>{st.label}</span>}
          </div>
          <h3>{form.title || "Untitled"}</h3>
          <div className="review-byline">
            <span className="icon-text">
              <UserRound size={12} /> {author}
            </span>
            <span className="icon-text">
              <Clock size={12} /> {today()}
            </span>
            {form.location && (
              <span className="icon-text">
                <MapPin size={12} /> {form.location}
              </span>
            )}
          </div>
          {form.content && <p className="muted small">{form.content.slice(0, 140)}</p>}
        </div>
      </div>
      <div className="review-chips">
        {chips.map((c) => (
          <span key={c} className="rchip">
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Image/video picker with an inline preview, used across both editors. When
 *  editing, the item's existing media is shown until a new file is chosen. */
function MediaField({
  label,
  kind,
  file,
  onFile,
  currentUrl = null,
}: {
  label: string;
  kind: "image" | "video";
  file: File | null;
  onFile: (f: File | null) => void;
  currentUrl?: string | null;
}) {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const accept = kind === "image" ? "image/*" : "video/*";
  const hint =
    kind === "image"
      ? "Choose an image (PNG, JPG, WEBP · max 5MB)"
      : "Choose a video (MP4, WEBM, MOV · max 50MB)";

  const renderMedia = (src: string) =>
    kind === "image" ? <img src={src} alt="Preview" /> : <video src={src} muted playsInline />;

  return (
    <label>
      {label}
      <div className="file-field">
        {file && preview ? (
          <div className="file-preview">
            {renderMedia(preview)}
            <span className="file-name">{file.name}</span>
            <button
              type="button"
              className="file-clear"
              onClick={() => onFile(null)}
              aria-label="Remove file"
            >
              <X size={14} />
            </button>
          </div>
        ) : currentUrl ? (
          <div className="file-preview current">
            {renderMedia(currentUrl)}
            <span className="file-name">Current {kind}</span>
            <label className="file-replace">
              {kind === "image" ? <ImagePlus size={14} /> : <Film size={14} />} Replace
              <input
                type="file"
                accept={accept}
                onChange={(e) => onFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        ) : (
          <label className="file-drop">
            {kind === "image" ? <ImagePlus size={18} /> : <Film size={18} />}
            <span>{hint}</span>
            <input type="file" accept={accept} onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          </label>
        )}
      </div>
    </label>
  );
}
