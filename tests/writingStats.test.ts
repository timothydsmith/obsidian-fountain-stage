import { describe, expect, it } from "vitest";
import type { ChartType } from "../src/charts/chart";
import { calendarChart } from "../src/charts/calendarChart";
import { addDays, byDay, draftRows, monthRows, weekday, writingTotals } from "../src/fountain/writingStats";

const days = [
  { date: "2026-11-20", words: 400, minutes: 50 },
  { date: "2026-11-30", words: -30, minutes: 20 },
  { date: "2026-12-07", words: 600, minutes: 60 },
  { date: "2026-12-12", words: 200, minutes: 25 },
  { date: "2026-12-13", words: 100, minutes: 10 },
];

const type: ChartType = { size: 10, smallSize: 9, measure: (text) => text.length * 6 };

describe("dates", () => {
  it("count days on and back, across months and years", () => {
    expect(addDays("2026-12-13", -6)).toBe("2026-12-07");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekday("2026-12-14")).toBe(0); // a Monday
    expect(weekday("2026-12-13")).toBe(6); // a Sunday
  });
});

describe("writing figures", () => {
  it("add up rows for the same day, in date order", () => {
    expect(
      byDay([
        { date: "2026-12-13", words: 10, minutes: 1 },
        { date: "2026-12-12", words: 5, minutes: 0 },
        { date: "2026-12-13", words: 3, minutes: 2 },
      ]),
    ).toEqual([
      { date: "2026-12-12", words: 5, minutes: 0 },
      { date: "2026-12-13", words: 13, minutes: 3 },
    ]);
  });

  it("total everything and the last seven days", () => {
    const { all, week } = writingTotals(days, "2026-12-13");
    expect(all).toEqual({ days: 5, words: 1270, minutes: 165 });
    expect(week).toEqual({ days: 3, words: 900, minutes: 95 });
  });

  it("give each month, latest first", () => {
    expect(monthRows(days)).toEqual([
      { month: "December 2026", days: 3, words: 900, minutes: 95 },
      { month: "November 2026", days: 2, words: 370, minutes: 70 },
    ]);
  });

  it("give each draft the days up to its freeze", () => {
    const rows = draftRows(days, [
      { title: "Draft 1", frozen: "2026-11-30" },
      { title: "Draft 2", frozen: "2026-12-12" },
      { title: "Draft 3", frozen: "2026-12-12" },
      { title: "Working draft" },
    ]);
    expect(rows.map((r) => [r.title, r.days, r.words, r.minutes])).toEqual([
      ["Draft 1", 2, 370, 70],
      ["Draft 2", 2, 800, 85],
      ["Draft 3", 0, 0, 0],
      ["Working draft", 1, 100, 10],
    ]);
  });
});

describe("calendarChart", () => {
  it("draws a square a day up to today, shaded by words, with a readout", () => {
    const chart = calendarChart(days, "2026-12-13", 400, type);
    const tips = chart.tips.map((t) => t.text);
    expect(tips).toContain("13 December 2026: 100 words, 10 min");
    expect(tips).toContain("30 November 2026: −30 words, 20 min");
    expect(tips).toContain("1 December 2026: no writing");
    // Nothing after today.
    expect(tips.some((t) => t.startsWith("14 December 2026"))).toBe(false);
    const ink = (text: string) => chart.rects[chart.tips.find((t) => t.text.startsWith(text))!.marks[0]].ink;
    expect(ink("30 November")).toBe("neutral");
    expect(ink("1 December")).toBe("empty");
    expect(ink("7 December")).toBe("shade5");
    for (const r of chart.rects) expect(r.x + r.width).toBeLessThanOrEqual(400.001);
  });

  it("shows only None in the legend for an empty log", () => {
    const chart = calendarChart([], "2026-12-13", 400, type);
    expect(chart.texts.map((t) => t.text)).toContain("None");
    expect(chart.texts.map((t) => t.text)).not.toContain("1");
    expect(chart.texts.map((t) => t.text)).not.toContain("No words added");
  });

  it("fits as many weeks as there's room for, up to a year", () => {
    const narrow = calendarChart(days, "2026-12-13", 200, type).tips.length;
    const wide = calendarChart(days, "2026-12-13", 2000, type).tips.length;
    expect(narrow).toBeLessThan(wide);
    expect(wide).toBe(52 * 7 + 7);
  });
});
