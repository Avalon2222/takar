import { describe, expect, it } from "vitest";
import { MENU } from "../src/data/catalog";
import { isHoliday, isPayday, isSchoolBreak } from "../src/data/calendar";
import { demand } from "../src/data/sales";
import { rainForecast } from "../src/data/weather";
import { explain, fit, predict } from "../src/lib/model";
import { normalCdf, normalQuantile, solve } from "../src/lib/stats";
import { dayOf } from "../src/lib/time";

const DAY = dayOf(2026, 12, 20);
const coffee = MENU.find((m) => m.id === "eskopi")!;
const soto = MENU.find((m) => m.id === "soto")!;

describe("statistik dasar", () => {
  it("kuantil normal adalah kebalikan dari CDF", () => {
    for (const p of [0.05, 0.2, 0.5, 0.8, 0.95]) expect(normalCdf(normalQuantile(p))).toBeCloseTo(p, 3);
  });

  it("solve menyelesaikan sistem linear", () => {
    const x = solve([[2, 1], [1, 3]], [5, 10]);
    expect(x[0]).toBeCloseTo(1, 6);
    expect(x[1]).toBeCloseTo(3, 6);
  });
});

describe("data fiktif", () => {
  it("penjualan sama setiap kali dibangkitkan", () => {
    expect(demand(DAY, coffee)).toBe(demand(DAY, coffee));
  });

  it("kalender mengenali Natal, libur sekolah, dan gajian", () => {
    expect(isHoliday(dayOf(2026, 12, 25))).toBe(true);
    expect(isSchoolBreak(dayOf(2026, 12, 28))).toBe(true);
    expect(isSchoolBreak(dayOf(2026, 10, 10))).toBe(false);
    expect(isPayday(dayOf(2026, 12, 27))).toBe(true);
    expect(isPayday(dayOf(2026, 12, 15))).toBe(false);
  });

  it("prakiraan hujan selalu berupa peluang 5% sampai 95%", () => {
    for (let d = DAY - 60; d < DAY + 7; d++) {
      const p = rainForecast(d);
      expect(p).toBeGreaterThanOrEqual(0.05);
      expect(p).toBeLessThanOrEqual(0.95);
    }
  });
});

describe("model prediksi", () => {
  const coffeeModel = fit(coffee, DAY);
  const sotoModel = fit(soto, DAY);

  it("belajar bahwa Sabtu lebih ramai dari Senin", () => {
    // Indeks fitur: 1 = Senin, 6 = Sabtu.
    expect(coffeeModel.beta[6]).toBeGreaterThan(coffeeModel.beta[1]);
  });

  it("belajar arah pengaruh hujan: es kopi turun, soto naik", () => {
    expect(coffeeModel.beta[10]).toBeLessThan(0);
    expect(sotoModel.beta[10]).toBeGreaterThan(0);
  });

  it("belajar bahwa tanggal merah menaikkan penjualan", () => {
    expect(coffeeModel.beta[8]).toBeGreaterThan(0);
  });

  it("rentang prediksi mengapit rata-ratanya", () => {
    const f = predict(coffeeModel, DAY + 1, 0.5);
    expect(f.low).toBeLessThan(f.mean);
    expect(f.high).toBeGreaterThan(f.mean);
    expect(f.sd).toBeGreaterThan(0);
  });

  it("skenario keramaian menaikkan prediksi sebesar faktornya", () => {
    const normal = predict(coffeeModel, DAY + 1, 0.5).mean;
    const busy = predict(coffeeModel, DAY + 1, 0.5, 1.3).mean;
    expect(busy / normal).toBeGreaterThan(1.25);
    expect(busy / normal).toBeLessThan(1.35);
  });

  it("penjelasan tangga berakhir tepat di angka prediksi", () => {
    const e = explain(coffeeModel, DAY + 1, 0.7);
    const total = e.start + e.steps.reduce((s, step) => s + step.delta, 0);
    expect(total).toBeCloseTo(e.end, 6);
    expect(e.end).toBeCloseTo(predict(coffeeModel, DAY + 1, 0.7).mean, 6);
  });

  it("prediksi besok rata-rata lebih akurat daripada menyalin minggu lalu", () => {
    let errModel = 0;
    let errNaive = 0;
    for (let d = DAY - 56; d < DAY; d += 7) {
      const models = MENU.map((item) => fit(item, d));
      for (let k = 1; k <= 7; k++) {
        const day = d + k;
        models.forEach((model, i) => {
          const actual = demand(day, MENU[i]);
          errModel += Math.abs(predict(model, day, rainForecast(day)).mean - actual);
          errNaive += Math.abs(demand(day - 7, MENU[i]) - actual);
        });
      }
    }
    expect(errModel).toBeLessThan(errNaive * 0.85);
  });
});
