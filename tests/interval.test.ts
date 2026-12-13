import { describe, expect, it } from "vitest";
import { findInterval, type IntervalScene } from "../src/fountain/interval";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { buildReport } from "../src/fountain/report";
import { intervalSummary, oneHalfOnly, reportMarkdown, sceneNumbers, setsSummary, showStretches } from "../src/fountain/reportMarkdown";
import { wordsTimeline } from "../src/fountain/runtime";
import { buildSets, settingOf } from "../src/fountain/sets";

const scene = (seconds: number | undefined, characters: string[] = [], act?: string): IntervalScene => ({ seconds, words: 10, characters, act });

describe("findInterval", () => {
  it("finds the scene break nearest halfway, and compares the halves", () => {
    const scenes = [scene(600, ["ANNA"]), scene(900, ["ANNA", "TOM"]), scene(300, ["TOM"]), scene(1200, ["TOM", "RUTH"])];
    const interval = findInterval(scenes, ["TOM", "ANNA", "RUTH"])!;
    // 600, 1500, 1800 of 3000: the break after the second scene is nearest halfway.
    expect(interval.nearest.after).toBe(1);
    expect(interval.nearest.first).toEqual({ seconds: 1500, scenes: 2, words: 20, characters: ["TOM", "ANNA"] });
    expect(interval.nearest.second).toEqual({ seconds: 1500, scenes: 2, words: 20, characters: ["TOM", "RUTH"] });
    expect(interval.nearest.onlyFirst).toEqual(["ANNA"]);
    expect(interval.nearest.onlySecond).toEqual(["RUTH"]);
    expect(interval.act).toBeUndefined();
  });

  it("gives the act break nearest halfway too, when it's another break", () => {
    const scenes = [scene(600, [], "ACT ONE"), scene(900, [], "ACT ONE"), scene(300, [], "ACT ONE"), scene(1200, [], "ACT TWO")];
    const interval = findInterval(scenes, [])!;
    expect(interval.nearest.after).toBe(1);
    expect(interval.act?.after).toBe(2);
    expect(interval.act?.first.seconds).toBe(1800);
  });

  it("leaves out the act break when it's the nearest break", () => {
    const scenes = [scene(600, [], "ACT ONE"), scene(900, [], "ACT ONE"), scene(1500, [], "ACT TWO")];
    expect(findInterval(scenes, [])?.act).toBeUndefined();
  });

  it("needs a runtime and two scenes", () => {
    expect(findInterval([scene(600)], [])).toBeUndefined();
    expect(findInterval([scene(600), scene(undefined)], [])).toBeUndefined();
    expect(findInterval([scene(0), scene(0)], [])).toBeUndefined();
  });
});

describe("settings", () => {
  it("reads the setting from a scene heading", () => {
    expect(settingOf("INT. KITCHEN - NIGHT")).toBe("KITCHEN");
    expect(settingOf("EXT. THE GARDEN - MOMENTS LATER")).toBe("THE GARDEN");
    expect(settingOf("INT./EXT. CAR - DAY")).toBe("CAR");
    expect(settingOf("SCENE TWO - THE GARDEN")).toBe("THE GARDEN");
    expect(settingOf("ACT ONE, SCENE 3: A railway station")).toBe("A railway station");
    expect(settingOf("Prologue. The beach, at dawn")).toBe("The beach, at dawn");
    expect(settingOf("THE KITCHEN")).toBe("THE KITCHEN");
    for (const none of ["SCENE ONE", "ACT TWO", "Scene 4.", "ACT I, SCENE II", "PROLOGUE"]) expect(settingOf(none), none).toBeUndefined();
  });

  it("finds each setting and the set changes, with scenes naming none where the scene before was", () => {
    const sets = buildSets([
      { title: "Before the first scene", seconds: 30, opening: true },
      { title: "SCENE ONE - THE KITCHEN", seconds: 100 },
      { title: "SCENE TWO", seconds: 200 },
      { title: "SCENE THREE - The Garden", seconds: 50 },
      { title: "SCENE FOUR - Kitchen.", seconds: 10 },
    ]);
    expect(sets.settings).toEqual([
      { name: "THE KITCHEN", scenes: [1, 2, 4], seconds: 310 },
      { name: "The Garden", scenes: [3], seconds: 50 },
    ]);
    expect(sets.stretches.map((s) => [s.setting, s.scenes, s.seconds])).toEqual([
      ["THE KITCHEN", [1, 2], 300],
      ["The Garden", [3], 50],
      ["THE KITCHEN", [4], 10],
    ]);
    expect(sets.changes).toBe(2);
    expect(sets.unplaced).toEqual([0]);
    expect(showStretches(sets)).toBe(true);
  });

  it("leaves out runtimes when a scene has none", () => {
    const sets = buildSets([{ title: "INT. A" }, { title: "INT. B", seconds: 5 }]);
    expect(sets.settings.map((s) => s.seconds)).toEqual([undefined, undefined]);
  });
});

describe("in the report", () => {
  const source = [
    ".ACT ONE",
    "",
    ".SCENE ONE - THE KITCHEN",
    "",
    "ANNA",
    "One two three four five six seven eight nine ten.",
    "",
    ".SCENE TWO",
    "",
    "TOM",
    "One two three four five six seven eight nine ten.",
    "",
    ".ACT TWO",
    "",
    ".SCENE ONE - THE GARDEN",
    "",
    "TOM",
    "One two three four five six seven eight nine ten.",
    "",
    "RUTH",
    "One two three four five six seven eight nine ten.",
  ].join("\n");
  const report = () => {
    const script = parseFountain(source);
    return buildReport(script, buildOutline(source), { wordsPerMinute: 60, timeline: wordsTimeline(script, 60) });
  };

  it("says where the interval goes, and between which acts", () => {
    const r = report();
    expect(intervalSummary(r)).toEqual(["The scene break nearest halfway is after 2. SCENE TWO, between ACT ONE and ACT TWO, at 20 s of 40 s (50%)."]);
    expect(oneHalfOnly(r.interval!.nearest)).toBe("Only in the first half: ANNA. Only in the second half: RUTH.");
  });

  it("sums up the settings", () => {
    const r = report();
    expect(setsSummary(r.sets, r.scenes)).toBe("2 settings, with 1 set change.");
    expect(sceneNumbers([0, 1, 2, 4], [...r.scenes, ...r.scenes.map((s) => ({ ...s, number: s.number + 3 }))])).toBe("1–3, 5");
  });

  it("writes both sections in the note", () => {
    const md = reportMarkdown(report(), { title: "X", date: "today", method: "the words spoken" });
    expect(md).toContain("## Interval");
    expect(md).toContain("| Runtime | 20 s | 20 s |");
    expect(md).toContain("## Settings");
    expect(md).toContain("| THE KITCHEN | 1–2 | 20 s |");
    // No setting comes back, so each stretch would only repeat a setting.
    expect(md).not.toContain("Each stretch");
  });

  it("explains how to name settings when no heading does", () => {
    const r = buildReport(parseFountain(".SCENE ONE\n\nANNA\nHi.\n"), buildOutline(".SCENE ONE\n\nANNA\nHi.\n"), { wordsPerMinute: 60 });
    expect(setsSummary(r.sets, r.scenes)).toMatch(/^No scene heading names a setting/);
  });
});
