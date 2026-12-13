/**
 * Printed lines from a PDF's runs of text, and the page furniture taken out
 * of them: page numbers, running headers and footers, (MORE) and
 * (CONTINUED), and revision marks in the margin.
 */

import type { PdfPage, PdfRun } from "./model";

/** Text on a line with no wide gap in it. A line's segments are its columns: a name and a speech beside it, say. */
export interface Segment {
  x: number;
  xEnd: number;
  text: string;
}

export interface TextLine {
  /** The page, counting from 0. */
  page: number;
  /** The baseline. */
  y: number;
  x: number;
  xEnd: number;
  size: number;
  segments: Segment[];
  /** The segments, joined with a space. */
  text: string;
  /** Most of the line is italic, or bold. */
  italic: boolean;
  bold: boolean;
}

/** A gap wider than this many times the font size splits a line into segments. */
const COLUMN_GAP = 1.2;
/** A gap wider than this many times the font size is a space between words. */
const WORD_GAP = 0.12;

/** A run with its spaces trimmed off, and its position moved to match. */
function trimRun(run: PdfRun): PdfRun {
  const text = run.text.replace(/\s+/g, " ");
  const lead = text.length - text.trimStart().length;
  const trimmed = text.trim();
  const perChar = text.length > 0 ? run.width / text.length : 0;
  return { ...run, text: trimmed, x: run.x + lead * perChar, width: Math.max(0, run.width - (text.length - trimmed.length) * perChar) };
}

/** A page's runs as lines, top to bottom, each split into segments at wide gaps. */
export function pageLines(page: PdfPage, pageIndex: number): TextLine[] {
  const runs = page.runs
    .filter((r) => r.text.trim() !== "")
    .map(trimRun)
    .sort((a, b) => b.y - a.y || a.x - b.x);
  // Runs whose baselines are close are on the same line.
  const groups: PdfRun[][] = [];
  for (const run of runs) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(last[0].y - run.y) <= 0.35 * Math.max(last[0].size, run.size)) last.push(run);
    else groups.push([run]);
  }
  const lines: TextLine[] = [];
  for (const group of groups) {
    group.sort((a, b) => a.x - b.x);
    const segments: Segment[] = [];
    let italic = 0;
    let bold = 0;
    let chars = 0;
    let size = 0;
    let prev: PdfRun | undefined;
    for (const run of group) {
      const end = run.x + run.width;
      // Text drawn twice, slightly offset, to look bold.
      if (prev && run.text === prev.text && Math.abs(run.x - prev.x) < 0.2 * run.size) continue;
      const gap = prev ? run.x - (prev.x + prev.width) : Infinity;
      const segment = segments[segments.length - 1];
      if (!segment || gap > COLUMN_GAP * run.size) {
        segments.push({ x: run.x, xEnd: end, text: run.text });
      } else {
        segment.text += gap > WORD_GAP * run.size ? ` ${run.text}` : run.text;
        segment.xEnd = Math.max(segment.xEnd, end);
      }
      const n = run.text.length;
      chars += n;
      if (run.italic) italic += n;
      if (run.bold) bold += n;
      size = Math.max(size, run.size);
      prev = run;
    }
    // A revision mark: an asterisk alone in the margin.
    const kept = segments.filter((s, i) => !(i > 0 && /^\*+$/.test(s.text)) && !(segments.length > 1 && i === 0 && /^\*+$/.test(s.text)));
    if (kept.length === 0) continue;
    lines.push({
      page: pageIndex,
      y: group[0].y,
      x: kept[0].x,
      xEnd: kept[kept.length - 1].xEnd,
      size,
      segments: kept,
      text: kept.map((s) => s.text).join(" "),
      italic: italic >= 0.8 * chars,
      bold: bold >= 0.8 * chars,
    });
  }
  return lines;
}

const PAGE_NUMBER_RE =
  /^(?:page\s+)?[-–—([]?\s*(?:\d{1,4}|[ivxlc]{1,7})(?:\s*(?:of|\/)\s*\d{1,4})?\s*[.)\]]?\s*[-–—]?$|^(?:\d{1,3}|[ivx]{1,5})[-.:]\d{1,3}(?:[-.:]\d{1,4})?\.?$/i;
