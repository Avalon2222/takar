import { INGREDIENT, INGREDIENTS, MENU, SUPPLIERS, type IngredientId, type MenuItem, type SupplierId } from "../data/catalog";
import { holidayName, isEve, isPayday, isSchoolBreak } from "../data/calendar";
import { demand } from "../data/sales";
import { rainForecast } from "../data/weather";
import { ingredientNeed, simulate, takarOrder, type Batch, type DayLog, type MenuForecaster, type OrderLine, type SimResult } from "./inventory";
import { explain, fitAll, predict, type Forecast, type Model } from "./model";

export const HISTORY_DAYS = 28;
const WARM_UP = 7;

export type Weather = "auto" | "rain" | "dry";
/** Skenario "bagaimana kalau": cuaca, keramaian, dan hasil hitung stok dapur (stok opname). */
export type WhatIf = { weather: Weather; boost: number; stock?: Partial<Record<IngredientId, number>> };
export const DEFAULT_WHAT_IF: WhatIf = { weather: "auto", boost: 1 };

export type Totals = { waste: number; lost: number; spend: number; revenue: number; soldOut: number; topUps: number; wasteKg: number };

export type Base = {
  today: number;
  models: Model[];
  takar: SimResult;
  gut: SimResult;
  /** Statistik 28 hari terakhir. */
  takarTotals: Totals;
  gutTotals: Totals;
  /** Akurasi prediksi besok, 28 hari terakhir: 1 - WAPE. */
  accuracy: { takar: number; gut: number; days: number };
  history: { day: number; actual: number[] }[];
};

function totals(logs: DayLog[]): Totals {
  const out: Totals = { waste: 0, lost: 0, spend: 0, revenue: 0, soldOut: 0, topUps: 0, wasteKg: 0 };
  for (const log of logs) {
    out.waste += log.wasteValue;
    out.lost += log.lostRevenue;
    out.spend += log.spend;
    out.revenue += log.revenue;
    out.soldOut += log.served.filter((served, i) => served < log.demand[i]).length;
    out.topUps += log.topUps.length;
    for (const [id, amount] of Object.entries(log.waste) as [IngredientId, number][]) {
      if (INGREDIENT[id].unit.en === "kg" || INGREDIENT[id].unit.en === "litre") out.wasteKg += amount;
    }
  }
  return out;
}

/** Bagian yang berat dihitung sekali per hari: model, simulasi dua cara belanja, dan akurasi. */
export function buildBase(today: number): Base {
  const from = today - HISTORY_DAYS - WARM_UP + 1;
  const takar = simulate("takar", from, today);
  const gut = simulate("gut", from, today);
  const recent = (sim: SimResult) => sim.logs.slice(-HISTORY_DAYS);
  let errTakar = 0;
  let errGut = 0;
  let actualSum = 0;
  let days = 0;
  for (const log of recent(takar)) {
    const fc = takar.forecasts.get(log.day);
    if (!fc) continue;
    days++;
    MENU.forEach((item, i) => {
      const actual = log.demand[i];
      errTakar += Math.abs(fc[i].mean - actual);
      errGut += Math.abs(demand(log.day - 7, item) - actual);
      actualSum += actual;
    });
  }
  const history = recent(takar).map((log) => ({ day: log.day, actual: log.demand }));
  return {
    today,
    models: fitAll(today),
    takar,
    gut,
    takarTotals: totals(recent(takar)),
    gutTotals: totals(recent(gut)),
    accuracy: { takar: 1 - errTakar / actualSum, gut: 1 - errGut / actualSum, days },
    history,
  };
}

export type DayContext = {
  day: number;
  rainChance: number;
  holiday: { id: string; en: string } | null;
  eve: boolean;
  school: boolean;
  payday: boolean;
};

export function context(day: number, whatIf: WhatIf = DEFAULT_WHAT_IF, first = true): DayContext {
  const rainChance = first && whatIf.weather !== "auto" ? (whatIf.weather === "rain" ? 1 : 0) : rainForecast(day);
  return { day, rainChance, holiday: holidayName(day), eve: isEve(day), school: isSchoolBreak(day), payday: isPayday(day) };
}

