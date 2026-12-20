import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo-mark">
      <rect width="40" height="40" rx="11" fill="var(--logo-bg)" />
      <path d="M11 12h18l-2.2 17.2a3 3 0 0 1-3 2.6h-7.6a3 3 0 0 1-3-2.6Z" fill="none" stroke="var(--logo-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M13.4 18.5h6M13.9 23h4.2" stroke="var(--logo-ink)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12.2 26.4c3.4-2 6.6 1.6 10 0s4.4-.8 5.4 0" fill="none" stroke="var(--logo-accent)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const PATHS: Record<string, string> = {
  rain: "M7 15a4 4 0 0 1 .5-8A5.5 5.5 0 0 1 18 8.5a3.5 3.5 0 0 1-.5 6.5M8 18l-1 2M12 18l-1 2M16 18l-1 2",
  sun: "M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10ZM12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  calendar: "M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4",
  school: "M3 9l9-5l9 5l-9 5ZM7 11v5c3 2.5 7 2.5 10 0v-5",
  wallet: "M4 7h15v12H4ZM4 7l11-3v3M15 13h4",
  party: "M4 20l5-13l8 8ZM14 4l1 2M19 9l2-1M17 5l2-2",
  send: "M4 12l16-8l-6 16l-3-7Z",
  chart: "M4 19h16M7 16v-5M12 16V7M17 16v-8",
  box: "M4 8l8-4l8 4v8l-8 4l-8-4ZM4 8l8 4l8-4M12 12v8",
  leaf: "M5 19c0-8 5-13 15-14c0 9-5 15-13 14M5 19l7-7",
  gear: "M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6ZM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
  check: "M5 12.5l4.5 4.5L19 7.5",
  chevron: "M9 6l6 6l-6 6",
  clock: "M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16ZM12 8v4l3 2",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  sunSmall: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8ZM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1 1M17.4 17.4l1 1M5.6 18.4l1-1M17.4 6.6l1-1",
  wa: "M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.4ZM9.5 9.5c.3 2 2 3.8 4.5 4.6l1-1.3l1.8.9",
  copy: "M8 8h11v11H8ZM5 15V5h10",
  alert: "M12 4l9 16H3ZM12 10v4M12 17v.5",
  spark: "M12 3l2 6l6 2l-6 2l-2 6l-2-6l-6-2l6-2Z",
  arrow: "M5 12h14M13 6l6 6l-6 6",
  github: "M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2c2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2a4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6c-.6.6-.6 1.2-.5 2V21",
};

export function Icon({ name, size = 18 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="icon">
      <path d={PATHS[name] ?? PATHS.spark} />
    </svg>
  );
}

export function Segmented<T extends string | number>({ label, value, options, onChange, compact }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; compact?: boolean }) {
  return (
    <div className={`segmented${compact ? " compact" : ""}`} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button key={String(option.value)} type="button" role="radio" aria-checked={option.value === value} className={option.value === value ? "on" : ""} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Card({ title, sub, children, className, actions, id }: { title?: ReactNode; sub?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode; id?: string }) {
  return (
    <section className={`card ${className ?? ""}`} id={id}>
      {(title || actions) && (
        <header className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p className="muted">{sub}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/** Lebar elemen dalam piksel, mengikuti perubahan ukuran layar. */
export function useWidth<T extends HTMLElement>(fallback = 640): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth || fallback);
    const observer = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w > 0) setWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fallback]);
  return [ref, width];
}

/** Menutup tooltip saat pengguna mengetuk di luar grafik (penting di HP). */
export function useDismissOutside(ref: React.RefObject<HTMLElement | null>, active: boolean, onDismiss: () => void) {
  useEffect(() => {
    if (!active) return;
    const handler = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onDismiss();
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [ref, active, onDismiss]);
}

/** Angka yang bergerak halus ke nilai barunya. */
export function useTween(target: number, duration = 650): number {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const origin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - k) ** 3;
      const v = origin + (target - origin) * eased;
      setValue(v);
      from.current = v;
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}
