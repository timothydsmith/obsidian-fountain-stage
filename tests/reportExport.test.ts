import { describe, expect, it } from "vitest";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { buildReport } from "../src/fountain/report";
import { clockTime, csv, reportCsvFiles } from "../src/fountain/reportCsv";
import { reportMarkdown } from "../src/fountain/reportMarkdown";
import { wordsTimeline } from "../src/fountain/runtime";
import { standardFontSet } from "../src/pdf/fonts";
import { parseMarkdown } from "../src/pdf/markdown";
import { layoutNote, titledNote } from "../src/pdf/note";
import { STANDARD_FAMILIES } from "../src/pdf/style";
import { findStyle, BUILT_IN_STYLES } from "../src/pdf/styles";

const source = [
  "Title: A Play",
  "",
  ".SCENE ONE - THE KITCHEN",
  "",
  "ANNA",
  "One, two, three.",
  "",
  'TOM "TOMMY" SMITH',
  "Four.",
  "",
  ".SCENE TWO - THE GARDEN",
  "",
  "RUTH",
  "Five six seven eight.",
].join("\n");

const report = () => {
  const script = parseFountain(source);
  return buildReport(script, buildOutline(source), { wordsPerMinute: 60, timeline: wordsTimeline(script, 60) });
};

const rows = (text: string) => text.replace(/^﻿/, "").split("\r\n").filter((line) => line !== "");

describe("report CSV", () => {
  it("quotes fields that need it, with CRLF lines and a byte order mark", () => {
    expect(csv([["a", 'say "hi"', "x, y", 3, undefined]])).toBe('﻿a,"say ""hi""","x, y",3,\r\n');
  });

  it("writes runtimes as h:mm:ss", () => {
    expect([undefined, 0, 59.6, 187, 3725].map(clockTime)).toEqual(["", "0:00:00", "0:01:00", "0:03:07", "1:02:05"]);
  });

  it("makes one file per table", () => {
    const [scenes, characters, doubling] = reportCsvFiles(report());
    expect([scenes.table, characters.table, doubling.table]).toEqual(["Scenes", "Characters", "Doubling"]);
    expect(rows(scenes.text)).toEqual([
      "#,Scene,Act,Setting,Pages,Runtime,Silence,Speeches,Words,Characters,Dialogue (%),Stage directions (%)",
      '1,SCENE ONE - THE KITCHEN,,THE KITCHEN,,0:00:04,0:00:00,2,4,"ANNA; TOM ""TOMMY"" SMITH",,',
      "2,SCENE TWO - THE GARDEN,,THE GARDEN,,0:00:04,0:00:00,1,4,RUTH,,",
    ]);
    expect(rows(characters.text)[0]).toBe("Character,Speeches,Words,Share (%),Speaking,Scenes,First scene,Last scene,On stage");
    expect(rows(characters.text)).toContain("RUTH,1,4,50,0:00:04,1,2. SCENE TWO - THE GARDEN,2. SCENE TWO - THE GARDEN,");
    expect(rows(doubling.text)).toEqual([
      "Character,Actor in the smallest cast,Could double with",
      'RUTH,1,"ANNA; TOM ""TOMMY"" SMITH"',
      "ANNA,1,RUTH",
      '"TOM ""TOMMY"" SMITH",2,RUTH',
    ]);
  });
});

describe("report PDF", () => {
  const style = findStyle(BUILT_IN_STYLES, "modern")!;
  const fonts = standardFontSet(STANDARD_FAMILIES.courier);

  it("takes the note's first heading as its title", () => {
    expect(titledNote(parseMarkdown("# A Play: report\n\nText."), "fallback").title).toBe("A Play: report");
    expect(titledNote(parseMarkdown("Text."), "fallback").title).toBe("fallback");
  });

  it("lays out the report in the style, every page numbered", () => {
    const md = reportMarkdown(report(), { title: "A Play", date: "13 December 2026", method: "the words spoken" });
    const doc = layoutNote(titledNote(parseMarkdown(md), "A Play - Report"), style, fonts, "A Play");
    expect(doc.title).toBe("A Play: report");
    expect(doc.pageNumbers).toEqual(doc.pages.map((_, i) => String(i + 1)));
    const text = doc.pages.flatMap((p) => p.texts.map((t) => t.text)).join(" ");
    for (const heading of ["Totals", "Characters", "Scenes", "Interval", "Settings", "Doubling"]) expect(text).toContain(heading);
    // The scene chart's dot is one the standard fonts can draw.
    expect(text).toContain("•");
    expect(text).not.toContain("?");
  });
  const pageTexts = (md: string) =>
    layoutNote(titledNote(parseMarkdown(md), "Note"), style, fonts, "A Play").pages.map((p) => p.texts.filter((t) => !/^\d+\.$/.test(t.text)));

  it("sets a wide table smaller rather than break its words", () => {
    const header = ["Character", "Speeches", "Words", "Share", "Speaking", "Scenes", "Settings", "Entrances", "Exits"];
    const md = [`| ${header.join(" | ")} |`, `|${header.map(() => "---").join("|")}|`, `| ${header.map((_, i) => String(1000 * (i + 1))).join(" | ")} |`].join("\n");
    const texts = pageTexts(md).flat();
    for (const word of header) expect(texts.some((t) => t.text === word), word).toBe(true);
    expect(texts.find((t) => t.text === "Speeches")!.size).toBeLessThan(style.text.size);
  });

  it("splits a table too wide even when smaller, each part starting with the first column", () => {
    const header = ["Name", ...Array.from({ length: 40 }, (_, i) => String(i + 1))];
    const md = [`| ${header.join(" | ")} |`, `|${header.map(() => "---").join("|")}|`, `| ANNA | ${header.slice(1).map(() => "●").join(" | ")} |`].join("\n");
    const texts = pageTexts(md).flat().map((t) => t.text);
    expect(texts.filter((t) => t === "Name").length).toBeGreaterThan(1);
    expect(texts.filter((t) => t === "40")).toHaveLength(1);
  });

  it("never ends a page with a heading", () => {
    for (let lines = 20; lines < 31; lines++) {
      const md = [...Array.from({ length: lines }, (_, i) => `Line ${i + 1}.\n`), "## The heading", "", "What follows it."].join("\n");
      for (const page of pageTexts(md)) expect(page[page.length - 1]?.text, `${lines} lines`).not.toBe("The heading");
    }
  });
});
