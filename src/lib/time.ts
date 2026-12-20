/** Semua waktu di Takar memakai WIB (UTC+7), di mana pun halaman dibuka. */
export const DAY_MS = 86_400_000;
const WIB_OFFSET_MS = 7 * 3_600_000;

export type Clock = { day: number; minute: number };

/** Hari (jumlah hari sejak 1 Jan 1970) dan menit berjalan menurut WIB. */
export function nowWib(ms: number = Date.now()): Clock {
  const shifted = ms + WIB_OFFSET_MS;
  const day = Math.floor(shifted / DAY_MS);
  return { day, minute: Math.floor((shifted - day * DAY_MS) / 60_000) };
}

export function dayParts(day: number): { year: number; month: number; date: number; dow: number } {
  const d = new Date(day * DAY_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, date: d.getUTCDate(), dow: d.getUTCDay() };
}

export function dayOf(year: number, month: number, date: number): number {
  return Math.floor(Date.UTC(year, month - 1, date) / DAY_MS);
}
