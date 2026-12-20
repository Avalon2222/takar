import { useCallback, useRef, useState } from "react";
import { axisRupiah, longDate, niceScale, number, rupiah, type Lang } from "../lib/format";
import { useDismissOutside, useWidth } from "./ui";

type Point = { day: number; actual?: number; mean?: number; low?: number; high?: number };

const PAD = { top: 16, right: 14, bottom: 30, left: 40 };

function Tooltip({ x, width, children }: { x: number; width: number; children: React.ReactNode }) {
  const left = Math.min(Math.max(x, 90), width - 90);
  return (
    <div className="tooltip" style={{ left }} role="status">
      {children}
    </div>
  );
}

/** Penjualan 14 hari terakhir + prediksi 7 hari dengan rentang wajar. */
export function WeekChart({ points, today, lang, labels }: { points: Point[]; today: number; lang: Lang; labels: { actual: string; predicted: string; band: string; today: string } }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const dismiss = useCallback(() => setHover(null), []);
  useDismissOutside(ref, hover !== null, dismiss);
  const height = width < 520 ? 220 : 260;
  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const maxValue = Math.max(...points.map((p) => Math.max(p.actual ?? 0, p.high ?? 0)));
  const scale = niceScale(maxValue * 1.05);
  const x = (i: number) => PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / scale.max) * innerH;
  const actualPath = points.map((p, i) => (p.actual === undefined ? null : `${x(i)},${y(p.actual)}`)).filter(Boolean);
  const firstFc = points.findIndex((p) => p.mean !== undefined);
  const fcPoints = points.map((p, i) => ({ p, i })).filter(({ p }) => p.mean !== undefined);
  const bridge = firstFc > 0 && points[firstFc - 1].actual !== undefined ? [`${x(firstFc - 1)},${y(points[firstFc - 1].actual!)}`] : [];
  const fcPath = [...bridge, ...fcPoints.map(({ p, i }) => `${x(i)},${y(p.mean!)}`)];
  const band = fcPoints.length
    ? `M${fcPoints.map(({ p, i }) => `${x(i)},${y(p.high!)}`).join("L")}L${[...fcPoints].reverse().map(({ p, i }) => `${x(i)},${y(p.low!)}`).join("L")}Z`
    : "";
  const todayIndex = points.findIndex((p) => p.day === today);
  const ticks: number[] = [];
  for (let v = 0; v <= scale.max + 1e-9; v += scale.step) ticks.push(v);
  const every = width < 520 ? 4 : 2;

  const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const i = Math.round(((px - PAD.left) / innerW) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };
  const hp = hover !== null ? points[hover] : null;

  return (
    <div className="chart" ref={ref}>
      <svg width={width} height={height} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)} role="img" aria-label={`${labels.actual} / ${labels.predicted}`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={PAD.left - 8} y={y(v) + 4} className="axis" textAnchor="end">
              {number(v, lang)}
            </text>
          </g>
        ))}
        {todayIndex >= 0 && (
          <g>
            <rect x={x(todayIndex)} y={PAD.top} width={width - PAD.right - x(todayIndex)} height={innerH} className="future-zone" />
            <line x1={x(todayIndex)} x2={x(todayIndex)} y1={PAD.top} y2={PAD.top + innerH} className="today-line" />
            <text x={x(todayIndex) + 6} y={PAD.top + 12} className="axis strong">
              {labels.today}
            </text>
          </g>
        )}
        {band && <path d={band} className="band" />}
        <polyline points={actualPath.join(" ")} className="line actual" />
        <polyline points={fcPath.join(" ")} className="line forecast" />
        {fcPoints.map(({ p, i }) => (
          <circle key={p.day} cx={x(i)} cy={y(p.mean!)} r={3.5} className="dot forecast" />
        ))}
        {points.map((p, i) =>
          i % every === (points.length - 1) % every ? (
            <text key={p.day} x={x(i)} y={height - 8} className="axis" textAnchor="middle">
              {longDate(p.day, lang).replace(/,.*/, "").slice(0, 3)} {new Date(p.day * 86_400_000).getUTCDate()}
            </text>
          ) : null,
        )}
        {hp && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="crosshair" />
            {hp.actual !== undefined && <circle cx={x(hover)} cy={y(hp.actual)} r={4.5} className="dot actual ring" />}
            {hp.mean !== undefined && <circle cx={x(hover)} cy={y(hp.mean)} r={4.5} className="dot forecast ring" />}
          </g>
        )}
      </svg>
      {hp && hover !== null && (
        <Tooltip x={x(hover)} width={width}>
          <strong>{longDate(hp.day, lang)}</strong>
          {hp.actual !== undefined && (
            <span>
              <i className="key actual" />
              {labels.actual}: {number(hp.actual, lang)}
            </span>
          )}
          {hp.mean !== undefined && (
            <span>
              <i className="key forecast" />
              {labels.predicted}: {number(hp.mean, lang)}
            </span>
          )}
          {hp.low !== undefined && (
            <span className="muted">
              {labels.band}: {number(hp.low, lang)}–{number(hp.high!, lang)}
            </span>
          )}
        </Tooltip>
      )}
    </div>
  );
}

