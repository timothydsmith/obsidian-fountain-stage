import { describe, expect, it } from "vitest";
import type { ChartType } from "../src/charts/chart";
import { reportCharts } from "../src/charts/reportCharts";
import { relationshipChart, shareBins } from "../src/charts/relationshipChart";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { pairing, pairingText } from "../src/fountain/relationships";
import { buildReport } from "../src/fountain/report";
import { reportCsvFiles } from "../src/fountain/reportCsv";
import { relationshipsSummary, reportMarkdown } from "../src/fountain/reportMarkdown";
import { standardFontSet } from "../src/pdf/fonts";
import { parseMarkdown } from "../src/pdf/markdown";
import { layoutNote, titledNote } from "../src/pdf/note";
import { STANDARD_FAMILIES } from "../src/pdf/style";
import { BUILT_IN_STYLES, findStyle } from "../src/pdf/styles";

const source = [
  "Title: Pairs",
  "",
  "INT. KITCHEN - DAY",
  "",
  "ANNA",
  "Hello.",
  "",
  "TOM",
  "Hello yourself.",
  "",
  "ANNA",
  "Tea?",
  "",
  "TOM",
  "(nodding)",
  "Please.",
  "",
  "INT. HALL - NIGHT",
  "",
  "TOM",
  "Anyone home?",
  "",
  "CLARE",
  "Only me.",
  "",
  "INT. GARDEN - DAY",
  "",
  "ANNA",
  "Where did everyone go?",
  "",
  "DAN looks up from the roses.",
  "",
  "INT. SHED - NIGHT",
  "",
  "DAN",
  "Quiet.",
  "",
].join("\n");

const reportOf = (text: string) => buildReport(parseFountain(text), buildOutline(text), { wordsPerMinute: 150 });

/** Every character the same width, so layout is easy to reason about. */
const type: ChartType = { size: 10, smallSize: 9, measure: (text) => text.length * 6 };

describe("relationships", () => {
  it("counts the scenes each pair shares and who speaks straight after whom", () => {
    const rel = reportOf(source).relationships!;
    expect(rel.names).toEqual(["ANNA", "TOM", "CLARE", "DAN"]);
    const tomAnna = pairing(rel, "ANNA", "TOM")!;
    expect(tomAnna.scenes).toEqual([0]);
    // ANNA, TOM, ANNA, TOM: TOM after ANNA twice, ANNA after TOM once.
    expect(tomAnna.a).toBe("ANNA");
    expect(tomAnna.aThenB).toBe(2);
    expect(tomAnna.bThenA).toBe(1);
    expect(pairing(rel, "TOM", "CLARE")).toMatchObject({ aThenB: 1, bThenA: 0 });
    // Named in a stage direction: in the scene, but never speaking.
    expect(pairing(rel, "ANNA", "DAN")).toMatchObject({ scenes: [2], aThenB: 0, bThenA: 0 });
    expect(pairing(rel, "TOM", "DAN")).toBeUndefined();
    expect(rel.pairs).toHaveLength(3);
  });

  it("doesn't count a reply across a scene break", () => {
    // TOM ends the kitchen; TOM begins the hall; ANNA begins the garden after CLARE.
    const rel = reportOf(source).relationships!;
    expect(pairing(rel, "CLARE", "ANNA")).toBeUndefined();
  });

  it("says what each pair's cell says", () => {
    const rel = reportOf(source).relationships!;
    expect(pairingText(pairing(rel, "ANNA", "TOM")!)).toBe("ANNA and TOM: 1 scene together. TOM speaks straight after ANNA twice, and ANNA after TOM once.");
    expect(pairingText(pairing(rel, "TOM", "CLARE")!)).toBe("TOM and CLARE: 1 scene together. CLARE speaks straight after TOM once, never the other way.");
    expect(pairingText(pairing(rel, "ANNA", "DAN")!)).toBe("ANNA and DAN: 1 scene together. Neither speaks straight after the other.");
    expect(relationshipsSummary(rel)).toBe("Of the 6 pairs of characters, 3 share a scene. 3 pairs share the most, 1 scene each.");
    const one = { names: ["A", "B", "C"], pairs: [{ a: "A", b: "B", scenes: [0, 1], aThenB: 0, bThenA: 0 }] };
    expect(relationshipsSummary(one)).toBe("Of the 3 pairs of characters, only A and B share a scene.");
    expect(relationshipsSummary({ ...one, names: ["A", "B"] })).toBe("The two characters share 2 scenes.");
    expect(relationshipsSummary({ names: ["A", "B"], pairs: [] })).toBe("No two characters share a scene.");
    const many = { names: ["A", "B", "C"], pairs: [{ ...one.pairs[0], scenes: [0, 1, 2] }, { a: "A", b: "C", scenes: [1], aThenB: 0, bThenA: 0 }] };
    expect(relationshipsSummary(many)).toBe("Of the 3 pairs of characters, 2 share a scene. A and B share the most: 3 scenes.");
  });

  it("is left out with fewer than two characters", () => {
    expect(reportOf("INT. ROOM - DAY\n\nANNA\nAlone.\n").relationships).toBeUndefined();
  });
});

