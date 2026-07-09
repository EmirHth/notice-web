import { useEffect, useRef, useState } from "react";

/**
 * Animated number that counts up from zero to its target the first time it
 * scrolls into view. Accepts display strings like "1,000,000", "310 MW",
 * "$4.2M", "80+" or "1M ha" and preserves the prefix/suffix while animating
 * only the numeric part.
 */
interface Parsed {
  prefix: string;
  suffix: string;
  target: number;
  decimals: number;
  grouped: boolean;
}

function parse(value: string): Parsed | null {
  const m = value.match(/^([^\d]*?)([\d,]*\.?\d+)(.*)$/);
  if (!m) return null;
  const [, prefix, num, suffix] = m;
  const decimals = num.includes(".") ? num.split(".")[1].length : 0;
  return {
    prefix,
    suffix,
    target: parseFloat(num.replace(/,/g, "")),
    decimals,
    grouped: num.includes(","),
  };
}

function render(p: Parsed, n: number): string {
  const num = n.toLocaleString("en-US", {
    minimumFractionDigits: p.decimals,
    maximumFractionDigits: p.decimals,
    useGrouping: p.grouped,
  });
  return `${p.prefix}${num}${p.suffix}`;
}

export default function CountUp({
  value,
  duration = 1600,
  className,
}: {
  value: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const parsed = parse(value);
  const [display, setDisplay] = useState(parsed ? render(parsed, 0) : value);

  useEffect(() => {
    const el = ref.current;
    if (!parsed || !el) {
      setDisplay(value);
      return;
    }
    let done = false;
    const start = () => {
      if (done) return;
      done = true;
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(render(parsed, parsed.target * eased));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === "undefined") {
      start();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && start()),
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
