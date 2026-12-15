import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { actMatcher } from "../src/fountain/acts";
import { cueName } from "../src/fountain/characters";
import { cueScriptSource } from "../src/fountain/cueScript";
import { parseFountain } from "../src/fountain/parser";
import { standardFontSet } from "../src/pdf/fonts";
import { layoutScript } from "../src/pdf/layout";
import type { LayoutDocument } from "../src/pdf/model";
import { sidesName, speakingCharacters, speechLines } from "../src/pdf/sides";
import { TIMES } from "../src/pdf/style";
import { BUILT_IN_STYLES, findStyle } from "../src/pdf/styles";

const fonts = standardFontSet(TIMES);
const sample = readFileSync(new URL("./fixtures/sample.fountain", import.meta.url), "utf8");
const style = (id: string) => findStyle(BUILT_IN_STYLES, id)!;

const script = `INT. KITCHEN - NIGHT

ALEX
(quietly)
Where's the toothpaste?

SAM (V.O.)
In the bag.

ALEX
Which bag? There are so many bags in this flat that I could spend the whole night looking and never find the one with the toothpaste in it.

Alex searches.
`;

const bands = (doc: LayoutDocument) => doc.pages.flatMap((p) => (p.shapes ?? []).filter((s) => s.kind === "rect"));

describe("speechLines", () => {
  it("finds a character's cues and the lines of their speeches, whatever the cue's extension", () => {
    const parsed = parseFountain(script);
    const alex = speechLines(parsed, ["Alex"]);
    expect([...alex.cues]).toEqual([2, 9]);
    expect([...alex.lines]).toEqual([2, 3, 4, 9, 10]);
    const sam = speechLines(parsed, ["SAM"]);
    expect([...sam.lines]).toEqual([6, 7]);
  });

  it("joins several characters, for an actor who doubles", () => {
    expect([...speechLines(parseFountain(script), ["ALEX", "SAM"]).cues]).toEqual([2, 6, 9]);
  });
});

describe("sides", () => {
  for (const id of ["modern", "apt", "samuel_french"]) {
    it(`leaves every line where it was in ${id}, and only adds bands and a bold cue`, () => {
      const plain = layoutScript(parseFountain(sample), style(id), fonts);
      const name = parseFountain(sample).elements.find((e) => e.type === "character")!.text;
      const side = layoutScript(parseFountain(sample), style(id), fonts, { side: [name] });
      expect(side.pages.length).toBe(plain.pages.length);
      side.pages.forEach((page, i) => {
        expect(page.texts.map((t) => [t.x, t.y, t.text])).toEqual(plain.pages[i].texts.map((t) => [t.x, t.y, t.text]));
      });
      expect(bands(side).length).toBeGreaterThan(0);
      expect(bands(plain)).toEqual([]);
    });
  }

  it("puts a band behind each printed line of the speeches, in the style's grey, and none behind others", () => {
    const doc = layoutScript(parseFountain(script), style("modern"), fonts, { side: ["SAM"] });
    const page = doc.pages.find((p) => p.texts.some((t) => t.text === "In the bag."))!;
    const rects = bands(doc);
    // SAM's cue and line.
    expect(rects).toHaveLength(2);
    for (const r of rects) expect(r).toMatchObject({ color: [0.85, 0.85, 0.85] });
    const line = page.texts.find((t) => t.text === "In the bag.")!;
    const band = rects.find((r) => r.kind === "rect" && r.y < line.y && r.y + r.height > line.y)!;
    expect(band.kind === "rect" && band.x).toBeLessThan(line.x);
    expect(page.texts.find((t) => t.text.startsWith("Alex searches"))!.face).toBe("regular");
  });

  it("makes the cue bold, and not dialogue that shares its line", () => {
    for (const id of ["modern", "apt"]) {
      const doc = layoutScript(parseFountain(script), style(id), fonts, { side: ["SAM"] });
      const texts = doc.pages.flatMap((p) => p.texts);
      expect(texts.find((t) => t.text.startsWith("SAM"))!.face).toBe("bold");
      expect(texts.find((t) => t.text === "In the bag.")!.face).toBe("regular");
      expect(texts.find((t) => t.text.startsWith("ALEX"))!.face).toBe(style(id).character.bold ? "bold" : "regular");
    }
  });

  it("gives each line of a long speech its own band", () => {
    const doc = layoutScript(parseFountain(script), style("modern"), fonts, { side: ["ALEX"] });
    const rows = new Set(bands(doc).map((r) => (r.kind === "rect" ? Math.round(r.y) : 0)));
    // Two cues, a parenthetical, a line, and a speech of at least two lines.
    expect(rows.size).toBeGreaterThanOrEqual(6);
  });
});

describe("names", () => {
  it("lists the characters who speak, most speeches first", () => {
    expect(speakingCharacters(script)).toEqual(["ALEX", "SAM"]);
  });

  it("names the PDF after the script and the characters, as names are written", () => {
    expect(sidesName("My Play", ["ALEX"])).toBe("My Play - Sides - Alex");
    expect(sidesName("My Play", ["MRS O'BRIEN", "JEAN-PAUL"])).toBe("My Play - Sides - Mrs O'Brien and Jean-Paul");
  });
});

describe("a speech broken across a page", () => {
  it("marks the repeated cue on the next page too", () => {
    const long = Array.from({ length: 90 }, (_, i) => `(pause)\nLine ${i + 1} of a speech that goes on and on.`).join("\n");
    const doc = layoutScript(parseFountain(`INT. ROOM\n\nALEX\n${long}\n`), style("apt"), fonts, { side: ["ALEX"] });
    expect(doc.pages.length).toBeGreaterThan(2);
    const cues = doc.pages.flatMap((p) => p.texts.filter((t) => t.text.startsWith("ALEX")));
    // Its own cue, and the repeated cue on each page after.
    expect(cues.length).toBe(doc.pages.length);
    for (const cue of cues) expect(cue.face).toBe("bold");
  });
});

describe("cue script names", () => {
  it("names a cue script as such", () => {
    expect(sidesName("My Play", ["ALEX", "SAM"], "cue")).toBe("My Play - Cue script - Alex and Sam");
  });
});

describe("cue scripts laid out", () => {
  for (const id of ["modern", "apt", "samuel_french"]) {
    it(`lays out a cue script of the sample in ${id}, with less on it than the script, and its cues`, () => {
      const name = cueName(parseFountain(sample).elements.find((e) => e.type === "character")!.text).toUpperCase();
      const cues = cueScriptSource(sample, [name], 4, actMatcher(style(id).act.pattern));
      const doc = layoutScript(parseFountain(cues), style(id), fonts);
      const whole = layoutScript(parseFountain(sample), style(id), fonts);
      // A short play can keep its page count, each act starting a page, but there's less on them.
      const count = (d: LayoutDocument) => d.pages.reduce((n, p) => n + p.texts.length, 0);
      expect(doc.pages.length).toBeLessThanOrEqual(whole.pages.length);
      expect(count(doc)).toBeLessThan(count(whole));
      const text = doc.pages.flatMap((p) => p.texts.map((t) => t.text)).join(" ");
      expect(text).toContain(name);
      expect(text).toMatch(/[A-Z]+: …/);
    });
  }
});
