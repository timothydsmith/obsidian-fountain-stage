import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_PACK, glanceMarkdown, hasGlance, historyMarkdown, packCharacters, packSynopsis, readPackChoices } from "../src/fountain/pack";
import { parseFountain } from "../src/fountain/parser";
import { historyEntry, linkLabel, linkTarget } from "../src/fountain/records";
import type { ScriptReport } from "../src/fountain/report";
import { standardFontSet } from "../src/pdf/fonts";
import { layoutScript } from "../src/pdf/layout";
import { parseMarkdown } from "../src/pdf/markdown";
import { titledNote } from "../src/pdf/note";
import { bodyStartPage, layoutPack } from "../src/pdf/pack";
import { TIMES } from "../src/pdf/style";
import { BUILT_IN_STYLES, findStyle } from "../src/pdf/styles";

const fonts = standardFontSet(TIMES);
const sample = readFileSync(new URL("./fixtures/sample.fountain", import.meta.url), "utf8");
const style = (id: string) => findStyle(BUILT_IN_STYLES, id)!;

function report(over: Partial<ScriptReport["totals"]>, cast = { size: 3, actors: [["A", "B"], ["C", "D"], ["E"]], exact: true, largestScene: 3 }, speaking = 5): ScriptReport {
  return {
    totals: { words: 1000, speeches: 50, silence: 0, acts: 2, scenes: 6, characters: speaking, ...over },
    characters: Array.from({ length: speaking }, (_, i) => ({ name: `C${i}`, speeches: 1, words: 1, share: 0, seconds: 0, scenes: [], couldDouble: [] })),
    scenes: [],
    cast,
    sets: { settings: [], changes: 0, stretches: [] },
  } as unknown as ScriptReport;
}

describe("pack choices", () => {
  it("reads what was saved, and falls back to the defaults", () => {
    expect(readPackChoices(undefined)).toEqual(DEFAULT_PACK);
    const read = readPackChoices({ parts: { bio: false, glance: "yes" }, samplePages: 500, bio: "About me.md" });
    expect(read.parts.bio).toBe(false);
    expect(read.parts.glance).toBe(true);
    expect(read.samplePages).toBe(100);
    expect(read.bio).toBe("About me.md");
    expect(readPackChoices({ samplePages: 0 }).samplePages).toBe(10);
  });
});

describe("at a glance", () => {
  it("gives the cast with doubling, the running time and the length", () => {
    const md = glanceMarkdown(report({ seconds: 6300, pages: 95 }));
    expect(md).toBe(
      ["# At a glance", "", "- **Cast:** 3 actors, playing 5 parts with doubling.", "- **Running time:** about 1 h 45 min.", "- **Length:** 95 pages, 2 acts, 6 scenes.", ""].join("\n"),
    );
  });

  it("says nothing of doubling when every actor plays one part, and leaves out what isn't known", () => {
    const md = glanceMarkdown(report({ acts: 0 }, { size: 2, actors: [["A"], ["B"]], exact: true, largestScene: 2 }, 2));
    expect(md).toContain("- **Cast:** 2 actors.");
    expect(md).not.toContain("Running time");
    expect(md).toContain("- **Length:** 6 scenes.");
  });

  it("has nothing to say for an empty script", () => {
    expect(hasGlance(report({ acts: 0, scenes: 0 }, { size: 0, actors: [], exact: true, largestScene: 0 }, 0))).toBe(false);
  });
});

describe("synopsis and characters for the pack", () => {
  it("retitles the synopsis and drops when it was made and the scenes without one", () => {
    const md = ["# My Play: synopsis", "", "Made 15 December 2026. 2 scenes, 1 with a synopsis, by act.", "", "## ACT ONE", "", "### 1. Kitchen", "", "Alex looks for the toothpaste.", "", "### 2. Garden", "", "*No synopsis yet.*", ""].join("\n");
    expect(packSynopsis(md)).toBe(["# Synopsis", "", "## ACT ONE", "", "### 1. Kitchen", "", "Alex looks for the toothpaste.", "", "### 2. Garden", "", ""].join("\n"));
  });

  it("retitles the breakdown and keeps its summary without the date", () => {
    const md = ["# My Play: casting breakdown", "", "Made 15 December 2026. 11 characters. The play needs at least 4 actors.", "", "## Characters"].join("\n");
    expect(packCharacters(md)).toBe(["# Character breakdown", "", "11 characters. The play needs at least 4 actors.", "", "## Characters"].join("\n"));
  });
});

