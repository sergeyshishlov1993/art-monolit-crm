import { describe, expect, it } from "vitest";
import { kyivToday, monthDays, orderDates, shiftMonth } from "./orderDates";

const today = "2026-12-15";
const overdue = (order: Parameters<typeof orderDates>[0]) => orderDates(order, today).map((d) => d.overdue);

describe("orderDates", () => {
  it("просрочка — со следующего дня, без дат ничего нет", () => {
    expect(orderDates({ status: "new" }, today)).toEqual([]);
    expect(overdue({ status: "new", readyDate: "2026-12-14", installDate: "2026-12-15" })).toEqual([true, false]);
  });
  it("на «Установке» готовность уже не просрочена, закрытый заказ — ничего", () => {
    const dates = { readyDate: "2026-12-01", installDate: "2026-12-02" };
    expect(overdue({ status: "installation", ...dates })).toEqual([false, true]);
    for (const order of [{ status: "completed" }, { status: "cancelled" }, { status: "new", archivedAt: "2026-12-03" }]) {
      expect(overdue({ ...order, ...dates })).toEqual([false, false]);
    }
  });
  it("установка показывается со временем", () =>
    expect(orderDates({ status: "new", installDate: "2026-12-16", installTime: "10:00" }, today)[0].day).toBe("16.12.2026 10:00"));
  it("«сегодня» — по Киеву", () => expect(kyivToday(new Date("2026-12-14T22:30:00Z"))).toBe("2026-12-15"));
});

describe("календарь", () => {
  it("целые недели с понедельника", () => {
    const days = monthDays("2026-12");
    expect([days[0], days.at(-1), days.length]).toEqual(["2026-11-30", "2027-01-03", 35]);
    expect(monthDays("2027-02")).toHaveLength(28);
  });
  it("переход через год", () => expect([shiftMonth("2026-12", 1), shiftMonth("2026-01", -1)]).toEqual(["2027-01", "2025-12"]));
});