const CONTINUED_RE = /^\(?\s*(?:continued|cont'?d\.?|cont\.|more)\s*\)?:?(?:\s*\(\d+\))?$/i;
const HEADING_START_RE = /^(?:act|scene|prologue|epilogue)\b/i;

/** A page number on its own: "12", "- 12 -", "Page 3 of 40", "ii", "1-2-14". */
export function isPageNumber(text: string): boolean {
  return PAGE_NUMBER_RE.test(text.trim());
}

/** "(MORE)", "(CONTINUED)", "CONTINUED:". */
export function isContinuedMark(text: string): boolean {
  return CONTINUED_RE.test(text.trim());
}

/** What a running header or footer has in common from page to page: its words, without numbers, and only the start of a long one. */
function signature(text: string): string {
  const words = text
    .toLowerCase()
    .replace(/\d+/g, " ")
    .split(/\s+/)
    .filter((w) => w && !/^[ivxlc]+[.)]?$/.test(w) && !/^[-–—|.,:/()]+$/.test(w));
  return words.join(" ").slice(0, 14);
}

/** How many lines at each end of a page might be furniture. */
const EDGE_LINES = 2;

/**
 * Takes out page numbers, running headers and footers, and (MORE) and
 * (CONTINUED) marks. A header or footer is a line at the top or bottom of
 * pages, in the same place, saying the same thing apart from numbers.
 */
export function dropFurniture(pages: TextLine[][]): TextLine[][] {
  const drop = new Set<TextLine>();
  const edges = (lines: TextLine[]) => {
    const n = Math.min(EDGE_LINES, lines.length);
    return [...lines.slice(0, n).map((line) => ({ line, top: true })), ...lines.slice(lines.length - n).map((line) => ({ line, top: false }))];
  };
  /**
   * Whether a line stands apart from the text beside it, as a header or
   * footer does. A character's name at the top of a page, with the speech
   * under it, doesn't.
   */
  const apart = (lines: TextLine[], line: TextLine, top: boolean) => {
    const i = lines.indexOf(line);
    const next = lines[top ? i + 1 : i - 1];
    return !next || Math.abs(next.y - line.y) > 1.5 * Math.max(line.size, next.size);
  };

  for (const lines of pages) {
    for (const { line } of edges(lines)) if (isPageNumber(line.text)) drop.add(line);
    // A page number beside a header: "The Play        12".
    for (const { line } of edges(lines)) {
      const last = line.segments[line.segments.length - 1];
      if (line.segments.length > 1 && isPageNumber(last.text)) {
        line.segments = line.segments.slice(0, -1);
        line.xEnd = line.segments[line.segments.length - 1].xEnd;
        line.text = line.segments.map((s) => s.text).join(" ");
      }
    }
  }

  // Lines at the ends of pages, by where they are and what they say.
  const counts = new Map<string, Set<number>>();
  const keyOf = (line: TextLine, top: boolean) => `${top ? "t" : "b"}|${Math.round(line.y / 4)}|${signature(line.text)}`;
  pages.forEach((lines, page) => {
    for (const { line, top } of edges(lines)) {
      if (drop.has(line) || !signature(line.text) || !apart(lines.filter((l) => !drop.has(l)), line, top)) continue;
      const key = keyOf(line, top);
      if (!counts.has(key)) counts.set(key, new Set());
      counts.get(key)!.add(page);
    }
  });
  const pageCount = pages.length;
  pages.forEach((lines) => {
    for (const { line, top } of edges(lines)) {
      const seen = counts.get(keyOf(line, top))?.size ?? 0;
      // An act or scene title can start several pages; it takes more to call it a header.
      const needed = HEADING_START_RE.test(line.text) ? Math.max(3, Math.ceil(pageCount / 2)) : Math.max(2, Math.ceil(pageCount / 4));
      if (seen >= needed && pageCount > 1) drop.add(line);
    }
  });

  // A header on one page only, such as a running header naming the scene:
  // a line apart from the text, higher than any text on other pages reaches.
  // (Not footers: how far down text goes varies from page to page.)
  if (pageCount > 1) {
    const kept = pages.map((lines) => lines.filter((line) => !drop.has(line)));
    const tops = kept.map((lines) => (lines.length > 1 && apart(lines, lines[0], true) && !HEADING_START_RE.test(lines[0].text) ? lines[0] : undefined));
    const others = kept.flatMap((lines, i) => lines.filter((l) => l !== tops[i]));
    const highest = Math.max(...others.map((l) => l.y));
    for (const top of tops) if (top && top.y > highest + 1.5 * top.size) drop.add(top);
  }

  return pages.map((lines) => lines.filter((line) => !drop.has(line) && !isContinuedMark(line.text)));
}
