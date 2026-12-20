import { INGREDIENT, INGREDIENTS, MENU, costPerServing, supplierOf, type Ingredient, type IngredientId } from "../data/catalog";
import { demand } from "../data/sales";
import { rainForecast } from "../data/weather";
import { fitAll, predict, type Model } from "./model";
import { normalQuantile } from "./stats";
import { dayParts } from "./time";

export type Batch = { ing: IngredientId; qty: number; arrived: number; lastDay: number };
export type Stock = Batch[];

const EPS = 1e-9;
export const TOP_UP_SHARE = 0.7;
export const TOP_UP_PREMIUM = 1.15;

export function lastUsableDay(ing: Ingredient, arrived: number): number {
  return arrived + ing.shelfLife - 1;
}

export function stockOf(stock: Stock, ing: IngredientId): number {
  return stock.reduce((sum, batch) => (batch.ing === ing ? sum + batch.qty : sum), 0);
}

export function roundUp(value: number, pack: number): number {
  if (value <= EPS) return 0;
  return Math.ceil(value / pack - 1e-6) * pack;
}

/** Apakah supplier bahan ini mengirim pada hari itu. */
export function deliversOn(ing: Ingredient, day: number): boolean {
  const days = supplierOf(ing.supplier).deliveryDays;
  return days.length === 0 || days.includes(dayParts(day).dow);
}

/** Hari-hari yang harus ditutup oleh kiriman yang datang pada `day`, sampai kiriman berikutnya. */
export function coverageDays(ing: Ingredient, day: number): number[] {
  const days = [day];
  for (let d = day + 1; d < day + 7 && !deliversOn(ing, d); d++) days.push(d);
  return days.slice(0, Math.max(1, ing.shelfLife));
}

/**
 * Target layanan per bahan dari rumus newsvendor: rugi kalau kurang (porsi tidak terjual)
 * dibanding rugi kalau lebih (bahan basi). Bahan awet boleh dilebihkan, bahan cepat basi tidak.
 */
export function serviceLevel(ing: Ingredient): { level: number; short: number; over: number } {
  let weight = 0;
  let markup = 0;
  for (const item of MENU) {
    const qty = item.recipe[ing.id];
    if (!qty) continue;
    const cost = costPerServing(item);
    const w = qty * item.base;
    weight += w;
    markup += w * ((item.price - cost) / cost);
  }
  const short = ing.price * (weight > 0 ? markup / weight : 1) * 3;
  const wasteChance = ing.shelfLife <= 2 ? 1 : ing.shelfLife <= 4 ? 0.75 : ing.shelfLife <= 14 ? 0.3 : 0.06;
  const over = ing.price * wasteChance;
  const level = Math.min(0.98, Math.max(0.95, short / (short + over)));
  return { level, short, over };
}

const SERVICE = Object.fromEntries(INGREDIENTS.map((ing) => [ing.id, serviceLevel(ing)])) as Record<IngredientId, ReturnType<typeof serviceLevel>>;

export type Need = { mean: number; sd: number };

/** Kebutuhan bahan dari prediksi menu: rata-rata dan simpangan, dijumlah per hari. */
export type MenuForecaster = (day: number) => { mean: number; sd: number }[];

export function ingredientNeed(ing: IngredientId, days: number[], forecast: MenuForecaster): Need {
  let mean = 0;
  let variance = 0;
  let linked = 0;
  for (const day of days) {
    const f = forecast(day);
    MENU.forEach((item, i) => {
      const qty = item.recipe[ing];
      if (!qty) return;
      mean += qty * f[i].mean;
      variance += (qty * f[i].sd) ** 2;
      linked += qty * f[i].sd;
    });
  }
  // Hari ramai biasanya ramai untuk semua menu, jadi simpangannya tidak saling meniadakan.
  return { mean, sd: Math.sqrt(0.4 * variance + 0.6 * linked * linked) };
}

export type OrderLine = {
  ing: IngredientId;
  qty: number;
  need: number;
  target: number;
  usable: number;
  onHand: number;
  level: number;
  coverage: number[];
};

