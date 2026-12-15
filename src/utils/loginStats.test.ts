import { describe, expect, it } from "vitest";
import { loginBuckets } from "./loginStats";

const now = new Date(2026, 11, 15, 11, 30);
const at = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString();

describe("loginBuckets", () => {
  it("24 часа — по часам, старое отброшено", () => {
    const r = loginBuckets([{ hour: at(15, 11), ok: 1, failed: 2 }, { hour: at(14, 12), ok: 3, failed: 0 }, { hour: at(14, 11), ok: 9, failed: 9 }], 1, now);
    expect(r.labels).toHaveLength(24);
    expect([r.labels[0], r.labels[23]]).toEqual(["12:00", "11:00"]);
    expect([r.ok[0], r.ok[23], r.failed[23]]).toEqual([3, 1, 2]);
    expect(r.ok.reduce((a, b) => a + b)).toBe(4);
  });

  it("7 дней — часы одного дня складываются, пустые дни — ноль", () => {
    const r = loginBuckets([{ hour: at(14, 1), ok: 1, failed: 5 }, { hour: at(14, 23), ok: 2, failed: 5 }], 7, now);
    expect(r.labels).toEqual(["09.12", "10.12", "11.12", "12.12", "13.12", "14.12", "15.12"]);
    expect(r.ok).toEqual([0, 0, 0, 0, 0, 3, 0]);
    expect(r.failed[5]).toBe(10);
  });
});