/** Garis prediksi vs kenyataan selama 28 hari: kenyataan, Takar, dan tebakan cara lama. */
export function AccuracyChart({ rows, lang, labels }: { rows: { day: number; actual: number; takar: number; guess: number }[]; lang: Lang; labels: { actual: string; takar: string; guess: string } }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const dismiss = useCallback(() => setHover(null), []);
  useDismissOutside(ref, hover !== null, dismiss);
  const height = width < 520 ? 210 : 240;
  const innerW = width - PAD.left - PAD.right - (width < 520 ? 0 : 70);
  const innerH = height - PAD.top - PAD.bottom;
  const maxValue = Math.max(...rows.flatMap((r) => [r.actual, r.takar, r.guess]));
  const scale = niceScale(maxValue * 1.05);
  const x = (i: number) => PAD.left + (i / Math.max(1, rows.length - 1)) * innerW;
  const y = (v: number) => PAD.top + innerH - (v / scale.max) * innerH;
  const path = (key: "actual" | "takar" | "guess") => rows.map((r, i) => `${x(i)},${y(r[key])}`).join(" ");
  const ticks: number[] = [];
  for (let v = 0; v <= scale.max + 1e-9; v += scale.step) ticks.push(v);
  const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const i = Math.round(((event.clientX - rect.left - PAD.left) / innerW) * (rows.length - 1));
    setHover(Math.max(0, Math.min(rows.length - 1, i)));
  };
  const last = rows[rows.length - 1];
  const hr = hover !== null ? rows[hover] : null;
  const endLabels = width >= 520 && last
    ? (() => {
        const items = [
          { key: "actual", v: last.actual, label: labels.actual },
          { key: "takar", v: last.takar, label: labels.takar },
          { key: "guess", v: last.guess, label: labels.guess },
        ].sort((a, b) => b.v - a.v);
        let prev = -Infinity;
        return items.map((item) => {
          const yy = Math.max(y(item.v) + 4, prev + 14);
          prev = yy;
          return { ...item, y: yy };
        });
      })()
    : [];
  return (
    <div className="chart" ref={ref}>
      <svg width={width} height={height} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)} role="img" aria-label={`${labels.actual}, ${labels.takar}, ${labels.guess}`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={PAD.left + innerW} y1={y(v)} y2={y(v)} className="grid" />
            <text x={PAD.left - 8} y={y(v) + 4} className="axis" textAnchor="end">
              {number(v, lang)}
            </text>
          </g>
        ))}
        <polyline points={path("guess")} className="line guess" />
        <polyline points={path("actual")} className="line actual" />
        <polyline points={path("takar")} className="line takar" />
        {rows.map((r, i) =>
          i % 7 === (rows.length - 1) % 7 ? (
            <text key={r.day} x={x(i)} y={height - 8} className="axis" textAnchor="middle">
              {new Date(r.day * 86_400_000).getUTCDate()}/{new Date(r.day * 86_400_000).getUTCMonth() + 1}
            </text>
          ) : null,
        )}
        {endLabels.map((item) => (
          <text key={item.key} x={PAD.left + innerW + 8} y={item.y} className={`axis end-label ${item.key}`}>
            {item.label}
          </text>
        ))}
        {hr && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="crosshair" />
            <circle cx={x(hover)} cy={y(hr.actual)} r={4.5} className="dot actual ring" />
            <circle cx={x(hover)} cy={y(hr.takar)} r={4.5} className="dot takar ring" />
            <circle cx={x(hover)} cy={y(hr.guess)} r={4.5} className="dot guess ring" />
          </g>
        )}
      </svg>
      {hr && hover !== null && (
        <Tooltip x={x(hover)} width={width}>
          <strong>{longDate(hr.day, lang)}</strong>
          <span>
            <i className="key actual" />
            {labels.actual}: {number(hr.actual, lang)}
          </span>
          <span>
            <i className="key takar" />
            {labels.takar}: {number(hr.takar, lang)}
          </span>
          <span>
            <i className="key guess" />
            {labels.guess}: {number(hr.guess, lang)}
          </span>
        </Tooltip>
      )}
    </div>
  );
}

