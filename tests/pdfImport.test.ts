import { readFileSync } from "node:fs";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { fountainFromPdf } from "../src/import/fromPdf";
import type { PdfPage, PdfRun } from "../src/import/model";
import { readPdfText } from "../src/import/pdfText";
import { isContinuedMark, isPageNumber } from "../src/import/textLines";
import { parseFountain, type ParsedScript } from "../src/fountain/parser";
import { standardFontSet } from "../src/pdf/fonts";
import { layoutScript } from "../src/pdf/layout";
import type { LayoutDocument } from "../src/pdf/model";
import { buildPdf } from "../src/pdf/render";
import { TIMES } from "../src/pdf/style";
import { BUILT_IN_STYLES } from "../src/pdf/styles";

const sample = readFileSync(new URL("./fixtures/sample.fountain", import.meta.url), "utf8");
const fonts = standardFontSet(TIMES);

/** A laid-out document as the runs a PDF reader would find in it. */
function runsOf(doc: LayoutDocument): PdfPage[] {
  return doc.pages.map((page) => ({
    width: doc.width,
    height: doc.height,
    runs: page.texts.map((t) => ({
      x: t.x,
      y: t.y,
      width: fonts.width(t.text, t.face, t.size),
      text: t.text,
      size: t.size,
      italic: t.face === "italic" || t.face === "boldItalic",
      bold: t.face === "bold" || t.face === "boldItalic",
    })),
  }));
}

/**
 * A script's elements as "type: text", for comparing: without emphasis or
 * page breaks, and with a speech's lines joined, since a PDF doesn't say
 * where a script's source broke them.
 */
function elements(script: ParsedScript): string[] {
  const out: string[] = [];
  let prev: string | undefined;
  for (const e of script.elements) {
    if (e.type === "page_break") continue;
    const text = e.text.replace(/[*_]/g, "");
    if (e.type === "dialogue" && prev === "dialogue") out[out.length - 1] += ` ${text}`;
    else out.push(`${e.type}: ${text}`);
    prev = e.type;
  }
  return out;
}

function expectSameScript(imported: string) {
  const original = parseFountain(sample);
  const back = parseFountain(imported);
  expect(elements(back)).toEqual(elements(original));
  for (const key of ["title", "credit", "author", "contact", "characters", "setting", "time", "scene breakdown"]) {
    expect(back.titleValues[key], key).toEqual(original.titleValues[key]);
  }
}

describe("PDF import of the plugin's own styles", () => {
  for (const style of BUILT_IN_STYLES) {
    it(`reads the sample script back from ${style.id}`, () => {
      const result = fountainFromPdf(runsOf(layoutScript(parseFountain(sample), style, fonts)));
      expectSameScript(result.fountain);
      expect(result.guesses).toBe(0);
    });
  }

  it("reads real PDFs through PDF.js", async () => {
    for (const style of BUILT_IN_STYLES) {
      const { bytes } = await buildPdf(parseFountain(sample), style, { standard: "times" });
      const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const pages = await readPdfText(pdfjs as never, data);
      expectSameScript(fountainFromPdf(pages).fountain);
    }
  }, 60000);

  it("leaves out a watermark, and keeps revision marks out of the text", () => {
    const doc = layoutScript(parseFountain(sample), BUILT_IN_STYLES[0], fonts, { watermark: "DRAFT" });
    const pages = runsOf(doc);
    // A revision asterisk in the right margin of a speech.
    const speech = pages[4].runs.find((r) => r.text.startsWith("I can't do"))!;
    pages[4].runs.push({ ...speech, x: 560, width: 5, text: "*" });
    // pdfText.ts skips rotated text; laid out here, the watermark is level, so take it out as the reader would.
    for (const page of pages) page.runs = page.runs.filter((r) => r.text !== "DRAFT");
    expectSameScript(fountainFromPdf(pages).fountain);
  });
});

// --- Layouts the plugin doesn't print ------------------------------------------

/** A fixed-pitch font, so widths are known: Courier is 0.6 em a character. */
interface Line {
  x: number;
  text: string;
  italic?: boolean;
  bold?: boolean;
  size?: number;
}