describe("development history", () => {
  it("reads an event from its properties, with the draft's display text", () => {
    expect(historyEntry({ kind: "Workshop", date: "2026-12-14", venue: "Soho Theatre", draft: "[[Drafts/My Play - Draft 03.fountain|Draft 3, 21 November 2026]]" })).toEqual({
      date: "2026-12-14",
      kind: "Workshop",
      venue: "Soho Theatre",
      draft: "Draft 3, 21 November 2026",
    });
    expect(historyEntry({ kind: "Reading" })).toBeUndefined();
    expect(historyEntry({ date: "2027-02-01", venue: "" })).toEqual({ date: "2027-02-01", kind: "Event", venue: undefined, draft: undefined });
  });

  it("names a link without display text by its file", () => {
    expect(linkLabel("[[Drafts/My Play - Draft 03.fountain]]")).toBe("My Play - Draft 03");
    expect(linkLabel("Draft 2")).toBe("Draft 2");
  });

  it("finds where a draft's link goes", () => {
    expect(linkTarget("[[Drafts/My Play - Draft 03.fountain|Draft 3, 21 November 2026]]")).toBe("Drafts/My Play - Draft 03.fountain");
    expect(linkTarget("[[My Play - Draft 03#ACT ONE]]")).toBe("My Play - Draft 03");
    expect(linkTarget("Drafts/My Play.fountain")).toBe("Drafts/My Play.fountain");
    expect(linkTarget(null)).toBe("");
    expect(linkTarget(["[[a]]"])).toBe("");
  });

  it("lists the events newest first, one to a line", () => {
    const md = historyMarkdown([
      { date: "2026-03-01", kind: "Reading", venue: "The Library", draft: "Draft 1" },
      { date: "2026-11-20", kind: "Workshop", venue: "Soho [Studio]" },
    ]);
    expect(md).toBe(["# Development history", "", "- **20 November 2026:** Workshop, Soho Studio.", "- **1 March 2026:** Reading, The Library (Draft 1).", ""].join("\n"));
    expect(historyMarkdown([])).toBeUndefined();
  });
});

describe("the pack laid out", () => {
  const script = parseFountain(sample);
  const part = (md: string) => titledNote(parseMarkdown(md), "");

  it("finds the page the script's body starts on, after its title page and preface", () => {
    const layout = layoutScript(script, style("apt"), fonts);
    const start = bodyStartPage(script, layout)!;
    expect(start).toBeGreaterThan(0);
    expect(layout.pageNumbers[start]).toBe("1");
  });

  for (const id of ["modern", "apt", "samuel_french"]) {
    it(`puts the title page first, then its parts numbered i, ii…, then the sample pages as the script prints them, in ${id}`, () => {
      const whole = layoutScript(script, style(id), fonts);
      const start = bodyStartPage(script, whole)!;
      const { layout, samples, titlePage } = layoutPack(
        script,
        { titlePage: true, before: [part("# At a glance\n\n- **Cast:** 2 actors.\n"), part("# Synopsis\n\nA play.\n")], samplePages: 2, after: [part("# Biography\n\nTim writes plays.\n")], images: {} },
        style(id),
        fonts,
      );
      expect(titlePage).toBe(true);
      expect(samples).toBe(2);
      expect(layout.pages).toHaveLength(1 + 2 + 2 + 1);
      expect(layout.pages[0]).toEqual(whole.pages[0]);
      expect(layout.pageNumbers).toEqual([undefined, "i", "ii", whole.pageNumbers[start], whole.pageNumbers[start + 1], "iii"]);
      expect(layout.pages[3]).toEqual(whole.pages[start]);
      const text = (i: number) => layout.pages[i].texts.map((t) => t.text).join(" ");
      expect(text(1)).toContain("At a glance");
      expect(text(2)).toContain("A play.");
      expect(text(5)).toContain("Tim writes plays.");
      expect(layout.title).toBe("The Last Rehearsal: submission pack");
    });
  }

  it("gives fewer sample pages than asked for when the script is short, and none when not asked", () => {
    const empty = { titlePage: false, before: [], after: [], images: {} };
    expect(layoutPack(script, { ...empty, samplePages: 500 }, style("modern"), fonts).samples).toBeLessThan(500);
    const none = layoutPack(script, { ...empty, samplePages: 0 }, style("modern"), fonts);
    expect(none.layout.pages).toEqual([]);
  });

  it("has no title page for a script without one", () => {
    const bare = parseFountain("INT. ROOM\n\nALEX\nHello.\n");
    const { titlePage, layout } = layoutPack(bare, { titlePage: true, before: [], samplePages: 1, after: [], images: {} }, style("modern"), fonts);
    expect(titlePage).toBe(false);
    expect(layout.pages).toHaveLength(1);
  });
});
