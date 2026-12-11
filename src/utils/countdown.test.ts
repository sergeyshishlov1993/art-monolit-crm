import { describe, expect, it } from "vitest";
import { countdown } from "./countdown";

describe("countdown", () => {
  const now = new Date("2026-12-11T12:00:00Z").getTime();
  const at = (min: number) => new Date(now + min * 60_000);

  it("дни, часы, минуты и «пора звонить»", () => {
    expect(countdown(at(2 * 1440 + 180), now)).toBe("через 2 дн 3 ч");
    expect(countdown(at(65), now)).toBe("через 1 ч 05 мин");
    expect(countdown(at(4), now)).toBe("через 4 мин");
    expect(countdown(at(0.5), now)).toBe("через 1 мин");
    expect(countdown(at(0), now)).toBe("пора звонить");
    expect(countdown(at(-10), now)).toBe("пора звонить");
  });
});
