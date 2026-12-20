import { describe, expect, it } from "vitest";
import { INGREDIENT, INGREDIENTS } from "../src/data/catalog";
import { coverageDays, deliversOn, roundUp, serviceLevel, simulate, takarOrder } from "../src/lib/inventory";
import { dayOf } from "../src/lib/time";
import { DEFAULT_WHAT_IF, buildBase, buildPlan } from "../src/lib/world";

const DAY = dayOf(2026, 12, 20);

describe("aturan belanja", () => {
  it("membulatkan ke kelipatan kemasan supplier", () => {
    expect(roundUp(0, 0.5)).toBe(0);
    expect(roundUp(1.2, 0.5)).toBe(1.5);
    expect(roundUp(10, 10)).toBe(10);
    expect(roundUp(10.01, 10)).toBe(20);
  });

  it("bahan kering hanya dikirim Senin dan Kamis, lalu menutup sampai kiriman berikutnya", () => {
    const beras = INGREDIENT.beras;
    const monday = dayOf(2026, 12, 21);
    expect(deliversOn(beras, monday)).toBe(true);
    expect(deliversOn(beras, monday + 1)).toBe(false);
    expect(coverageDays(beras, monday)).toHaveLength(3);
    expect(coverageDays(beras, monday + 3)).toHaveLength(4);
    expect(coverageDays(INGREDIENT.ayam, monday)).toHaveLength(1);
  });

  it("bahan cepat basi ditakar lebih ketat daripada bahan awet", () => {
    expect(serviceLevel(INGREDIENT.tauge).level).toBeLessThan(serviceLevel(INGREDIENT.beras).level);
    for (const ing of INGREDIENTS) {
      const s = serviceLevel(ing);
      expect(s.level).toBeGreaterThanOrEqual(0.6);
      expect(s.level).toBeLessThanOrEqual(0.98);
    }
  });

  it("pesanan tidak pernah negatif dan selalu kelipatan kemasan", () => {
    const sim = simulate("takar", DAY - 10, DAY);
    for (const log of sim.logs) {
      for (const line of log.orders) {
        expect(line.qty).toBeGreaterThanOrEqual(0);
        const packs = line.qty / INGREDIENT[line.ing].pack;
        expect(Math.abs(packs - Math.round(packs))).toBeLessThan(1e-6);
      }
    }
  });
});

describe("simulasi dapur", () => {
  it("tidak ada stok yang melewati tanggal basinya", () => {
    const sim = simulate("takar", DAY - 20, DAY);
    for (const batch of sim.stock) expect(batch.lastDay).toBeGreaterThan(DAY);
  });

  it("porsi terlayani tidak pernah melebihi permintaan", () => {
    const sim = simulate("gut", DAY - 20, DAY);
    for (const log of sim.logs) log.served.forEach((s, i) => expect(s).toBeLessThanOrEqual(log.demand[i]));
  });

  it.each([0, -45, -120, -210])("Takar membuang jauh lebih sedikit bahan daripada cara lama (geser %i hari)", (shift) => {
    const base = buildBase(DAY + shift);
    expect(base.takarTotals.waste).toBeLessThan(base.gutTotals.waste * 0.3);
    expect(base.accuracy.takar).toBeGreaterThan(base.accuracy.gut);
    // Menu habis tetap jarang: kurang dari 1% dari semua porsi yang dipesan pelanggan.
    expect(base.takarTotals.lost).toBeLessThan(base.takarTotals.revenue * 0.01);
  });
});

describe("rencana belanja besok", () => {
  const base = buildBase(DAY);

  it("total belanja sama dengan jumlah per supplier", () => {
    const plan = buildPlan(base, DEFAULT_WHAT_IF);
    const sum = plan.suppliers.reduce((s, g) => s + g.cost, 0);
    expect(plan.cost).toBeCloseTo(sum, 6);
    expect(plan.cost).toBeGreaterThan(0);
  });

  it("skenario ramai membuat belanja lebih banyak, skenario sepi lebih sedikit", () => {
    const normal = buildPlan(base, DEFAULT_WHAT_IF).cost;
    const busy = buildPlan(base, { weather: "auto", boost: 1.3 }).cost;
    const quiet = buildPlan(base, { weather: "auto", boost: 0.8 }).cost;
    expect(busy).toBeGreaterThan(normal);
    expect(quiet).toBeLessThan(normal);
  });

  it("hujan menambah porsi soto dan mengurangi es kopi", () => {
    const rain = buildPlan(base, { weather: "rain", boost: 1 });
    const dry = buildPlan(base, { weather: "dry", boost: 1 });
    const get = (plan: typeof rain, id: string) => plan.items.find((f) => f.item.id === id)!.forecast.mean;
    expect(get(rain, "soto")).toBeGreaterThan(get(dry, "soto"));
    expect(get(rain, "eskopi")).toBeLessThan(get(dry, "eskopi"));
  });

  it("pesanan Takar memperhitungkan stok yang masih segar", () => {
    const plan = buildPlan(base, DEFAULT_WHAT_IF);
    const lines = takarOrder(plan.stock, DAY, () => plan.items.map((f) => f.forecast));
    for (const line of lines) expect(line.qty).toBeLessThanOrEqual(Math.max(0, line.target - line.usable) + INGREDIENT[line.ing].pack + 1e-6);
  });

  it("hari sepi memunculkan bahan yang terancam basi beserta ide menunya", () => {
    const plan = buildPlan(base, { weather: "auto", boost: 0.8 });
    const risky = plan.expiring.filter((e) => e.surplus > 0);
    for (const r of risky) expect(r.idea).not.toBeNull();
  });
});
