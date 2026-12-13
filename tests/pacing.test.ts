import { describe, expect, it } from "vitest";
import type { ChartType } from "../src/charts/chart";
import { tickLabel, timeTicks } from "../src/charts/chart";
import { pacingChart } from "../src/charts/pacingChart";
import { reportCharts } from "../src/charts/reportCharts";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { buildReport, scriptScenes } from "../src/fountain/report";
import { reportCsvFiles } from "../src/fountain/reportCsv";
import { reportMarkdown } from "../src/fountain/reportMarkdown";
import { wordsTimeline } from "../src/fountain/runtime";
import { stagePlot } from "../src/fountain/stage";
import { standardFontSet } from "../src/pdf/fonts";
import { parseMarkdown } from "../src/pdf/markdown";
import { layoutNote, titledNote } from "../src/pdf/note";
import { STANDARD_FAMILIES } from "../src/pdf/style";
import { BUILT_IN_STYLES, findStyle } from "../src/pdf/styles";

const source = [
  "Title: Pacing",
  "",
  "INT. KITCHEN - DAY",
  "",
  "ANNA is at the table.",
  "",
  "ANNA",
  "One two three four five six seven eight nine ten.",
  "",
  "TOM enters.",
  "",
  "TOM",
  "One two three four five.",
  "",
  "ANNA exits.",
  "",
  "INT. HALL - NIGHT",
  "",
  "A long stage direction of ten words that takes its time.",
  "",
].join("\n");

const reportOf = (text: string) => {
  const script = parseFountain(text);
  const outline = buildOutline(text);
  return buildReport(script, outline, { wordsPerMinute: 60, timeline: wordsTimeline(script, 60), plot: stagePlot(script, scriptScenes(script, outline)) });
};

/** Every character the same width, so layout is easy to reason about. */
const type: ChartType = { size: 10, smallSize: 9, measure: (text) => text.length * 6 };

describe("buildPacing", () => {
  it("splits each scene's time between dialogue and stage directions", () => {
    const pacing = reportOf(source).pacing!;
    expect(pacing.scenes).toHaveLength(2);
    const [kitchen, hall] = pacing.scenes;
    // 15 words of dialogue at a second each; 10 words of directions at half a second each.
    expect(kitchen.dialogue).toBeCloseTo(15 / (15 + (5 + 2 + 2) * 0.5), 5);
    expect(hall.dialogue).toBe(0);
    expect(hall.start).toBeCloseTo(kitchen.start + kitchen.seconds, 5);
    expect(pacing.total).toBeCloseTo(kitchen.seconds + hall.seconds, 5);
  });

  it("places each character's time on stage, in the report's order", () => {
    const pacing = reportOf(source).pacing!;
    expect(pacing.presence.map((p) => p.name)).toEqual(["ANNA", "TOM"]);
    const [anna, tom] = pacing.presence;
    expect(anna.spans).toHaveLength(1);
    expect(anna.spans[0].start).toBe(0);
    // TOM comes on after ANNA's speech, and stays to the end of the scene.
    expect(tom.spans[0].start).toBeGreaterThan(9);
    expect(tom.spans[0].end).toBeCloseTo(pacing.scenes[0].seconds, 5);
  });

  it("has no pacing without a stage plot", () => {
    const script = parseFountain(source);
    expect(buildReport(script, buildOutline(source), { wordsPerMinute: 60, timeline: wordsTimeline(script, 60) }).pacing).toBeUndefined();
  });
});

describe("pacingChart", () => {
  it("draws a column per scene, as wide as it runs, split from the bottom", () => {
    const report = reportOf(source);
    const chart = pacingChart(report.pacing!, report.scenes, 600, type);
    const series1 = chart.rects.filter((r) => r.ink === "series1");
    const series2 = chart.rects.filter((r) => r.ink === "series2");
    // A legend swatch each, then the scenes: dialogue in the kitchen only, directions in both.
    expect(series1).toHaveLength(2);
    expect(series2).toHaveLength(3);
    const [kitchenSaid] = series1.slice(1);
    const [kitchenDone, hallDone] = series2.slice(1);
    // The kitchen's dialogue sits under its directions, with a gap between.
    expect(kitchenSaid.y).toBeGreaterThan(kitchenDone.y + kitchenDone.height);
    expect(kitchenSaid.x).toBe(kitchenDone.x);
    // Widths go by runtime.
    const pacing = report.pacing!;
    const ratio = pacing.scenes[0].seconds / pacing.scenes[1].seconds;
    expect(kitchenDone.width / hallDone.width).toBeCloseTo(ratio, 0);
    // Tips name the scene and go to its heading.
    expect(chart.tips[0].text).toMatch(/^1\. INT\. KITCHEN - DAY: .*% dialogue$/);
    expect(chart.tips[0].line).toBe(report.scenes[0].line);
  });

  it("gives each character a labelled row of time on stage", () => {
    const report = reportOf(source);
    const chart = pacingChart(report.pacing!, report.scenes, 600, type);
    expect(chart.texts.filter((t) => t.anchor === "end").map((t) => t.text)).toEqual(["ANNA", "TOM"]);
    expect(chart.rects.filter((r) => r.ink === "neutral")).toHaveLength(2);
    expect(chart.tips.some((t) => t.text.startsWith("TOM, on stage"))).toBe(true);
    // Everything fits the width asked for.
    for (const r of chart.rects) expect(r.x + r.width).toBeLessThanOrEqual(600 + 1e-6);
  });

  it("marks time on the axis in minutes", () => {
    expect(timeTicks(3600, 600, 60)).toEqual([0, 600, 1200, 1800, 2400, 3000, 3600]);
    expect(tickLabel(0)).toBe("0");
    expect(tickLabel(5400)).toBe("1 h 30 min");
    expect(tickLabel(1800)).toBe("30 min");
  });
});

