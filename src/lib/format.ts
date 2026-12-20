import { DAY_MS } from "./time";

export type Lang = "id" | "en";

const LOCALE: Record<Lang, string> = { id: "id-ID", en: "en-US" };

export function number(value: number, lang: Lang, digits = 0): string {
  return value.toLocaleString(LOCALE[lang], { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function rupiah(value: number, lang: Lang): string {
  return `Rp ${number(Math.round(value), lang)}`;
}

/** Rp 264,1 jt (Indonesia) atau Rp 264.1M (Inggris). */
export function rupiahCompact(value: number, lang: Lang): string {
  const abs = Math.abs(value);
  const units: [number, string, string][] = [
    [1e9, " M", "B"],
    [1e6, " jt", "M"],
    [1e3, " rb", "K"],
  ];
  for (const [size, id, en] of units) {
    if (abs >= size) {
      const scaled = value / size;
      const digits = size === 1e3 ? 0 : Math.abs(scaled) < 10 ? 2 : 1;
      return `Rp ${number(scaled, lang, digits)}${lang === "id" ? id : en}`;
    }
  }
  return rupiah(value, lang);
}

/** Label sumbu yang ringkas tanpa nol di belakang koma: 5 jt, 2,5 jt, 500 rb. */
export function axisRupiah(value: number, lang: Lang): string {
  if (value === 0) return "0";
  const units: [number, string, string][] = [
    [1e9, " M", "B"],
    [1e6, " jt", "M"],
    [1e3, " rb", "K"],
  ];
  for (const [size, id, en] of units) {
    if (Math.abs(value) >= size) return `${(value / size).toLocaleString(LOCALE[lang], { maximumFractionDigits: 1 })}${lang === "id" ? id : en}`;
  }
  return number(value, lang);
}

export function percent(value: number, lang: Lang, digits = 1): string {
  return `${number(value * 100, lang, digits)}%`;
}

/** Perubahan bertanda, misalnya +12,4% atau −3,1%. */
export function signedPercent(value: number, lang: Lang): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${number(Math.abs(value) * 100, lang, 1)}%`;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(lang: Lang, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = lang + JSON.stringify(options);
  let found = formatters.get(key);
  if (!found) {
    found = new Intl.DateTimeFormat(LOCALE[lang], { ...options, timeZone: "UTC" });
    formatters.set(key, found);
  }
  return found;
}

export function shortDate(day: number, lang: Lang): string {
  return formatter(lang, { day: "numeric", month: "short" }).format(day * DAY_MS);
}

export function longDate(day: number, lang: Lang): string {
  return formatter(lang, { weekday: "short", day: "numeric", month: "short" }).format(day * DAY_MS);
}

export function fullDate(day: number, lang: Lang): string {
  return formatter(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(day * DAY_MS);
}

export function clockTime(minute: number): string {
  const hours = Math.floor(minute / 60);
  return `${String(hours).padStart(2, "0")}.${String(minute % 60).padStart(2, "0")}`;
}

/** Nama hari singkat, indeks 0 = Minggu. */
export function weekdayName(dow: number, lang: Lang): string {
  return formatter(lang, { weekday: "short" }).format((3 + dow) * DAY_MS);
}

/** Batas atas sumbu yang bulat beserta jarak antargaris. */
export function niceScale(max: number, ticks = 4): { max: number; step: number } {
  if (max <= 0) return { max: 1, step: 1 };
  const rough = max / ticks;
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  const step = (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * power;
  return { max: Math.ceil(max / step) * step, step };
}

/** Jumlah bahan yang enak dibaca: 2,5 kg, 40 butir, 0,75 kg. */
export function qty(value: number, lang: Lang): string {
  const rounded = Math.round(value * 100) / 100;
  const digits = Number.isInteger(rounded) ? 0 : Number.isInteger(rounded * 10) ? 1 : 2;
  return number(rounded, lang, digits);
}

export function dayMonth(day: number, lang: Lang): string {
  return formatter(lang, { weekday: "long", day: "numeric", month: "long" }).format(day * DAY_MS);
}