export type ItemForecast = { item: MenuItem; forecast: Forecast; explain: ReturnType<typeof explain>; lastWeek: number };

export type PlanLine = OrderLine & { cost: number; reason: Reason };
export type Reason = { menus: { item: MenuItem; portions: number; share: number }[] };

export type SupplierOrder = { supplier: SupplierId; lines: PlanLine[]; cost: number };

export type ExpiringBatch = Batch & { daysLeft: number; expectedUse: number; surplus: number; value: number; idea: MenuItem | null; ideaPortions: number };

export type Plan = {
  tomorrow: number;
  ctx: DayContext;
  items: ItemForecast[];
  portions: { mean: number; low: number; high: number };
  revenue: number;
  week: { day: number; mean: number; low: number; high: number; ctx: DayContext }[];
  lines: PlanLine[];
  suppliers: SupplierOrder[];
  cost: number;
  stock: Batch[];
  expiring: ExpiringBatch[];
  /** Sama, untuk stok yang menumpuk kalau belanja cara lama. */
  oldExpiring: ExpiringBatch[];
  /** Perkiraan pemakaian tiap bahan besok. */
  tomorrowNeed: Record<IngredientId, number>;
  tonightWaste: { ing: IngredientId; qty: number; value: number }[];
};

/**
 * Hasil hitung stok dapur menggantikan angka sistem. Selisih lebih ditambahkan ke kiriman yang paling
 * cepat basi (biasanya sisa yang belum tercatat), selisih kurang dianggap sudah terpakai atau rusak.
 */
export function applyCount(source: Batch[], counted: Partial<Record<IngredientId, number>>, today: number): Batch[] {
  const stock = source.map((batch) => ({ ...batch }));
  for (const [id, target] of Object.entries(counted) as [IngredientId, number][]) {
    const own = stock.filter((b) => b.ing === id).sort((a, b) => a.lastDay - b.lastDay);
    const current = own.reduce((s, b) => s + b.qty, 0);
    let diff = target - current;
    if (diff > 0) {
      if (own.length > 0) own[0].qty += diff;
      else stock.push({ ing: id, qty: diff, arrived: today, lastDay: today + Math.max(1, Math.min(2, INGREDIENT[id].shelfLife - 1)) });
    } else {
      for (const batch of own) {
        if (diff >= 0) break;
        const take = Math.min(batch.qty, -diff);
        batch.qty -= take;
        diff += take;
      }
    }
  }
  return stock.filter((b) => b.qty > 1e-9).sort((a, b) => a.lastDay - b.lastDay);
}

