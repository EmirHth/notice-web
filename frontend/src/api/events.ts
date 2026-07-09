import { api } from "./client";
import type { CommentItem, EventResponse } from "../types";

/** Text + optional media for a news item or announcement. */
export interface ContentFields {
  title: string;
  content: string;
  validUntil: string | null;
  link?: string;
  location?: string;
  image?: File | null;
  video?: File | null;
}

function toFormData(fields: ContentFields): FormData {
  const fd = new FormData();
  fd.append("title", fields.title);
  if (fields.content) fd.append("content", fields.content);
  if (fields.validUntil) fd.append("validUntil", fields.validUntil);
  if (fields.link) fd.append("link", fields.link);
  if (fields.location) fd.append("location", fields.location);
  if (fields.image) fd.append("image", fields.image);
  if (fields.video) fd.append("video", fields.video);
  return fd;
}

export const NewsApi = {
  list: () => api.get<EventResponse[]>("/api/news").then((r) => r.data),
  get: (id: number) => api.get<EventResponse>(`/api/news/${id}`).then((r) => r.data),
  /** Resolve by slug (preferred) or numeric id. */
  getByKey: (key: string) =>
    api.get<EventResponse>(`/api/news/by/${encodeURIComponent(key)}`).then((r) => r.data),
  create: (fields: ContentFields) =>
    api.post<EventResponse>("/api/news", toFormData(fields)).then((r) => r.data),
  update: (id: number, fields: ContentFields) =>
    api.put<EventResponse>(`/api/news/${id}`, toFormData(fields)).then((r) => r.data),
  remove: (id: number) => api.delete(`/api/news/${id}`),
};

export const CommentsApi = {
  list: (newsId: number) =>
    api.get<CommentItem[]>(`/api/news/${newsId}/comments`).then((r) => r.data),
  add: (newsId: number, text: string) =>
    api.post<CommentItem>(`/api/news/${newsId}/comments`, { text }).then((r) => r.data),
  remove: (newsId: number, commentId: number) =>
    api.delete(`/api/news/${newsId}/comments/${commentId}`),
};

export const AnnouncementApi = {
  list: () => api.get<EventResponse[]>("/api/announcements").then((r) => r.data),
  create: (fields: ContentFields) =>
    api.post<EventResponse>("/api/announcements", toFormData(fields)).then((r) => r.data),
  update: (id: number, fields: ContentFields) =>
    api.put<EventResponse>(`/api/announcements/${id}`, toFormData(fields)).then((r) => r.data),
  remove: (id: number) => api.delete(`/api/announcements/${id}`),
};