describe("shareBins", () => {
  it("groups counts into at most five shades, each step its own when there are few", () => {
    expect(shareBins(12).map((b) => [b.from, b.to])).toEqual([
      [1, 2],
      [3, 4],
      [5, 7],
      [8, 9],
      [10, 12],
    ]);
    expect(shareBins(12).map((b) => b.ink)).toEqual(["shade1", "shade2", "shade3", "shade4", "shade5"]);
    expect(shareBins(3).map((b) => [b.from, b.to, b.ink])).toEqual([
      [1, 1, "shade1"],
      [2, 2, "shade3"],
      [3, 3, "shade5"],
    ]);
    expect(shareBins(1).map((b) => b.ink)).toEqual(["shade3"]);
  });
});

describe("relationshipChart", () => {
  it("draws half a grid, a cell for each pair, empty where they never meet", () => {
    const report = reportOf(source);
    const chart = relationshipChart(report.relationships!, report.scenes, 600, type);
    // 4 characters make 6 cells, after the legend's 2 swatches ("None" and the one shade).
    const cells = chart.rects.slice(2);
    expect(cells).toHaveLength(6);
    expect(cells.filter((r) => r.ink === "empty")).toHaveLength(3);
    expect(chart.tips).toHaveLength(6);
    const never = chart.tips.find((t) => t.text === "TOM and DAN never share a scene.")!;
    expect(never.line).toBeUndefined();
    const met = chart.tips.find((t) => t.text.startsWith("ANNA and TOM"))!;
    expect(met.line).toBe(report.scenes[0].line);
    // Each name sits at the top of its column.
    const names = chart.texts.filter((t) => report.relationships!.names.includes(t.text));
    expect(names.map((t) => t.text)).toEqual(["ANNA", "TOM", "CLARE", "DAN"]);
    for (let i = 1; i < names.length; i++) expect(names[i].x).toBeGreaterThan(names[i - 1].x);
  });

  it("shows as many characters as fit, and says so", () => {
    const names = Array.from({ length: 30 }, (_, i) => `PERSON ${i + 1}`);
    const big = ["INT. ROOM - DAY", "", ...names.flatMap((n) => [n, "Yes.", ""])].join("\n");
    const report = reportOf(big);
    const chart = relationshipChart(report.relationships!, report.scenes, 300, type);
    expect(chart.texts.some((t) => /^The \d+ characters with the most lines/.test(t.text))).toBe(true);
    expect(Math.max(...chart.rects.map((r) => r.x + r.width))).toBeLessThanOrEqual(300);
  });
});

describe("the report", () => {
  it("has a Relationships section, with the chart only for the PDF", () => {
    const report = reportOf(source);
    const options = { title: "Pairs", date: "13 December 2026", method: "the words spoken" };
    const note = reportMarkdown(report, options);
    expect(note).toContain("## Relationships");
    expect(note).toContain("| ANNA and TOM | 1 | 3 |");
    expect(note).not.toContain("fountain-stage-chart");
    expect(reportMarkdown(report, { ...options, charts: true })).toContain("```fountain-stage-chart\nrelationships\n```");
    expect(Object.keys(reportCharts(report))).toContain("relationships");
  });

  it("draws the matrix as shapes in the report PDF, in the ramp's print colours", () => {
    const report = reportOf(source);
    const markdown = reportMarkdown(report, { title: "Pairs", date: "today", method: "the words spoken", charts: true });
    const style = findStyle(BUILT_IN_STYLES, "modern")!;
    const layout = layoutNote(titledNote(parseMarkdown(markdown), "Report"), style, standardFontSet(STANDARD_FAMILIES.courier), "Pairs", "", reportCharts(report));
    const rects = layout.pages.flatMap((p) => p.shapes ?? []).filter((s) => s.kind === "rect");
    // 6 cells and the legend's 2 swatches; there's no pacing without a timeline.
    expect(rects).toHaveLength(8);
    const text = layout.pages.flatMap((p) => p.texts.map((t) => t.text));
    expect(text).toContain("Scenes together:");
    expect(text).not.toContain("relationships");
  });

  it("saves the pairs as a CSV", () => {
    const pairs = reportCsvFiles(reportOf(source)).find((f) => f.table === "Pairs")!;
    expect(pairs.text.split("\r\n").slice(0, 2)).toEqual([
      "﻿First,Second,Scenes together,Scenes,Second speaks after first,First speaks after second",
      "ANNA,TOM,1,1,2,1",
    ]);
  });
});
