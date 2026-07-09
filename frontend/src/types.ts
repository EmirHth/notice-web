export type EventType = "NEWS" | "ANNOUNCEMENT";

export interface AppUser {
  email: string;
  role: "ADMIN" | "USER";
}

export interface EventResponse {
  id: number;
  type: EventType;
  title: string;
  slug: string | null;
  content: string | null;
  validUntil: string | null;
  link: string | null;
  image: string | null;
  video: string | null;
  location: string | null;
}

export interface NewsRequest {
  title: string;
  content: string;
  validUntil: string | null;
  link: string;
}

export interface CommentItem {
  id: number;
  author: string;
  text: string;
  createdAt: string;
}
