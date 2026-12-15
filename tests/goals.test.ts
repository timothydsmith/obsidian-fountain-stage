import { describe, expect, it } from "vitest";
import { daysLeft, daysText, pace, paceText, parseTargetDate, playTargetDate, todayText } from "../src/fountain/goals";
import { parseFountain } from "../src/fountain/parser";
import { playTargetEdits } from "../src/fountain/targets";

const byWords = { method: "words" as const, wordsPerMinute: 150, minutesPerPage: 1 };

const applyEdits = (text: string, edits: { from: number; to: number; insert: string }[]) =>
  [...edits].sort((a, b) => b.from - a.from).reduce((t, e) => t.slice(0, e.from) + e.insert + t.slice(e.to), text);

describe("target date", () => {
  it("reads dates written in full, short, American or ISO", () => {
    expect(parseTargetDate("1 March 2027")).toBe("2027-03-01");
    expect(parseTargetDate("1 Mar 2027")).toBe("2027-03-01");
    expect(parseTargetDate("March 1, 2027")).toBe("2027-03-01");
    expect(parseTargetDate("2027-03-01")).toBe("2027-03-01");
  });

  it("refuses what isn't a real date", () => {
    expect(parseTargetDate("31 February 2027")).toBeUndefined();
    expect(parseTargetDate("next Tuesday")).toBeUndefined();
    expect(parseTargetDate("1 Ma 2027")).toBeUndefined();
  });

  it("comes from the title page", () => {
    expect(playTargetDate(parseFountain("Title: My Play\nTarget: 90 min\nTarget date: 1 March 2027\n\nINT. ROOM\n"))).toBe("2027-03-01");
    expect(playTargetDate(parseFountain("Title: My Play\nTarget date: soon\n\nINT. ROOM\n"))).toBeUndefined();
  });

  it("is set and taken off with the play's target", () => {
    const script = "Title: My Play\n\nINT. ROOM\n";
    const set = applyEdits(script, playTargetEdits(script, parseFountain(script), 5400, "My Play", "2027-03-01"));
    expect(set).toBe("Title: My Play\nTarget: 1 h 30 min\nTarget date: 1 March 2027\n\nINT. ROOM\n");
    const off = applyEdits(set, playTargetEdits(set, parseFountain(set), null, "My Play", null));
    expect(off).toBe(script);
    // Without a date, the date is left as it was.
    const kept = applyEdits(set, playTargetEdits(set, parseFountain(set), 3600, "My Play"));
    expect(kept).toContain("Target date: 1 March 2027");
  });
});

describe("pace", () => {
  it("counts today and the day itself", () => {
    expect(daysLeft("2026-12-13", "2026-12-13")).toBe(1);
    expect(daysLeft("2026-12-13", "2026-12-14")).toBe(2);
    expect(daysLeft("2026-12-13", "2027-03-01")).toBe(79);
    expect(daysLeft("2026-12-13", "2026-12-12")).toBe(0);
  });

  it("spreads what's left to write over the days left", () => {
    // 30 minutes to write over 10 days: 3 min a day, 450 words at 150 a minute.
    const p = pace(3600, 5400, false, "2026-12-13", "2026-12-22", byWords);
    expect(p).toMatchObject({ kind: "pace", days: 10, seconds: 180, cut: false, words: 450 });
    expect(paceText(p)).toBe("3 min a day (about 450 words)");
    expect(daysText(p)).toBe("10 days to 22 December 2026");
  });

  it("says what to cut a day when it runs over", () => {
    const p = pace(6000, 5400, false, "2026-12-13", "2026-12-22", byWords);
    expect(paceText(p)).toBe("cut 1 min a day (about 150 words)");
  });

  it("gives pages a day when runtime comes from pages", () => {
    const p = pace(3600, 5400, false, "2026-12-13", "2026-12-22", { ...byWords, method: "pages" });
    expect(paceText(p)).toBe("3 min a day (about 3 pages)");
  });

  it("is on target, or past its date", () => {
    expect(paceText(pace(5400, 5400, true, "2026-12-13", "2026-12-22", byWords))).toBe("on target");
    const passed = pace(3600, 5400, false, "2026-12-23", "2026-12-22", byWords);
    expect(paceText(passed)).toBe("the target date has passed");
    expect(daysText(passed)).toBe("22 December 2026 has passed");
  });
});

describe("today's words", () => {
  it("are shown alone or against the goal", () => {
    expect(todayText(312, 0)).toBe("312 words today");
    expect(todayText(1, 0)).toBe("1 word today");
    expect(todayText(-8, 0)).toBe("−8 words today");
    expect(todayText(1312, 1500)).toBe("1,312 / 1,500 words today");
  });
});
