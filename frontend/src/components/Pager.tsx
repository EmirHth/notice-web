import { ChevronLeft, ChevronRight } from "lucide-react";

/** Slice an array to the given 1-based page. */
export function pageSlice<T>(items: T[], page: number, size: number): T[] {
  const start = (page - 1) * size;
  return items.slice(start, start + size);
}

/** Number of pages for a list of the given length. */
export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

/** Compact page list with ellipses, e.g. 1 … 4 5 6 … 12. */
function compact(page: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(count - 1, page + 1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < count - 1) out.push("…");
  out.push(count);
  return out;
}

interface Props {
  page: number;
  count: number;
  onChange: (page: number) => void;
}

/** Prev / numbered / Next pagination control. Renders nothing for a single page. */
export default function Pager({ page, count, onChange }: Props) {
  if (count <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button
        className="pager-btn"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft size={15} /> Prev
      </button>
      <div className="pager-nums">
        {compact(page, count).map((n, i) =>
          n === "…" ? (
            <span key={`gap${i}`} className="pager-gap">
              …
            </span>
          ) : (
            <button
              key={n}
              className={n === page ? "pager-num active" : "pager-num"}
              aria-current={n === page ? "page" : undefined}
              onClick={() => onChange(n)}
            >
              {n}
            </button>
          )
        )}
      </div>
      <button
        className="pager-btn"
        disabled={page >= count}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        Next <ChevronRight size={15} />
      </button>
    </nav>
  );
}