/** Stok yang masih bisa terpakai sebelum basi, untuk hari-hari cakupan. */
function usableStock(stock: Stock, ing: IngredientId, days: number[], forecast: MenuForecaster): number {
  let total = 0;
  for (const batch of stock) {
    if (batch.ing !== ing) continue;
    const usefulDays = days.filter((d) => d <= batch.lastDay);
    if (usefulDays.length === days.length) total += batch.qty;
    else if (usefulDays.length > 0) total += Math.min(batch.qty, ingredientNeed(ing, usefulDays, forecast).mean);
  }
  return total;
}

/** Pesanan Takar malam ini (hari `day`) untuk kiriman besok pagi. */
export function takarOrder(stock: Stock, day: number, forecast: MenuForecaster): OrderLine[] {
  const lines: OrderLine[] = [];
  const delivery = day + 1;
  for (const ing of INGREDIENTS) {
    if (!deliversOn(ing, delivery)) continue;
    const coverage = coverageDays(ing, delivery);
    const need = ingredientNeed(ing.id, coverage, forecast);
    const level = SERVICE[ing.id].level;
    const target = need.mean + normalQuantile(level) * need.sd;
    const usable = usableStock(stock, ing.id, coverage, forecast);
    const qty = roundUp(Math.max(0, target - usable), ing.pack);
    lines.push({ ing: ing.id, qty, need: need.mean, target, usable, onHand: stockOf(stock, ing.id), level, coverage });
  }
  return lines;
}

/**
 * Cara lama: pemilik memesan "seperti biasanya", yaitu rata-rata pemakaian dua minggu terakhir
 * ditambah cadangan 30%, melirik stok seadanya, dan tidak memperhitungkan hari, cuaca, atau libur.
 */
export function gutOrder(stock: Stock, day: number, usedOn: (day: number, ing: IngredientId) => number): OrderLine[] {
  const lines: OrderLine[] = [];
  const delivery = day + 1;
  for (const ing of INGREDIENTS) {
    if (!deliversOn(ing, delivery)) continue;
    const coverage = coverageDays(ing, delivery);
    let usual = 0;
    for (let d = day - 13; d <= day; d++) usual += usedOn(d, ing.id) / 14;
    const need = usual * coverage.length;
    const onHand = stockOf(stock, ing.id);
    const target = need * 1.3;
    const qty = roundUp(Math.max(0, target - onHand * 0.3), ing.pack);
    lines.push({ ing: ing.id, qty, need, target, usable: onHand, onHand, level: 0, coverage });
  }
  return lines;
}

export type DayLog = {
  day: number;
  demand: number[];
  served: number[];
  revenue: number;
  lostRevenue: number;
  waste: Partial<Record<IngredientId, number>>;
  wasteValue: number;
  spend: number;
  used: Partial<Record<IngredientId, number>>;
  orders: OrderLine[];
  topUps: { ing: IngredientId; qty: number }[];
};

export type Policy = "takar" | "gut";

export type SimResult = { logs: DayLog[]; stock: Stock; forecasts: Map<number, { mean: number; sd: number }[]> };

