import { describe, expect, it } from "vitest";
import type { ChartType } from "../src/charts/chart";
import { journeyChart, partText } from "../src/charts/journeyChart";
import { buildJourney, journeySummary, speakerAt } from "../src/fountain/journey";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { buildReport } from "../src/fountain/report";

const scenes = [
  "Title: Journey",
  "",
  "INT. KITCHEN - DAY",
  "",
  "ANNA",
  "One two three four.",
  "",
  "TOM",
  "(quietly)",
  "Five six.",
  "",
  "INT. HALL - NIGHT",
  "",
  "TOM is asleep in a chair.",
  "",
  "ANNA",
  "Seven eight.",
  "",
  "INT. GARDEN - DAY",
  "",
  "ANNA",
  "Nine.",
  "",
].join("\n");

const withActs = ["Title: Journey", "", ".ACT ONE", "", "INT. KITCHEN - DAY", "", "ANNA", "One two three.", "", "TOM", "Four.", "", ".ACT TWO", "", "INT. HALL - NIGHT", "", "TOM", "Five six.", ""].join("\n");

const reportOf = (text: string) => buildReport(parseFountain(text), buildOutline(text), { wordsPerMinute: 150 });

/** Every character the same width, so layout is easy to reason about. */
const type: ChartType = { size: 10, smallSize: 9, measure: (text) => text.length * 6 };

describe("buildJourney", () => {
  it("gathers a character's speeches, in order, with their parentheticals", () => {
    const script = parseFountain(scenes);
    const report = reportOf(scenes);
    const tom = buildJourney(script, report, "TOM");
    expect(tom.speeches).toHaveLength(1);
    expect(tom.speeches[0].parts).toEqual([
      { text: "(quietly)", parenthetical: true },
      { text: "Five six.", parenthetical: false },
    ]);
    expect(tom.speeches[0].words).toBe(2);
    // In the hall by a stage direction, silent there.
    expect(tom.scenes).toEqual([0, 1]);
  });

  it("gives their share of each scene's words, scene by scene without acts", () => {
    const anna = buildJourney(parseFountain(scenes), reportOf(scenes), "ANNA");
    expect(anna.by).toBe("scene");
    expect(anna.parts.map((p) => [p.label, p.theirs, p.words, p.present])).toEqual([
      ["1", 4, 6, true],
      ["2", 2, 2, true],
      ["3", 1, 1, true],
    ]);
    const tom = buildJourney(parseFountain(scenes), reportOf(scenes), "TOM");
    expect(tom.parts.map(partText)).toEqual(["1. INT. KITCHEN - DAY: 33% of the words spoken (2 of 6)", "2. INT. HALL - NIGHT: in it, but silent", "3. INT. GARDEN - DAY: not in it"]);
  });

  it("goes act by act in a play with acts", () => {
    const tom = buildJourney(parseFountain(withActs), reportOf(withActs), "TOM");
    expect(tom.by).toBe("act");
    expect(tom.parts.map((p) => [p.label, p.title, p.theirs, p.words])).toEqual([
      ["1", "ACT ONE", 1, 4],
      ["2", "ACT TWO", 2, 2],
    ]);
  });

  it("sums up the journey", () => {
    const report = reportOf(scenes);
    const script = parseFountain(scenes);
    expect(journeySummary(buildJourney(script, report, "ANNA"), report)).toBe(
      "ANNA speaks 3 times, 7 words (78% of the dialogue), in 3 of 3 scenes, from 1. INT. KITCHEN - DAY to 3. INT. GARDEN - DAY.",
    );
    expect(journeySummary(buildJourney(script, report, "TOM"), report)).toBe(
      "TOM speaks once, 2 words (22% of the dialogue), in 2 of 3 scenes, from 1. INT. KITCHEN - DAY to 2. INT. HALL - NIGHT.",
    );
  });
});

describe("speakerAt", () => {
  it("finds who's speaking at a line", () => {
    const script = parseFountain(scenes);
    expect(speakerAt(script, 4)).toBe("ANNA");
    expect(speakerAt(script, 9)).toBe("TOM");
    expect(speakerAt(script, 13)).toBeUndefined();
    expect(speakerAt(script, 2)).toBeUndefined();
  });
});

describe("journeyChart", () => {
  it("draws a column for each scene and a mark under each one they're in", () => {
    const tom = buildJourney(parseFountain(scenes), reportOf(scenes), "TOM");
    const chart = journeyChart(tom, 300, type);
    // The legend's 2 swatches, 1 column (silent elsewhere), 2 marks.
    expect(chart.rects).toHaveLength(5);
    expect(chart.rects.filter((r) => r.ink === "neutral")).toHaveLength(3);
    expect(chart.tips).toHaveLength(3);
    expect(chart.tips[1].line).toBe(reportOf(scenes).scenes[1].line);
    // A scale in quarters, up to the largest share: 33%, so 50%.
    expect(chart.texts.filter((t) => t.text.endsWith("%")).map((t) => t.text)).toEqual(["25%", "50%"]);
    for (const r of chart.rects) expect(r.x + r.width).toBeLessThanOrEqual(300.001);
  });
});
