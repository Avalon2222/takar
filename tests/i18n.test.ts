import { describe, expect, it } from "vitest";
import { text } from "../src/lib/i18n";

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (typeof value === "function") return "fn";
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  return typeof value;
}

describe("teks dua bahasa", () => {
  it("Indonesia dan Inggris punya kunci yang sama", () => {
    expect(shape(text.en)).toEqual(shape(text.id));
  });

  it("tidak ada teks kosong", () => {
    const walk = (value: unknown): void => {
      if (typeof value === "string") expect(value.trim().length).toBeGreaterThan(0);
      else if (value && typeof value === "object") Object.values(value).forEach(walk);
    };
    walk(text.id);
    walk(text.en);
  });
});
