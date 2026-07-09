import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  ExternalLink,
  MessageCircle,
  Newspaper,
  Send,
  Trash2,
} from "lucide-react";
import { CommentsApi, NewsApi } from "../api/events";
import type { CommentItem, EventResponse } from "../types";
import { imageUrl } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "../components/Toast";
import SiteHeader from "../components/SiteHeader";

function fmtDate(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function fmtWhen(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function readTime(text: string | null): number {
  const words = text?.trim().split(/\s+/).filter(Boolean).length ?? 0;
  return Math.max(1, Math.ceil(words / 180));
}

function toUrl(link: string): string {
  return /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`;
}

export default function NewsDetailPage() {
  const { key } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState<EventResponse | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  // Comments are keyed by the numeric id, which we only know once the item
  // resolves (the URL may carry a slug), so load them after the item arrives.
  const newsId = item?.id ?? 0;

  useEffect(() => {
    if (!key) return;
    setLoading(true);
    NewsApi.getByKey(key)
      .then((it) => {
        setItem(it);
        CommentsApi.list(it.id)
          .then(setComments)
          .catch(() => setComments([]));
      })
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [key]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setPosting(true);
    try {
      const created = await CommentsApi.add(newsId, text.trim());
      setComments((prev) => [created, ...prev]);
      setText("");
      toast.success("Comment posted");
    } catch {
      toast.error("Could not post your comment.");
    } finally {
      setPosting(false);
    }
  };

  const removeComment = (commentId: number) => {
    toast.confirm("Delete this comment?", async () => {
      try {
        await CommentsApi.remove(newsId, commentId);
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        toast.success("Comment deleted");
      } catch {
        toast.error("Could not delete the comment.");
      }
    });
  };

  return (
    <>
      <SiteHeader />
      <div className="page">

        <button className="btn ghost small icon-text back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={15} /> Back
        </button>

        {loading ? (
          <div className="empty">Loading…</div>
        ) : !item ? (
          <div className="empty">
            <span className="empty-icon">
              <Newspaper size={22} />
            </span>
            This news item could not be found.
          </div>
        ) : (
          <article className="detail reveal">
            <span className="tag news">News</span>
            <h1 className="detail-title">{item.title}</h1>
            <div className="detail-meta">
              <span className="meta-item">
                <CalendarDays size={14} /> {fmtDate(item.validUntil) ?? "No expiry"}
              </span>
              <span className="dot-sep" />
              <span className="meta-item">
                <Clock size={14} /> {readTime(item.content)} min read
              </span>
            </div>

            {item.video ? (
              <div className="detail-hero has-media">
                <video
                  src={imageUrl(item.video)}
                  poster={item.image ? imageUrl(item.image) : undefined}
                  controls
                  playsInline
                  preload="metadata"
                />
              </div>
            ) : item.image ? (
              <div className="detail-hero has-media">
                <img src={imageUrl(item.image)} alt={item.title} />
              </div>
            ) : (
              <div className="detail-hero">
                <Newspaper className="lead-ph-icon" size={72} />
              </div>
            )}

            <div className="detail-content">
              <p>{item.content}</p>
            </div>

            {item.link && (
              <a
                className="btn primary icon-text"
                href={toUrl(item.link)}
                target="_blank"
                rel="noreferrer noopener"
              >
                <ExternalLink size={15} /> Open full article
              </a>
            )}

            <section className="comments">
              <h2 className="comments-head">
                Comments <span className="count">{comments.length}</span>
              </h2>

              <form className="comment-form" onSubmit={submit}>
                <span className="field">
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Share your thoughts on this news…"
                    rows={3}
                    maxLength={2000}
                  />
                </span>
                <div className="comment-form-foot">
                  <span className="muted small">Posting as {user?.email}</span>
                  <button type="submit" className="btn primary icon-text" disabled={posting || !text.trim()}>
                    <Send size={15} /> {posting ? "Posting…" : "Post comment"}
                  </button>
                </div>
              </form>

              <div className="comment-list">
                {comments.length === 0 && (
                  <div className="empty">
                    <span className="empty-icon">
                      <MessageCircle size={22} />
                    </span>
                    No comments yet — be the first to share your thoughts.
                  </div>
                )}
                {comments.map((c) => (
                  <div key={c.id} className="comment">
                    <span className="comment-avatar">{c.author.charAt(0).toUpperCase()}</span>
                    <div className="comment-main">
                      <div className="comment-top">
                        <span className="comment-author">{c.author}</span>
                        <span className="comment-date">{fmtWhen(c.createdAt)}</span>
                      </div>
                      <p className="comment-text">{c.text}</p>
                    </div>
                    {(user?.email === c.author || user?.role === "ADMIN") && (
                      <button
                        className="comment-del"
                        onClick={() => removeComment(c.id)}
                        aria-label="Delete comment"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </article>
        )}
      </div>
    </>
  );
}
