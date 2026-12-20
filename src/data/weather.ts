import { hash, rng } from "../lib/rng";
import { dayParts } from "../lib/time";

/** Peluang hujan rata-rata per bulan di Yogyakarta (musim hujan November sampai Maret). */
const MONTH_RAIN = [0.72, 0.7, 0.62, 0.48, 0.3, 0.16, 0.1, 0.08, 0.14, 0.32, 0.6, 0.7];

export function seasonalRain(day: number): number {
  return MONTH_RAIN[dayParts(day).month - 1];
}

/** Cuaca sebenarnya pada hari itu: hujan sore atau tidak. Dibangkitkan dari tanggal. */
export function actualRain(day: number): boolean {
  return rng(hash("hujan", day))() < seasonalRain(day);
}

/**
 * Prakiraan peluang hujan yang terbit sehari sebelumnya (meniru prakiraan BMKG).
 * Prakiraan ini cukup bisa dipercaya tetapi tidak sempurna.
 */
export function rainForecast(day: number): number {
  const next = rng(hash("prakiraan", day));
  const base = seasonalRain(day);
  const signal = actualRain(day) ? 0.3 : -0.28;
  const noise = (next() - 0.5) * 0.3;
  const p = base + signal + noise;
  return Math.round(Math.min(0.95, Math.max(0.05, p)) * 20) / 20;
}
