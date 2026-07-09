import axios from "axios";

// Backend origin. In production (e.g. Vercel) set VITE_API_BASE to the public
// backend URL; locally it falls back to the dev server on :8080.
export const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8080";

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  // Required since axios 1.6: without this, the XSRF header is NOT sent on
  // cross-origin (5173 -> 8080) requests even though the cookie exists.
  withXSRFToken: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
});

let csrfInitialized = false;

/**
 * Fetches a CSRF token so the backend sets the XSRF-TOKEN cookie.
 * Axios then echoes it back in the X-XSRF-TOKEN header on mutating requests.
 */
export async function ensureCsrf(): Promise<void> {
  if (csrfInitialized) return;
  await api.get("/api/auth/csrf");
  csrfInitialized = true;
}

export function imageUrl(fileName: string): string {
  // Seeded/world content may reference a full external image URL; pass those through
  // untouched. Locally uploaded files are stored by name under /uploads/.
  if (/^https?:\/\//i.test(fileName)) return fileName;
  return `${API_BASE}/uploads/${fileName}`;
}