/** Bahan yang basi dalam dua hari, berapa yang diperkirakan masih tersisa, dan ide menu untuk menghabiskannya. */
export function expiringOf(stock: Batch[], today: number, forecaster: MenuForecaster): ExpiringBatch[] {
  return stock
    .filter((batch) => batch.lastDay <= today + 2)
    .map((batch) => {
      const usableDays = [];
      for (let d = today + 1; d <= batch.lastDay; d++) usableDays.push(d);
      // Bahan yang lebih dulu basi dipakai lebih dulu, jadi pemakaian dihitung untuk batch ini dulu.
      const earlier = stock.filter((b) => b.ing === batch.ing && b.lastDay < batch.lastDay).reduce((s, b) => s + b.qty, 0);
      const use = usableDays.length ? ingredientNeed(batch.ing, usableDays, forecaster).mean : 0;
      const expectedUse = Math.max(0, Math.min(batch.qty, use - earlier));
      const surplus = Math.max(0, batch.qty - expectedUse);
      let idea: MenuItem | null = null;
      let best = 0;
      for (const item of MENU) {
        const q = item.recipe[batch.ing];
        if (q && q * item.base > best) {
          best = q * item.base;
          idea = item;
        }
      }
      const ideaPortions = idea && surplus > 0 ? Math.ceil(surplus / (idea.recipe[batch.ing] ?? 1)) : 0;
      return { ...batch, daysLeft: batch.lastDay - today, expectedUse, surplus, value: surplus * INGREDIENT[batch.ing].price, idea, ideaPortions };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft || b.value - a.value);

}

/** Rencana belanja malam ini untuk besok, termasuk skenario "bagaimana kalau". */
export function buildPlan(base: Base, whatIf: WhatIf = DEFAULT_WHAT_IF): Plan {
  const { today, models } = base;
  const tomorrow = today + 1;
  const ctx = context(tomorrow, whatIf);
  const cache = new Map<number, Forecast[]>();
  const forecastFor = (day: number): Forecast[] => {
    let list = cache.get(day);
    if (!list) {
      const c = context(day, whatIf, day === tomorrow);
      const boost = day === tomorrow ? whatIf.boost : 1;
      list = models.map((model) => predict(model, day, c.rainChance, boost));
      cache.set(day, list);
    }
    return list;
  };
  const forecaster: MenuForecaster = forecastFor;

  const tomorrowList = forecastFor(tomorrow);
  const items: ItemForecast[] = models.map((model, i) => ({
    item: model.item,
    forecast: tomorrowList[i],
    explain: explain(model, tomorrow, ctx.rainChance, whatIf.boost),
    lastWeek: demand(tomorrow - 7, model.item),
  }));

  const sumBand = (list: Forecast[]) => {
    const mean = list.reduce((s, f) => s + f.mean, 0);
    // Rentang total: simpangan dijumlah dengan anggapan hari ramai berlaku untuk semua menu.
    const spreadLow = list.reduce((s, f) => s + (f.mean - f.low), 0);
    const spreadHigh = list.reduce((s, f) => s + (f.high - f.mean), 0);
    return { mean, low: Math.max(0, mean - spreadLow * 0.75), high: mean + spreadHigh * 0.75 };
  };

  const week = Array.from({ length: 7 }, (_, k) => {
    const day = tomorrow + k;
    return { day, ...sumBand(forecastFor(day)), ctx: context(day, whatIf, k === 0) };
  });

  const stock = applyCount(base.takar.stock, whatIf.stock ?? {}, today);
  const order = takarOrder(stock, today, forecaster);
  const lines: PlanLine[] = order.map((line) => {
    const menus = MENU.flatMap((item, i) => {
      const q = item.recipe[line.ing];
      if (!q) return [];
      const portions = line.coverage.reduce((s, d) => s + forecastFor(d)[i].mean, 0);
      return [{ item, portions, share: q * portions }];
    });
    const total = menus.reduce((s, m) => s + m.share, 0) || 1;
    menus.forEach((m) => (m.share /= total));
    menus.sort((a, b) => b.share - a.share);
    return { ...line, cost: line.qty * INGREDIENT[line.ing].price, reason: { menus } };
  });

  const suppliers: SupplierOrder[] = SUPPLIERS.map((supplier) => {
    const own = lines.filter((line) => INGREDIENT[line.ing].supplier === supplier.id && line.qty > 0);
    return { supplier: supplier.id, lines: own, cost: own.reduce((s, l) => s + l.cost, 0) };
  }).filter((group) => group.lines.length > 0);

  const expiring = expiringOf(stock, today, forecaster);
  const tomorrowNeed = Object.fromEntries(INGREDIENTS.map((ing) => [ing.id, ingredientNeed(ing.id, [tomorrow], forecaster).mean])) as Record<IngredientId, number>;
  const oldExpiring = expiringOf(base.gut.stock.map((batch) => ({ ...batch })), today, forecaster);

  const last = base.takar.logs[base.takar.logs.length - 1];
  const tonightWaste = (Object.entries(last.waste) as [IngredientId, number][]).map(([ing, q]) => ({ ing, qty: q, value: q * INGREDIENT[ing].price }));

  const band = sumBand(tomorrowList);
  return {
    tomorrow,
    ctx,
    items,
    portions: band,
    revenue: tomorrowList.reduce((s, f, i) => s + f.mean * MENU[i].price, 0),
    week,
    lines,
    suppliers,
    cost: lines.reduce((s, l) => s + l.cost, 0),
    stock,
    expiring,
    oldExpiring,
    tomorrowNeed,
    tonightWaste,
  };
}

export function ingredientsSorted(): IngredientId[] {
  return INGREDIENTS.map((ing) => ing.id);
}