/** A US Letter page of lines, top down from `top`, `step` points apart. Null leaves a blank line; an array is runs side by side. */
function page(lines: (Line | Line[] | null)[], { top = 720, step = 12 } = {}): PdfPage {
  const runs: PdfRun[] = [];
  let y = top;
  for (const row of lines) {
    for (const line of row === null ? [] : Array.isArray(row) ? row : [row]) {
      const size = line.size ?? 12;
      runs.push({ x: line.x, y, width: line.text.length * 0.6 * size, text: line.text, size, italic: !!line.italic, bold: !!line.bold });
    }
    y -= step;
  }
  return { width: 612, height: 792, runs };
}

/** A page number at the foot of the page. */
const foot = (n: number): PdfRun => ({ x: 290, y: 40, width: 30, text: `- ${n} -`, size: 12, italic: false, bold: false });
/** A running header. */
const head = (n: number): PdfRun => ({ x: 400, y: 760, width: 150, text: `The Garden – ${n}`, size: 12, italic: false, bold: false });

function withFurniture(pages: PdfPage[]): PdfPage[] {
  return pages.map((p, i) => ({ ...p, runs: [...p.runs, head(i + 1), foot(i + 1)] }));
}

describe("PDF import of other layouts", () => {
  it("reads names run in with their speeches", () => {
    const L = 72;
    const pages = withFurniture([
      page([
        { x: L, text: "ANNA. I planted these when you were born. Every one of" },
        { x: L + 36, text: "them. Look at them." },
        { x: L, text: "TOM. They're weeds." },
        { x: L, text: "ANNA. They're mine." },
        null,
        { x: L + 72, text: "(TOM goes. ANNA kneels in the bed and starts to", italic: true },
        { x: L + 72, text: "dig.)", italic: true },
        null,
        { x: L, text: "TOM. (Off) Mum!" },
      ]),
      page([{ x: L, text: "ANNA. Not now." }, { x: L, text: "TOM. Mum, there's a man at the gate." }]),
    ]);
    const result = fountainFromPdf(pages);
    expect(result.fountain).toBe(
      [
        "ANNA",
        "I planted these when you were born. Every one of them. Look at them.",
        "",
        "TOM",
        "They're weeds.",
        "",
        "ANNA",
        "They're mine.",
        "",
        "(TOM goes. ANNA kneels in the bed and starts to dig.)",
        "",
        "TOM",
        "(Off)",
        "Mum!",
        "",
        "ANNA",
        "Not now.",
        "",
        "TOM",
        "Mum, there's a man at the gate.",
        "",
      ].join("\n"),
    );
    expect(result.guesses).toBe(0);
  });

  it("reads names over speeches, with (MORE) and (CONT'D) across a page break", () => {
    const pages = withFurniture([
      page([
        { x: 108, text: "INT. THE GARDEN - DAY" },
        null,
        { x: 108, text: "A vegetable bed, gone to seed." },
        null,
        { x: 252, text: "ANNA" },
        { x: 216, text: "(to herself)" },
        { x: 180, text: "Every one of them, planted by" },
        { x: 180, text: "hand, and every one of them" },
        { x: 252, text: "(MORE)" },
      ]),
      page([
        { x: 252, text: "ANNA (CONT'D)" },
        { x: 180, text: "dead." },
        null,
        { x: 252, text: "TOM (O.S.)" },
        { x: 180, text: "Mum?" },
        null,
        { x: 432, text: "CUT TO:" },
      ]),
    ]);
    const result = fountainFromPdf(pages);
    expect(result.fountain).toBe(
      [
        "INT. THE GARDEN - DAY",
        "",
        "A vegetable bed, gone to seed.",
        "",
        "ANNA",
        "(to herself)",
        "Every one of them, planted by hand, and every one of them dead.",
        "",
        "TOM (O.S.)",
        "Mum?",
        "",
        "> CUT TO:",
        "",
      ].join("\n"),
    );
  });

  it("reads names in a column beside the speeches, and keeps verse broken where it was", () => {
    const pages = [
      page([
        { x: 250, text: "ACT 1", bold: true },
        null,
        [
          { x: 72, text: "ANNA:" },
          { x: 144, text: "The roses first, and then the beans," },
        ],
        { x: 144, text: "And then the long white rows of leeks." },
        null,
        [
          { x: 72, text: "TOM:" },
          { x: 144, text: "You haven't sung that since Dad went, and I don't know why" },
        ],
        { x: 144, text: "you'd start now." },
        null,
        { x: 144, text: "(She stops singing.)", italic: true },
      ]),
    ];
    const result = fountainFromPdf(pages);
    expect(result.fountain).toBe(
      [
        ".ACT 1",
        "",
        "ANNA",
        "The roses first, and then the beans,",
        "And then the long white rows of leeks.",
        "",
        "TOM",
        "You haven't sung that since Dad went, and I don't know why you'd start now.",
        "",
        "(She stops singing.)",
        "",
      ].join("\n"),
    );
  });

  it("reads a title page", () => {
    const pages = [
      {
        width: 612,
        height: 792,
        runs: [
          { x: 200, y: 500, width: 210, text: "THE GARDEN", size: 24, italic: false, bold: true },
          { x: 230, y: 460, width: 150, text: "A play in one act", size: 12, italic: false, bold: false },
          { x: 250, y: 430, width: 110, text: "by Jane Doe", size: 12, italic: false, bold: false },
          { x: 72, y: 120, width: 150, text: "Jane Doe", size: 12, italic: false, bold: false },
          { x: 72, y: 106, width: 150, text: "jane@example.com", size: 12, italic: false, bold: false },
          { x: 430, y: 106, width: 110, text: "March 2026", size: 12, italic: false, bold: false },
        ],
      },
      page([{ x: 72, text: "ANNA. Hello." }, { x: 72, text: "TOM. Hello." }]),
    ];
    const titleValues = parseFountain(fountainFromPdf(pages).fountain).titleValues;
    expect(titleValues).toMatchObject({
      title: ["THE GARDEN"],
      credit: ["by"],
      author: ["Jane Doe"],
      notes: ["A play in one act"],
      "draft date": ["March 2026"],
      contact: ["", "Jane Doe", "jane@example.com"],
    });
  });

  it("takes a name under the title for the author's, without a by line", () => {
    const pages = [
      {
        width: 612,
        height: 792,
        runs: [
          { x: 200, y: 500, width: 210, text: "The Garden", size: 24, italic: false, bold: false },
          { x: 260, y: 460, width: 90, text: "Jane Doe", size: 14, italic: false, bold: false },
        ],
      },
      page([{ x: 72, text: "ANNA. Hello." }, { x: 72, text: "TOM. Hello." }]),
    ];
    expect(parseFountain(fountainFromPdf(pages).fountain).titleValues).toMatchObject({ title: ["The Garden"], author: ["Jane Doe"] });
  });

  it("keeps lines that look like Fountain markup from being read as markup", () => {
    const pages = [
      page([
        { x: 72, text: "ANNA. Hello." },
        { x: 72, text: "TOM. Hello." },
        null,
        { x: 144, text: "THE LIGHTS GO DOWN SLOWLY AND THE MUSIC" },
        { x: 144, text: "SWELLS." },
        null,
        { x: 144, text: "She reads the label: *poison*, under_score." },
      ]),
    ];
    const { fountain } = fountainFromPdf(pages);
    expect(fountain).toContain("!THE LIGHTS GO DOWN SLOWLY AND THE MUSIC SWELLS.");
    expect(fountain).toContain("She reads the label: \\*poison\\*, under\\_score.");
    expect(parseFountain(fountain).elements.map((e) => e.type)).toEqual(["character", "dialogue", "character", "dialogue", "action", "action"]);
  });

  it("returns nothing for a PDF with no text, such as a scan", () => {
    expect(fountainFromPdf([{ width: 612, height: 792, runs: [] }])).toEqual({ fountain: "", guesses: 0 });
  });
});

describe("page furniture", () => {
  it("knows page numbers", () => {
    for (const text of ["12", "12.", "- 3 -", "Page 4", "Page 4 of 40", "ii", "1-2-14", "I.2.3", "(7)"]) expect(isPageNumber(text), text).toBe(true);
    for (const text of ["12 Angry Men", "I", "Tom.", "ACT I"]) expect(isPageNumber(text), text).toBe(text === "I");
  });

  it("knows (MORE) and (CONTINUED)", () => {
    for (const text of ["(MORE)", "(CONTINUED)", "CONTINUED:", "CONTINUED: (2)", "(cont'd)"]) expect(isContinuedMark(text), text).toBe(true);
    expect(isContinuedMark("Continued from last week")).toBe(false);
  });
});
