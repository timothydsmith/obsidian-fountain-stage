import { describe, expect, it } from "vitest";
import type { ChartType } from "../src/charts/chart";
import { historyChart } from "../src/charts/historyChart";
import { reportCharts } from "../src/charts/reportCharts";
import { type DraftHistory, draftPoint } from "../src/fountain/draftHistory";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { buildReport } from "../src/fountain/report";
import { reportCsvFiles } from "../src/fountain/reportCsv";
import { historyRows, historySummary, reportMarkdown } from "../src/fountain/reportMarkdown";
import { standardFontSet } from "../src/pdf/fonts";
import { parseMarkdown } from "../src/pdf/markdown";
import { layoutNote, titledNote } from "../src/pdf/note";
import { STANDARD_FAMILIES } from "../src/pdf/style";
import { BUILT_IN_STYLES, findStyle } from "../src/pdf/styles";

const source = ["Title: Drafts", "", "INT. ROOM - DAY", "", "ANNA", "One two three.", "", "TOM", "Four five.", ""].join("\n");
const reportOf = (text: string) => buildReport(parseFountain(text), buildOutline(text), { wordsPerMinute: 60, pageCount: 3 });

const history: DraftHistory = {
  drafts: [
    { label: "1", title: "Draft 1", date: "8 August 2026", seconds: 7260, pages: 98, cast: 10, words: 12500 },
    { label: "2", title: "Draft 2", date: "1 October 2026", seconds: 7500, pages: undefined, cast: 11, words: 13000 },
    { label: "Now", title: "Working draft", date: "13 December 2026", seconds: 7980, pages: 105, cast: 11, words: 13791 },
  ],
};

/** Every character the same width, so layout is easy to reason about. */
const type: ChartType = { size: 10, smallSize: 9, measure: (text) => text.length * 6 };

describe("draft history", () => {
  it("measures a draft as its report does", () => {
    expect(draftPoint(reportOf(source), "Now", "Working draft", "13 December 2026")).toEqual({
      label: "Now",
      title: "Working draft",
      date: "13 December 2026",
      seconds: undefined,
      pages: 3,
      cast: 2,
      words: 5,
    });
  });

  it("says how the script has changed since the first frozen draft", () => {
    expect(historySummary(history)).toBe(
      "Since Draft 1 (8 August 2026), the runtime has gone from 2 h 1 min to 2 h 13 min, the pages have gone from 98 to 105, the cast has gone from 10 to 11 and the words spoken have gone from 12,500 to 13,791.",
    );
    const frozen = { drafts: [history.drafts[0], { ...history.drafts[1], cast: 10 }] };
    expect(historySummary(frozen)).toBe(
      "From Draft 1 (8 August 2026) to Draft 2 (1 October 2026), the runtime went from 2 h 1 min to 2 h 5 min, the cast stayed at 10 and the words spoken went from 12,500 to 13,000.",
    );
    expect(historyRows(history)[1]).toEqual(["Draft 2", "1 October 2026", "2 h 5 min", "–", "11", "13,000"]);
  });
});

describe("historyChart", () => {
  it("draws a line for each measure, broken where a draft has no figure", () => {
    const chart = historyChart(history, 400, type);
    const lines = chart.lines.filter((l) => l.ink === "series1");
    // Two segments each for runtime, cast and words; none for pages, missing in the middle.
    expect(lines).toHaveLength(6);
    // A marker for each figure there is: 3 + 2 + 3 + 3.
    expect(chart.rects).toHaveLength(11);
    expect(chart.tips.map((t) => t.text)).toContain("Draft 2, 1 October 2026: runtime 2 h 5 min");
    expect(chart.texts.filter((t) => t.small && ["1", "2", "Now"].includes(t.text))).toHaveLength(3);
    for (const r of chart.rects) expect(r.x + r.width).toBeLessThanOrEqual(400);
  });

  it("keeps a small change small", () => {
    // Cast 10, 11, 11: a tenth of the largest, so half the height at most.
    const chart = historyChart(history, 400, type);
    const castTips = chart.tips.filter((t) => t.text.includes(": cast "));
    const marks = castTips.map((t) => chart.rects[t.marks[0]]);
    const rise = marks[0].y - marks[2].y;
    expect(rise).toBeGreaterThan(0);
    expect(rise).toBeLessThanOrEqual(castTips[0].height / 2);
  });
});

describe("the report", () => {
  it("has a Draft history section, last, only with a history", () => {
    const report = reportOf(source);
    const options = { title: "Drafts", date: "13 December 2026", method: "the words spoken" };
    expect(reportMarkdown(report, options)).not.toContain("## Draft history");
    report.history = history;
    const note = reportMarkdown(report, options);
    // The table of three drafts ends the note.
    expect(note.trimEnd().split("\n").slice(-5, -3)).toEqual(["| Draft | Date | Runtime | Pages | Cast | Words spoken |", "| --- | --- | ---: | ---: | ---: | ---: |"]);
    expect(note).toContain("## Draft history\n\nSince Draft 1");
    expect(reportMarkdown(report, { ...options, charts: true })).toContain("```fountain-stage-chart\nhistory\n```");
    expect(Object.keys(reportCharts(report))).toContain("history");
  });

  it("draws the charts in the report PDF", () => {
    const report = reportOf(source);
    report.history = history;
    const markdown = reportMarkdown(report, { title: "Drafts", date: "today", method: "the words spoken", charts: true });
    const style = findStyle(BUILT_IN_STYLES, "modern")!;
    const layout = layoutNote(titledNote(parseMarkdown(markdown), "Report"), style, standardFontSet(STANDARD_FAMILIES.courier), "Drafts", "", reportCharts(report));
    const shapes = layout.pages.flatMap((p) => p.shapes ?? []);
    const series = shapes.filter((s) => s.kind === "line" && s.width === 1.5);
    expect(series).toHaveLength(6);
    expect(layout.pages.flatMap((p) => p.texts.map((t) => t.text))).toContain("Words spoken");
  });

  it("saves the drafts as a CSV", () => {
    const report = reportOf(source);
    expect(reportCsvFiles(report).map((f) => f.table)).not.toContain("Drafts");
    report.history = history;
    const drafts = reportCsvFiles(report).find((f) => f.table === "Drafts")!;
    expect(drafts.text.split("\r\n").slice(0, 3)).toEqual([
      "﻿Draft,Date,Runtime,Pages,Cast,Words spoken",
      "Draft 1,8 August 2026,2:01:00,98,10,12500",
      "Draft 2,1 October 2026,2:05:00,,11,13000",
    ]);
  });
});
