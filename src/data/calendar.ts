import { dayOf, dayParts } from "../lib/time";

/**
 * Kalender yang dipakai model: tanggal merah, cuti bersama, libur sekolah, dan masa gajian.
 * Daftar ini contoh untuk demo. Pada proyek nyata diambil dari kalender resmi tiap tahun.
 */
type Holiday = [string, string, string];

const HOLIDAYS: Holiday[] = [
  ["2025-01-01", "Tahun Baru", "New Year's Day"],
  ["2025-01-27", "Isra Mikraj", "Isra Mi'raj"],
  ["2025-01-29", "Tahun Baru Imlek", "Lunar New Year"],
  ["2025-03-29", "Nyepi", "Nyepi"],
  ["2025-03-31", "Idulfitri", "Eid al-Fitr"],
  ["2025-04-01", "Idulfitri", "Eid al-Fitr"],
  ["2025-04-02", "Cuti bersama Idulfitri", "Eid leave"],
  ["2025-04-03", "Cuti bersama Idulfitri", "Eid leave"],
  ["2025-04-18", "Wafat Yesus Kristus", "Good Friday"],
  ["2025-05-01", "Hari Buruh", "Labour Day"],
  ["2025-05-12", "Waisak", "Vesak"],
  ["2025-05-29", "Kenaikan Yesus Kristus", "Ascension Day"],
  ["2025-06-06", "Iduladha", "Eid al-Adha"],
  ["2025-06-27", "Tahun Baru Islam", "Islamic New Year"],
  ["2025-08-17", "HUT RI", "Independence Day"],
  ["2025-09-05", "Maulid Nabi", "Prophet's Birthday"],
  ["2025-12-25", "Natal", "Christmas Day"],
  ["2025-12-26", "Cuti bersama Natal", "Christmas leave"],
  ["2026-01-01", "Tahun Baru", "New Year's Day"],
  ["2026-01-16", "Isra Mikraj", "Isra Mi'raj"],
  ["2026-02-17", "Tahun Baru Imlek", "Lunar New Year"],
  ["2026-03-19", "Nyepi", "Nyepi"],
  ["2026-03-20", "Idulfitri", "Eid al-Fitr"],
  ["2026-03-21", "Idulfitri", "Eid al-Fitr"],
  ["2026-03-23", "Cuti bersama Idulfitri", "Eid leave"],
  ["2026-03-24", "Cuti bersama Idulfitri", "Eid leave"],
  ["2026-04-03", "Wafat Yesus Kristus", "Good Friday"],
  ["2026-05-01", "Hari Buruh", "Labour Day"],
  ["2026-05-14", "Kenaikan Yesus Kristus", "Ascension Day"],
  ["2026-05-27", "Iduladha", "Eid al-Adha"],
  ["2026-05-31", "Waisak", "Vesak"],
  ["2026-06-01", "Hari Lahir Pancasila", "Pancasila Day"],
  ["2026-06-16", "Tahun Baru Islam", "Islamic New Year"],
  ["2026-08-17", "HUT RI", "Independence Day"],
  ["2026-08-25", "Maulid Nabi", "Prophet's Birthday"],
  ["2026-12-24", "Cuti bersama Natal", "Christmas leave"],
  ["2026-12-25", "Natal", "Christmas Day"],
  ["2027-01-01", "Tahun Baru", "New Year's Day"],
  ["2027-01-05", "Isra Mikraj", "Isra Mi'raj"],
  ["2027-02-06", "Tahun Baru Imlek", "Lunar New Year"],
  ["2027-03-09", "Nyepi", "Nyepi"],
  ["2027-03-10", "Idulfitri", "Eid al-Fitr"],
  ["2027-03-11", "Idulfitri", "Eid al-Fitr"],
  ["2027-03-26", "Wafat Yesus Kristus", "Good Friday"],
  ["2027-05-01", "Hari Buruh", "Labour Day"],
  ["2027-05-06", "Kenaikan Yesus Kristus", "Ascension Day"],
  ["2027-05-17", "Iduladha", "Eid al-Adha"],
  ["2027-05-20", "Waisak", "Vesak"],
  ["2027-06-01", "Hari Lahir Pancasila", "Pancasila Day"],
  ["2027-08-17", "HUT RI", "Independence Day"],
  ["2027-12-25", "Natal", "Christmas Day"],
];

const holidayMap = new Map<number, { id: string; en: string }>();
for (const [iso, id, en] of HOLIDAYS) {
  const [y, m, d] = iso.split("-").map(Number);
  holidayMap.set(dayOf(y, m, d), { id, en });
}

export function holidayName(day: number): { id: string; en: string } | null {
  const fixed = holidayMap.get(day);
  if (fixed) return fixed;
  const { month, date } = dayParts(day);
  if (month === 1 && date === 1) return { id: "Tahun Baru", en: "New Year's Day" };
  if (month === 8 && date === 17) return { id: "HUT RI", en: "Independence Day" };
  if (month === 12 && date === 25) return { id: "Natal", en: "Christmas Day" };
  return null;
}

/** Tanggal merah, atau hari kejepit di antara tanggal merah dan akhir pekan. */
export function isHoliday(day: number): boolean {
  return holidayName(day) !== null;
}

/** Libur sekolah: akhir Juni sampai pertengahan Juli, dan 20 Desember sampai 4 Januari. */
export function isSchoolBreak(day: number): boolean {
  const { month, date } = dayParts(day);
  if (month === 12 && date >= 20) return true;
  if (month === 1 && date <= 4) return true;
  if (month === 6 && date >= 22) return true;
  if (month === 7 && date <= 12) return true;
  return false;
}

/** Masa gajian: tanggal 25 sampai tanggal 2 bulan berikutnya. */
export function isPayday(day: number): boolean {
  const { date } = dayParts(day);
  return date >= 25 || date <= 2;
}

/** Malam tahun baru dan malam Natal biasanya paling ramai untuk kafe di kota wisata. */
export function isEve(day: number): boolean {
  const { month, date } = dayParts(day);
  return month === 12 && (date === 24 || date === 31);
}