/** Simulasi dapur hari demi hari: barang datang, dipakai urut yang paling cepat basi, sisa basi dibuang. */
export function simulate(policy: Policy, from: number, to: number): SimResult {
  let stock: Stock = [];
  const logs: DayLog[] = [];
  const used = new Map<string, number>();
  const models = new Map<number, Model[]>();
  const forecasts = new Map<number, { mean: number; sd: number }[]>();
  const modelFor = (day: number) => {
    const key = day - ((dayParts(day).dow + 6) % 7);
    let list = models.get(key);
    if (!list) {
      list = fitAll(key - 1);
      models.set(key, list);
    }
    return list;
  };
  const forecaster = (origin: number): MenuForecaster => (day) => {
    if (day === origin + 1 && forecasts.has(day)) return forecasts.get(day)!;
    const list = modelFor(origin).map((model) => predict(model, day, rainForecast(day)));
    if (day === origin + 1) forecasts.set(day, list);
    return list;
  };
  const usedOn = (day: number, ing: IngredientId) => {
    const key = `${day}:${ing}`;
    if (used.has(key)) return used.get(key)!;
    return MENU.reduce((sum, item) => sum + (item.recipe[ing] ?? 0) * demand(day, item), 0);
  };

  // Stok awal: cukup untuk sekitar dua hari.
  for (const ing of INGREDIENTS) {
    const twoDays = usedOn(from - 1, ing.id) + usedOn(from - 2, ing.id);
    const qty = roundUp(twoDays * (ing.shelfLife > 14 ? 3 : 0.7), ing.pack);
    stock.push({ ing: ing.id, qty, arrived: from - 1, lastDay: Math.max(from, lastUsableDay(ing, from - 1)) });
  }

  let pending: OrderLine[] = [];
  for (let day = from; day <= to; day++) {
    for (const line of pending) {
      if (line.qty > 0) stock.push({ ing: line.ing, qty: line.qty, arrived: day, lastDay: lastUsableDay(INGREDIENT[line.ing], day) });
    }
    stock.sort((a, b) => a.lastDay - b.lastDay);

    const wanted = MENU.map((item) => demand(day, item));
    const required: Partial<Record<IngredientId, number>> = {};
    MENU.forEach((item, i) => {
      for (const [id, qty] of Object.entries(item.recipe)) required[id as IngredientId] = (required[id as IngredientId] ?? 0) + (qty ?? 0) * wanted[i];
    });
    // Takar memantau penjualan siang hari: bahan yang mulai menipis dibeli susulan di pasar
    // (harga eceran sekitar 15% lebih mahal), tetapi biasanya terlambat untuk sebagian porsi.
    const topUps: { ing: IngredientId; qty: number }[] = [];
    let topUpSpend = 0;
    if (policy === "takar") {
      for (const [id, need] of Object.entries(required) as [IngredientId, number][]) {
        const gap = need - stockOf(stock, id);
        if (gap <= EPS) continue;
        const ing = INGREDIENT[id];
        const qty = roundUp(gap * TOP_UP_SHARE, ing.pack);
        if (qty <= 0) continue;
        stock.push({ ing: id, qty, arrived: day, lastDay: lastUsableDay(ing, day) });
        topUps.push({ ing: id, qty });
        topUpSpend += qty * ing.price * TOP_UP_PREMIUM;
      }
    }
    const ratio = (id: IngredientId) => {
      const need = required[id] ?? 0;
      return need <= EPS ? 1 : Math.min(1, stockOf(stock, id) / need);
    };
    const served = MENU.map((item, i) => {
      let f = 1;
      for (const id of Object.keys(item.recipe) as IngredientId[]) f = Math.min(f, ratio(id));
      return f >= 1 ? wanted[i] : Math.floor(wanted[i] * f);
    });

    const usedToday: Partial<Record<IngredientId, number>> = {};
    MENU.forEach((item, i) => {
      for (const [id, qty] of Object.entries(item.recipe)) usedToday[id as IngredientId] = (usedToday[id as IngredientId] ?? 0) + (qty ?? 0) * served[i];
    });
    for (const [id, amount] of Object.entries(usedToday) as [IngredientId, number][]) {
      used.set(`${day}:${id}`, amount);
      let left = amount;
      for (const batch of stock) {
        if (batch.ing !== id || left <= EPS) continue;
        const take = Math.min(batch.qty, left);
        batch.qty -= take;
        left -= take;
      }
    }

    const waste: Partial<Record<IngredientId, number>> = {};
    let wasteValue = 0;
    for (const batch of stock) {
      if (batch.lastDay <= day && batch.qty > EPS) {
        waste[batch.ing] = (waste[batch.ing] ?? 0) + batch.qty;
        wasteValue += batch.qty * INGREDIENT[batch.ing].price;
        batch.qty = 0;
      }
    }
    stock = stock.filter((batch) => batch.qty > EPS);

    const orders = policy === "takar" ? takarOrder(stock, day, forecaster(day)) : gutOrder(stock, day, usedOn);
    const spend = orders.reduce((sum, line) => sum + line.qty * INGREDIENT[line.ing].price, 0) + topUpSpend;
    pending = orders;

    let revenue = 0;
    let lostRevenue = 0;
    MENU.forEach((item, i) => {
      revenue += served[i] * item.price;
      lostRevenue += (wanted[i] - served[i]) * item.price;
    });
    logs.push({ day, demand: wanted, served, revenue, lostRevenue, waste, wasteValue, spend, used: usedToday, orders, topUps });
  }
  return { logs, stock, forecasts };
}
