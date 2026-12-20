import { MENU, type MenuItem } from "../data/catalog";
import { isEve, isHoliday, isPayday, isSchoolBreak } from "../data/calendar";
import { TREND_START, demand } from "../data/sales";
import { actualRain } from "../data/weather";
import { normalCdf, solve } from "./stats";
import { dayParts } from "./time";

/**
 * Model prediksi per menu: regresi log-linear dengan regularisasi ridge.
 * log(porsi + 1) = konstanta + efek hari + gajian + libur + libur sekolah + hujan + tren.
 * Sederhana, cepat (jalan di HP), dan setiap angkanya bisa dijelaskan ke pemilik usaha.
 */
export const FEATURES = ["const", "mon", "tue", "wed", "thu", "fri", "sat", "payday", "holiday", "school", "rain", "trend"] as const;
export type Feature = (typeof FEATURES)[number];

export const TRAIN_DAYS = 364;

export function features(day: number, rain: number): number[] {
  const { dow } = dayParts(day);
  const x = [1, 0, 0, 0, 0, 0, 0, isPayday(day) ? 1 : 0, isHoliday(day) || isEve(day) ? 1 : 0, isSchoolBreak(day) ? 1 : 0, rain, (day - TREND_START) / 365];
  if (dow > 0) x[dow] = 1;
  return x;
}

export type Model = { item: MenuItem; beta: number[]; sigma: number; trainedThrough: number };

/** Melatih model satu menu dengan data sampai `through` (inklusif). */
export function fit(item: MenuItem, through: number, sales: (day: number, item: MenuItem) => number = demand): Model {
  const k = FEATURES.length;
  const XtX = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const Xty = new Array<number>(k).fill(0);
  const rows: { x: number[]; y: number }[] = [];
  for (let day = through - TRAIN_DAYS + 1; day <= through; day++) {
    const x = features(day, actualRain(day) ? 1 : 0);
    const y = Math.log(sales(day, item) + 1);
    rows.push({ x, y });
    for (let i = 0; i < k; i++) {
      Xty[i] += x[i] * y;
      for (let j = 0; j < k; j++) XtX[i][j] += x[i] * x[j];
    }
  }
  for (let i = 1; i < k; i++) XtX[i][i] += 0.8;
  const beta = solve(XtX, Xty);
  let sse = 0;
  for (const { x, y } of rows) {
    const e = y - dot(beta, x);
    sse += e * e;
  }
  return { item, beta, sigma: Math.sqrt(sse / Math.max(1, rows.length - k)), trainedThrough: through };
}

export function fitAll(through: number): Model[] {
  return MENU.map((item) => fit(item, through));
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export type Forecast = {
  mean: number;
  sd: number;
  /** Batas bawah dan atas rentang 80%. */
  low: number;
  high: number;
};

/**
 * Prediksi porsi untuk satu hari. Hujan masuk sebagai peluang dari prakiraan cuaca,
 * jadi hasilnya campuran dua kemungkinan: hari itu hujan atau cerah.
 */
export function predict(model: Model, day: number, rainChance: number, boost = 1): Forecast {
  const s2 = model.sigma * model.sigma;
  const mu1 = dot(model.beta, features(day, 1)) + Math.log(boost);
  const mu0 = dot(model.beta, features(day, 0)) + Math.log(boost);
  const p = Math.min(1, Math.max(0, rainChance));
  const m1 = Math.exp(mu1 + s2 / 2);
  const m0 = Math.exp(mu0 + s2 / 2);
  const mean = p * m1 + (1 - p) * m0 - 1;
  const second = p * Math.exp(2 * mu1 + 2 * s2) + (1 - p) * Math.exp(2 * mu0 + 2 * s2);
  const sd = Math.sqrt(Math.max(0, second - (mean + 1) ** 2));
  const cdf = (v: number) => {
    const z = Math.log(v + 1);
    return p * normalCdf((z - mu1) / model.sigma) + (1 - p) * normalCdf((z - mu0) / model.sigma);
  };
  const quantile = (q: number) => {
    let lo = 0;
    let hi = Math.max(10, mean * 6);
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (cdf(mid) < q) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  return { mean: Math.max(0, mean), sd, low: quantile(0.1), high: quantile(0.9) };
}

export type FactorId = "weekday" | "payday" | "holiday" | "school" | "weather" | "trend" | "boost" | "other";
export type Step = { id: FactorId; delta: number };

/**
 * Menjelaskan prediksi sebagai tangga: dari rata-rata 4 minggu terakhir,
 * lalu tiap faktor menambah atau mengurangi porsi sampai ke angka prediksi.
 */
export function explain(model: Model, day: number, rainChance: number, boost = 1): { start: number; steps: Step[]; end: number } {
  const recent: number[] = [];
  const avg = new Array<number>(FEATURES.length).fill(0);
  for (let d = model.trainedThrough - 27; d <= model.trainedThrough; d++) {
    recent.push(demand(d, model.item));
    const x = features(d, actualRain(d) ? 1 : 0);
    for (let i = 0; i < x.length; i++) avg[i] += x[i] / 28;
  }
  const start = recent.reduce((a, b) => a + b, 0) / recent.length;
  const x = features(day, rainChance);
  const b = model.beta;
  const effect = (indices: number[]) => Math.exp(indices.reduce((s, i) => s + b[i] * (x[i] - avg[i]), 0));
  const groups: [FactorId, number[]][] = [
    ["weekday", [1, 2, 3, 4, 5, 6]],
    ["payday", [7]],
    ["holiday", [8]],
    ["school", [9]],
    ["weather", [10]],
    ["trend", [11]],
  ];
  const end = predict(model, day, rainChance, boost).mean;
  const steps: Step[] = [];
  let level = start;
  for (const [id, idx] of groups) {
    const next = level * effect(idx);
    steps.push({ id, delta: next - level });
    level = next;
  }
  if (boost !== 1) {
    steps.push({ id: "boost", delta: level * (boost - 1) });
    level *= boost;
  }
  steps.push({ id: "other", delta: end - level });
  return { start, steps, end };
}
