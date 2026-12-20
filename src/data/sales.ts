import { MENU, WEEK_SHAPE, type MenuItem } from "./catalog";
import { isEve, isHoliday, isPayday, isSchoolBreak } from "./calendar";
import { actualRain } from "./weather";
import { gaussian, hash, poisson, rng } from "../lib/rng";
import { dayOf, dayParts } from "../lib/time";

const TREND_ANCHOR = dayOf(2026, 1, 1);

/**
 * Permintaan sebenarnya (porsi) satu menu pada satu hari.
 * Angkanya fiktif tetapi polanya meniru kafe di kota wisata: akhir pekan, gajian,
 * libur panjang, dan hujan sore semuanya berpengaruh, ditambah keacakan harian.
 */
export function demand(day: number, item: MenuItem): number {
  const { dow } = dayParts(day);
  const holiday = isHoliday(day) || isEve(day);
  const school = isSchoolBreak(day);
  const rain = actualRain(day);
  const shock = Math.exp(0.07 * gaussian(rng(hash("ramai", day))));
  const next = rng(hash("menu", item.id, day));
  let mean = item.base * WEEK_SHAPE[dow];
  mean *= 1 + 0.11 * ((day - TREND_ANCHOR) / 365);
  if (isPayday(day)) mean *= 1.09;
  if (holiday) mean *= 1 + item.holiday;
  if (school) mean *= 1 + item.holiday * 0.55;
  if (isEve(day)) mean *= 1.18;
  if (rain) mean *= 1 + item.rain;
  mean *= shock * Math.exp(0.09 * gaussian(next));
  return poisson(mean, next);
}

export function dayDemand(day: number): number[] {
  return MENU.map((item) => demand(day, item));
}

export const TREND_START = TREND_ANCHOR;