describe("pacing in the report", () => {
  it("adds a Pacing section, with the chart's place marked only for the PDF", () => {
    const report = reportOf(source);
    const options = { title: "Pacing", date: "today", method: "the words spoken" };
    const note = reportMarkdown(report, options);
    expect(note).toContain("## Pacing\n\nDialogue is ");
    expect(note).toContain("| Character | On stage | Of the runtime |");
    expect(note).not.toContain("fountain-stage-chart");
    expect(reportMarkdown(report, { ...options, charts: true })).toContain("```fountain-stage-chart\npacing\n```");
  });

  it("draws the chart as shapes in the report PDF", () => {
    const report = reportOf(source);
    const markdown = reportMarkdown(report, { title: "Pacing", date: "today", method: "the words spoken", charts: true });
    const style = findStyle(BUILT_IN_STYLES, "modern")!;
    const fonts = standardFontSet(STANDARD_FAMILIES.courier);
    const layout = layoutNote(titledNote(parseMarkdown(markdown), "Report"), style, fonts, "Pacing", "", reportCharts(report));
    const shapes = layout.pages.flatMap((p) => p.shapes ?? []);
    expect(shapes.filter((s) => s.kind === "rect").length).toBeGreaterThanOrEqual(5);
    const text = layout.pages.flatMap((p) => p.texts.map((t) => t.text));
    expect(text).toContain("Stage directions");
    expect(text).not.toContain("pacing");
    // Shapes stay on the page.
    for (const s of shapes) if (s.kind === "rect") expect(s.x + s.width).toBeLessThanOrEqual(style.page.width);
  });

  it("never leaves the section's heading and summary at the foot of a page without the chart", () => {
    const report = reportOf(source);
    const style = findStyle(BUILT_IN_STYLES, "modern")!;
    const fonts = standardFontSet(STANDARD_FAMILIES.courier);
    const pacing = reportMarkdown(report, { title: "Pacing", date: "today", method: "the words spoken", charts: true }).split("## Pacing")[1];
    // Filler that pushes the section further down the page each time, so some count lands it at the foot.
    for (let lines = 20; lines <= 50; lines++) {
      const filler = Array.from({ length: lines }, (_, i) => `Line ${i}.`).join("\n\n");
      const markdown = `# Report\n\n${filler}\n\n## Pacing${pacing}`;
      const layout = layoutNote(titledNote(parseMarkdown(markdown), "Report"), style, fonts, "Pacing", "", reportCharts(report));
      const headingPage = layout.pages.findIndex((p) => p.texts.some((t) => t.text === "Pacing"));
      const chartPage = layout.pages.findIndex((p) => (p.shapes ?? []).length > 0);
      expect(chartPage, `with ${lines} lines`).toBe(headingPage);
    }
  });

  it("adds the split and time on stage to the CSV files", () => {
    const [scenes, characters] = reportCsvFiles(reportOf(source));
    const sceneRows = scenes.text.replace(/^﻿/, "").trim().split("\r\n");
    expect(sceneRows[0]).toMatch(/,Dialogue \(%\),Stage directions \(%\)$/);
    expect(sceneRows[2]).toMatch(/,0,100$/);
    const characterRows = characters.text.trim().split("\r\n");
    expect(characterRows.find((r) => r.startsWith("ANNA,"))).toMatch(/,0:00:\d\d$/);
  });

  it("keeps a chart fence's language when parsing Markdown", () => {
    expect(parseMarkdown("```js\nx\n```")).toEqual([{ kind: "code", lines: ["x"], lang: "js" }]);
    expect(parseMarkdown("```\nx\n```")).toEqual([{ kind: "code", lines: ["x"] }]);
  });
});