/** Batang berkelompok: bahan terbuang per minggu, cara lama vs Takar. */
export function WasteBars({ weeks, lang, labels }: { weeks: { label: string; old: number; takar: number }[]; lang: Lang; labels: { old: string; takar: string } }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const dismiss = useCallback(() => setHover(null), []);
  useDismissOutside(ref, hover !== null, dismiss);
  const height = 220;
  const pad = { ...PAD, left: 52 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const scale = niceScale(Math.max(...weeks.map((w) => Math.max(w.old, w.takar))) * 1.1);
  const y = (v: number) => pad.top + innerH - (v / scale.max) * innerH;
  const group = innerW / weeks.length;
  const bar = Math.min(34, group * 0.3);
  const ticks: number[] = [];
  for (let v = 0; v <= scale.max + 1e-9; v += scale.step) ticks.push(v);
  const barPath = (bx: number, top: number, w: number) => {
    const base = pad.top + innerH;
    const h = Math.max(0, base - top);
    const r = Math.min(4, h, w / 2);
    if (h <= 0.5) return `M${bx},${base}h${w}`;
    return `M${bx},${base}V${top + r}Q${bx},${top} ${bx + r},${top}H${bx + w - r}Q${bx + w},${top} ${bx + w},${top + r}V${base}Z`;
  };
  const hw = hover !== null ? weeks[hover] : null;
  return (
    <div className="chart" ref={ref}>
      <svg width={width} height={height} role="img" aria-label={`${labels.old} / ${labels.takar}`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={pad.left - 8} y={y(v) + 4} className="axis" textAnchor="end">
              {axisRupiah(v, lang)}
            </text>
          </g>
        ))}
        {weeks.map((w, i) => {
          const cx = pad.left + group * i + group / 2;
          return (
            <g key={w.label} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}>
              <rect x={pad.left + group * i} y={pad.top} width={group} height={innerH} fill="transparent" />
              <path d={barPath(cx - bar - 1, y(w.old), bar)} className="bar old" />
              <path d={barPath(cx + 1, y(w.takar), bar)} className="bar takar" />
              <text x={cx} y={height - 8} className="axis" textAnchor="middle">
                {w.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hw && hover !== null && (
        <Tooltip x={pad.left + group * hover + group / 2} width={width}>
          <strong>{hw.label}</strong>
          <span>
            <i className="key old" />
            {labels.old}: {rupiah(hw.old, lang)}
          </span>
          <span>
            <i className="key takar" />
            {labels.takar}: {rupiah(hw.takar, lang)}
          </span>
        </Tooltip>
      )}
    </div>
  );
}

/** Tangga penjelasan: dari rata-rata 4 minggu ke prediksi besok, satu faktor per baris. */
export function Waterfall({ start, steps, end, lang, labels }: { start: number; steps: { label: string; delta: number }[]; end: number; lang: Lang; labels: { start: string; end: string } }) {
  const rows: { label: string; from: number; to: number; kind: "base" | "rise" | "fall" | "end" }[] = [{ label: labels.start, from: 0, to: start, kind: "base" }];
  let level = start;
  for (const step of steps) {
    if (Math.abs(step.delta) < 0.25) continue;
    rows.push({ label: step.label, from: level, to: level + step.delta, kind: step.delta >= 0 ? "rise" : "fall" });
    level += step.delta;
  }
  rows.push({ label: labels.end, from: 0, to: end, kind: "end" });
  const max = Math.max(...rows.map((r) => Math.max(r.from, r.to))) * 1.08 || 1;
  const fmt = (v: number) => number(v, lang, Math.abs(v) < 10 ? 1 : 0);
  return (
    <div className="waterfall" role="table">
      {rows.map((row, i) => {
        const lo = Math.min(row.from, row.to);
        const hi = Math.max(row.from, row.to);
        const value = row.kind === "base" || row.kind === "end" ? fmt(row.to) : `${row.to >= row.from ? "+" : "−"}${fmt(Math.abs(row.to - row.from))}`;
        return (
          <div className={`wf-row ${row.kind}`} role="row" key={i}>
            <span className="wf-label" role="cell">
              {row.label}
            </span>
            <span className="wf-track" role="cell" aria-hidden="true">
              <span className="wf-bar" style={{ left: `${(lo / max) * 100}%`, width: `${Math.max(0.6, ((hi - lo) / max) * 100)}%` }} />
            </span>
            <span className="wf-value" role="cell">
              {value}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Sparkline({ values, highlightLast }: { values: number[]; highlightLast?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const w = 96;
  const h = 28;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * (w - 4) + 2},${h - 3 - ((v - min) / (max - min || 1)) * (h - 6)}`);
  const lastPt = pts[pts.length - 1]?.split(",").map(Number);
  return (
    <svg ref={ref} width={w} height={h} className="spark" aria-hidden="true">
      <polyline points={pts.join(" ")} />
      {highlightLast && lastPt && <circle cx={lastPt[0]} cy={lastPt[1]} r={3} />}
    </svg>
  );
}
