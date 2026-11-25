/**
 * Makes a Fountain script of a play's PDF. A PDF says only where text is
 * printed, so the layout is inferred from the script itself: where the
 * character names are (centred over the speech, at the margin beside it,
 * or run in, "ANNA. Hello"), how far apart lines and paragraphs are, and
 * which lines are centred. Then each block is read as a title page entry,
 * a cast list, a scene heading, a speech, centred text, a transition or
 * action. Some of that is guesswork, and the guesses are counted.
 */

import { isAllCapsName, startsNewElement } from "../fountain/parser";
import type { PdfPage } from "./model";
import { dropFurniture, pageLines, type TextLine } from "./textLines";

export interface PdfImport {
  /** The script, in Fountain. Empty if the PDF has no text. */
  fountain: string;
  /** How many blocks of the script were a guess: a name that might not be a character's, say. */
  guesses: number;
}

/** The layout of a script's printed pages. */
interface Metrics {
  /** The body text's font size. */
  size: number;
  /** The usual distance between lines of a paragraph. */
  leading: number;
  /** Lines further apart than this are in different paragraphs. */
  paragraphGap: number;
  /** Where most lines start. */
  left: number;
  right: number;
  /** Where centred lines are centred. */
  center: number;
}

/** A line of text with its width, for joining lines a paragraph was wrapped onto. */
interface Piece {
  text: string;
  x: number;
  width: number;
}

interface Speech {
  kind: "speech";
  name: string;
  /** "(V.O.)" and the like, kept with the name. */
  extension: string;
  pieces: Piece[];
  /** Where the speech's lines start, once known. */
  dialogueX?: number;
}

interface Paragraph {
  kind: "paragraph";
  lines: TextLine[];
}

type Block = Speech | Paragraph;

/** A line in reading order, with the space above it on its page. */
interface Item {
  line: TextLine;
  /** Distance from the line above; undefined for the first line on a page. */
  gap: number | undefined;
}

type CueForm = "stacked" | "column" | "runIn";

interface Cue {
  form: CueForm;
  name: string;
  extension: string;
  /** A direction written with the name: "DAVID (quietly)". */
  parenthetical?: string;
  /** The speech beside the name, in the column and run-in forms. */
  rest?: Piece;
  /** Whether the name carried (CONT'D). */
  continued: boolean;
}

// --- Measuring ----------------------------------------------------------------

/** The most common value, weighting each by `weight`, with values grouped into bins of `bin`. */
function mode(values: { value: number; weight: number }[], bin: number): number | undefined {
  const bins = new Map<number, { weight: number; sum: number; n: number }>();
  for (const { value, weight } of values) {
    const key = Math.round(value / bin);
    const b = bins.get(key) ?? { weight: 0, sum: 0, n: 0 };
    b.weight += weight;
    b.sum += value;
    b.n++;
    bins.set(key, b);
  }
  let best: { weight: number; sum: number; n: number } | undefined;
  for (const b of bins.values()) if (!best || b.weight > best.weight) best = b;
  return best ? best.sum / best.n : undefined;
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
}

function measure(pages: TextLine[][]): Metrics {
  const lines = pages.flat();
  const size = mode(
    lines.map((l) => ({ value: l.size, weight: l.text.length })),
    0.5,
  )!;
  const body = (l: TextLine) => Math.abs(l.size - size) <= 0.15 * size;

  const gaps: number[] = [];
  for (const page of pages) {
    for (let i = 1; i < page.length; i++) {
      if (body(page[i]) && body(page[i - 1])) gaps.push(page[i - 1].y - page[i].y);
    }
  }
  const usable = gaps.filter((g) => g >= 0.8 * size && g <= 4 * size);
  // The leading is usually a little more than the font size. Failing that,
  // as in a double-spaced script, it's the smallest gap that's common.
  const single = mode(
    usable.filter((g) => g >= 0.95 * size && g <= 1.6 * size).map((g) => ({ value: g, weight: 1 })),
    0.5,
  );
  const counts = new Map<number, number>();
  for (const g of usable) counts.set(Math.round(g * 2) / 2, (counts.get(Math.round(g * 2) / 2) ?? 0) + 1);
  const top = Math.max(0, ...counts.values());
  const common = [...counts.entries()].filter(([, n]) => n >= Math.max(2, 0.15 * top)).map(([g]) => g);
  const leading = single ?? (common.length > 0 ? Math.min(...common) : 1.2 * size);
  const wider = usable.filter((g) => g > 1.25 * leading);
  const paragraph = mode(
    wider.map((g) => ({ value: g, weight: 1 })),
    0.5,
  );
  const paragraphGap = paragraph !== undefined ? (leading + paragraph) / 2 : 1.5 * leading;

  // The left margin: the leftmost place where a fair share of lines start.
  const starts = new Map<number, { n: number; x: number }>();
  for (const l of lines) {
    const key = Math.round(l.x / 3);
    const s = starts.get(key) ?? { n: 0, x: l.x };
    s.n++;
    s.x = Math.min(s.x, l.x);
    starts.set(key, s);
  }
  const candidates = [...starts.values()].filter((s) => s.n >= 0.08 * lines.length);
  const left = candidates.length > 0 ? Math.min(...candidates.map((s) => s.x)) : Math.min(...lines.map((l) => l.x));
  const right = percentile(
    lines.map((l) => l.xEnd),
    0.95,
  );
  const short = lines.filter((l) => l.xEnd - l.x < 0.6 * (right - left) && l.x > left + size);
  const centers = short.map((l) => ({ value: (l.x + l.xEnd) / 2, weight: 1 }));
  const bins = new Map<number, number>();
  for (const c of centers) bins.set(Math.round(c.value / 3), (bins.get(Math.round(c.value / 3)) ?? 0) + 1);
  const found = mode(centers, 3);
  const enough = found !== undefined && (bins.get(Math.round(found / 3)) ?? 0) >= 3;
  return { size, leading, paragraphGap, left, right, center: enough ? found : (left + right) / 2 };
}

function isCentered(line: TextLine, m: Metrics): boolean {
  return Math.abs((line.x + line.xEnd) / 2 - m.center) <= Math.max(3, 0.02 * (m.right - m.left));
}

function isFullWidth(line: TextLine, m: Metrics): boolean {
  return line.xEnd - line.x >= 0.9 * (m.right - m.left);
}

/**
 * Whether a line is an act or scene title, or a screenplay scene heading.
 * "Scene 4. Boxes everywhere." in italics is a stage direction, so a title
 * that says more than which scene it is must stand out: in capitals, bold
 * or centred.
 */
function isHeading(text: string, emphasis: { caps: boolean; bold: boolean; centred: boolean }): boolean {
  if (LOCATION_RE.test(text)) return true;
  const stands = emphasis.caps || emphasis.bold || emphasis.centred;
  if (ACT_OR_SCENE_RE.test(text)) return text.length <= 80 && (stands || text.length <= 30);
  return INTERLUDE_RE.test(text) && text.length <= 40 && stands;
}

// --- Words --------------------------------------------------------------------

const NUMBER_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|first|second|third|fourth|fifth|sixth|last|final";
const ACT_OR_SCENE_RE = new RegExp(`^(?:act|scene|part)\\s+(?:\\d+[a-z]?|[ivxlc]+|${NUMBER_WORDS})\\b`, "i");
const INTERLUDE_RE = /^(?:prologue|epilogue|interlude|intermission|interval|entr'?acte)\b/i;
const LOCATION_RE = /^(?:INT|EXT|EST|INT\.?\/EXT|I\/E)[.\s]/i;
/** Lines that aren't character names, though they're in capitals. */
const NOT_A_NAME_RE =
  /^(?:act|scene|part|prologue|epilogue|interlude|intermission|interval|end|the end|curtain|blackout|black out|lights?|fade|darkness|silence|pause|beat|later|continuous|moments later|music|sound|sfx|lx|setting|time|place|characters?|cast)\b/i;
const CONTINUED_EXTENSION_RE = /^\(?\s*(?:cont'?d\.?|cont\.|continued|continuing|more)\s*\)?$/i;
const BREAKDOWN_RE =
  /^(?:the\s+)?(cast(?:\s+of\s+characters)?|characters?|dramatis\s+personae|setting|time|place|setting\s*(?:&|and)\s*time|time\s*(?:&|and)\s*place|place\s*(?:&|and)\s*time|scene\s+breakdown|scenes)\s*:?$/i;
/** Ends a sentence, so a paragraph cut by a page break probably ended there. */
const ENDS_SENTENCE_RE = /[.!?:;"”’)\]—–]$/;

function letters(text: string): number {
  return (text.match(/\p{L}/gu) ?? []).length;
}

/**
 * A character's name, with any parentheticals after it: "MARGARET",
 * "DAVID (V.O.)", "ANNA (quietly)". The name is in capitals, short, and
 * not a word like ACT or BLACKOUT. A full stop or colon after it is allowed.
 */
function parseName(raw: string): { name: string; extension: string; parenthetical?: string; continued: boolean } | undefined {
  let text = raw.trim().replace(/\s*[.:]$/, "");
  const parens: string[] = [];
  for (let m = /\s*(\([^()]*\))$/.exec(text); m; m = /\s*(\([^()]*\))$/.exec(text)) {
    parens.unshift(m[1]);
    text = text.slice(0, m.index);
  }
  text = text.trim().replace(/\s*[.:]$/, "");
  if (!text || text.length > 30 || text.split(/\s+/).length > 4 || letters(text) < 2) return undefined;
  if (!isAllCapsName(text) || !/^[\p{Lu}\d]/u.test(text) || /[,;!?"“”]/.test(text)) return undefined;
  if (NOT_A_NAME_RE.test(text) || LOCATION_RE.test(`${text}.`)) return undefined;
  let continued = false;
  const extension: string[] = [];
  let parenthetical: string | undefined;
  for (const p of parens) {
    if (CONTINUED_EXTENSION_RE.test(p)) continued = true;
    else if (isAllCapsName(p)) extension.push(p);
    else parenthetical = parenthetical ? `${parenthetical} ${p}` : p;
  }
  return { name: text, extension: extension.join(" "), parenthetical, continued };
}

/** The ways "NAME. Speech" might split: after each word in capitals that ends in a full stop or colon. */
function runInSplits(text: string): { name: string; rest: string }[] {
  const splits: { name: string; rest: string }[] = [];
  const re = /[.:](?=\s+\S)/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const head = text.slice(0, m.index);
    if (head.length > 34) break;
    const rest = text.slice(m.index + 1).trim();
    if (parseName(head)) splits.push({ name: head, rest });
  }
  return splits;
}

// --- Title page ---------------------------------------------------------------

type Entries = [string, string[]][];

function isTitlePage(lines: TextLine[], page: PdfPage, m: Metrics, pageCount: number): boolean {
  if (pageCount < 2 || lines.length === 0 || lines.length > 20) return false;
  const chars = lines.reduce((n, l) => n + l.text.length, 0);
  if (chars > 900) return false;
  const big = Math.max(...lines.map((l) => l.size)) >= 1.3 * m.size;
  const centered = lines.filter((l) => Math.abs((l.x + l.xEnd) / 2 - page.width / 2) <= 0.05 * page.width || isCentered(l, m)).length;
  return big || centered >= 0.5 * lines.length;
}

const DATE_RE = /\b(?:19|20)\d{2}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;
const CONTACT_RE = /@|\+?\d[\d ().-]{6,}\d|\b(?:street|st\.|road|rd\.|avenue|ave\.|lane|agent|agency|tel|phone|email)\b/i;

/** A title page's lines as Fountain title page entries. Each column of a line is read on its own: contact details on the left and a date on the right, say. */
function readTitlePage(printed: TextLine[], page: PdfPage): Entries {
  const lines = printed.flatMap((line) => line.segments.map((s) => ({ ...line, x: s.x, xEnd: s.xEnd, text: s.text, segments: [s] })));
  const add = (entries: Entries, key: string, value: string) => {
    const entry = entries.find(([k]) => k === key);
    if (entry) entry[1].push(value);
    else entries.push([key, [value]]);
  };
  const entries: Entries = [];
  const biggest = Math.max(...lines.map((l) => l.size));
  const first = lines.findIndex((l) => l.size >= biggest - 0.5);
  let end = first + 1;
  while (end < lines.length && lines[end].size >= biggest - 0.5 && lines[end - 1].y - lines[end].y <= 1.8 * biggest) end++;
  add(entries, "Title", lines.slice(first, end).map((l) => l.text).join(" "));

  const rest = [...lines.slice(0, first), ...lines.slice(end)];
  const upper = rest.filter((l) => l.y >= 0.4 * page.height);
  const lower = rest.filter((l) => l.y < 0.4 * page.height);

  let credit = false;
  let author = false;
  // Without a "by" line, a name just under the title is the author's: words with capitals, and few of them.
  const looksLikeName = (text: string) => {
    const words = text.split(/\s+/);
    return words.length <= 5 && words.every((w) => /^[\p{Lu}&]/u.test(w) || /^(?:and|de|van|von|la|le|du)$/.test(w));
  };
  if (upper.length > 0 && !upper.some((l) => /\bby\b/i.test(l.text)) && looksLikeName(upper[0].text)) {
    add(entries, "Author", upper.shift()!.text);
    author = true;
  }
  for (const line of upper) {
    const text = line.text;
    const by = /^(.*\bby)\s+(\S.*)$/i.exec(text);
    if (!credit && /\bby$/i.test(text)) {
      add(entries, "Credit", text);
      credit = true;
    } else if (!credit && by && by[1].length <= 30) {
      add(entries, "Credit", by[1]);
      add(entries, "Author", by[2]);
      credit = author = true;
    } else if (/^(?:based on|adapted from|from the)\b/i.test(text)) {
      add(entries, "Source", text);
    } else if (credit && !author) {
      add(entries, "Author", text);
      author = true;
    } else if (/©|\bcopyright\b/i.test(text)) {
      add(entries, "Copyright", text);
    } else {
      add(entries, "Notes", text);
    }
  }

  const middle = page.width / 2;
  for (const line of lower) {
    const text = line.text;
    const onRight = line.x > middle && line.xEnd > 0.6 * page.width;
    const onLeft = line.xEnd < middle + 0.1 * page.width && !(Math.abs((line.x + line.xEnd) / 2 - middle) <= 0.05 * page.width);
    if (/©|\bcopyright\b/i.test(text)) add(entries, "Copyright", text);
    else if (onRight && /\bdraft\b/i.test(text) && !DATE_RE.test(text.replace(/^.*?draft:?\s*/i, ""))) add(entries, "Draft", text.replace(/^draft:?\s*/i, "") || text);
    else if (onRight && DATE_RE.test(text)) add(entries, "Draft date", text.replace(/^(?:draft\s+)?date:?\s*/i, ""));
    else if (onLeft || CONTACT_RE.test(text)) add(entries, "Contact", text);
    else add(entries, "Notes", text);
  }
  const order = ["Title", "Credit", "Author", "Source", "Notes", "Draft", "Draft date", "Contact", "Copyright"];
  return entries.sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
}

// --- Cast lists and the like, before the play starts -------------------------

function breakdownKey(heading: string): string | undefined {
  const m = BREAKDOWN_RE.exec(heading.trim());
  if (!m) return undefined;
  const words = m[1].toLowerCase();
  if (/cast|character|personae/.test(words)) return "Characters";
  if (/breakdown|scenes/.test(words)) return "Scene Breakdown";
  if (/time/.test(words) && /setting|place/.test(words)) return /^time/.test(words) ? "Time & Setting" : "Setting & Time";
  if (/time/.test(words)) return "Time";
  return "Setting";
}

/** A line of a cast list or the like: its columns joined, and wrapped lines joined to the line they continue. */
function breakdownValues(lines: TextLine[], key: string): string[] {
  const values: string[] = [];
  const left = Math.min(...lines.map((l) => l.x));
  for (const line of lines) {
    const text = line.segments.reduce((acc, s, i) => {
      if (i === 0) return s.text;
      if (/[,:;—–-]$/.test(acc)) return `${acc} ${s.text}`;
      return `${acc}${key === "Characters" ? "," : ":"} ${s.text}`;
    }, "");
    if (values.length > 0 && line.x > left + 0.5 * line.size) values[values.length - 1] += ` ${text}`;
    else values.push(text);
  }
  return values;
}

/** A cast list's names: the capitals each line starts with. */
function castNames(values: string[]): string[] {
  const names: string[] = [];
  for (const value of values) {
    const m = /^([\p{Lu}][\p{Lu}\d .'’&-]*?)\s*(?=[,:(—–]|\s+-|\s+\p{Ll}|$)/u.exec(value);
    if (m && parseName(m[1])) names.push(m[1].trim());
  }
  return names;
}

// --- The play -----------------------------------------------------------------

function pieceOf(line: TextLine, from = 0): Piece {
  const segments = line.segments.slice(from);
  return { text: segments.map((s) => s.text).join(" "), x: segments[0].x, width: segments[segments.length - 1].xEnd - segments[0].x };
}

/** The part of a piece after its first `chars` characters, its width and position in proportion. */
function pieceAfter(piece: Piece, chars: number): Piece {
  const perChar = piece.text.length > 0 ? piece.width / piece.text.length : 0;
  const text = piece.text.slice(chars).trimStart();
  const cut = piece.text.length - text.length;
  return { text, x: piece.x + cut * perChar, width: piece.width - cut * perChar };
}

/** Whether `next` was wrapped from `prev`: its first word wouldn't have fitted on the line before. */
function wrapped(prev: Piece, next: Piece, widest: number): boolean {
  if (/[^\s-]-$/.test(prev.text)) return true;
  const perChar = next.text.length > 0 ? next.width / next.text.length : 0;
  const word = next.text.split(" ")[0];
  return prev.width + perChar * (word.length + 1) > 0.97 * widest;
}

/** Lines joined where they were wrapped, and kept apart where they were broken on purpose, as verse is. */
function reflow(pieces: Piece[], widest: number): string[] {
  const out: string[] = [];
  let prev: Piece | undefined;
  for (const piece of pieces) {
    if (prev && out.length > 0 && wrapped(prev, piece, widest)) {
      const last = out[out.length - 1];
      out[out.length - 1] = /[^\s-]-$/.test(last) ? `${last}${piece.text}` : `${last} ${piece.text}`;
    } else {
      out.push(piece.text);
    }
    prev = piece;
  }
  return out;
}

/** Backslashes before the characters Fountain reads as emphasis. */
function escape(text: string): string {
  return text.replace(/[\\*_]/g, (c) => `\\${c}`);
}

/** Makes a Fountain script of the pages of a play's PDF. */
export function fountainFromPdf(pdf: PdfPage[]): PdfImport {
  const pages = dropFurniture(pdf.map((page, i) => pageLines(page, i)));
  if (pages.every((p) => p.length === 0)) return { fountain: "", guesses: 0 };
  const m = measure(pages);
  let guesses = 0;

  const out: string[] = [];
  const entries: Entries = [];
  let firstPage = 0;
  if (isTitlePage(pages[0], pdf[0], m, pages.length)) {
    entries.push(...readTitlePage(pages[0], pdf[0]));
    firstPage = 1;
  }

  const items: Item[] = [];
  for (const page of pages.slice(firstPage)) {
    page.forEach((line, i) => items.push({ line, gap: i === 0 ? undefined : page[i - 1].y - line.y }));
  }
  const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(3, 0.3 * m.size);
  /** A line that's an act or scene title on its own, never part of a paragraph or a character's name. */
  const headingLine = (l: TextLine) =>
    l.segments.length === 1 && isHeading(l.text, { caps: isAllCapsName(l.text), bold: l.bold, centred: isCentered(l, m) && !isFullWidth(l, m) });
  const closeBelow = (i: number) => {
    const next = items[i + 1];
    return !!next && (next.gap === undefined || next.gap <= m.paragraphGap);
  };

  // Cast lists, settings and scene breakdowns before the play, under their headings.
  const known = new Set<string>();
  let start = 0;
  for (let i = 0; i < items.length; ) {
    const key = breakdownKey(items[i].line.text);
    if (!key) {
      // Anything else before them is front matter too, such as a note on the text, but it isn't a cast list.
      if (i === start && !ACT_OR_SCENE_RE.test(items[i].line.text) && !runInSplits(items[i].line.text).length) {
        let j = i + 1;
        while (j < items.length && items[j].gap !== undefined && !breakdownKey(items[j].line.text)) j++;
        if (j < items.length && breakdownKey(items[j].line.text) && items.slice(i, j).every((it) => !parseName(it.line.text))) {
          i = start = j;
          continue;
        }
      }
      break;
    }
    // A scene breakdown lists acts and scenes; elsewhere, an act or scene title starts the play.
    const startsPlay = (item: Item) =>
      ACT_OR_SCENE_RE.test(item.line.text) && (key !== "Scene Breakdown" || (item.line.segments.length === 1 && (item.gap ?? 0) > m.paragraphGap));
    let j = i + 1;
    while (j < items.length && items[j].gap !== undefined && !breakdownKey(items[j].line.text) && !startsPlay(items[j])) j++;
    const values = breakdownValues(
      items.slice(i + 1, j).map((it) => it.line),
      key,
    );
    if (key === "Characters") for (const name of castNames(values)) known.add(name);
    const both = /^(Setting|Time) & (Setting|Time)$/.exec(key);
    if (both && values.length === 2) {
      entries.push([both[1], [values[0]]], [both[2], [values[1]]]);
    } else {
      const entryKey = both ? both[1] : key;
      const entry = entries.find(([k]) => k === entryKey);
      if (entry) entry[1].push(...values);
      else entries.push([entryKey, values]);
    }
    i = start = j;
  }

  // How this script prints its character names: count each form.
  const forms: Record<CueForm, Map<string, number>> = { stacked: new Map(), column: new Map(), runIn: new Map() };
  const positions = new Map<string, number>();
  const positionOf = (line: TextLine) => (isCentered(line, m) && !isFullWidth(line, m) ? "centre" : `x${Math.round((line.x - m.left) / m.size)}`);
  const count = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
  for (let i = start; i < items.length; i++) {
    const { line } = items[i];
    const segs = line.segments;
    if (headingLine(line)) continue;
    if (segs.length >= 2) {
      const cue = parseName(segs[0].text);
      if (cue && !parseName(segs[1].text)) count(forms.column, cue.name);
    }
    if (segs.length === 1) {
      const cue = parseName(line.text);
      if (cue && closeBelow(i)) {
        count(forms.stacked, cue.name);
        count(positions, positionOf(line));
      }
      for (const split of runInSplits(line.text)) count(forms.runIn, parseName(split.name)!.name);
    }
  }
  const total = (map: Map<string, number>) => [...map.values()].reduce((a, b) => a + b, 0);
  const most = Math.max(...[forms.stacked, forms.column, forms.runIn].map(total));
  const active = (form: CueForm) => total(forms[form]) >= 2 && total(forms[form]) >= 0.2 * most;
  let cuePosition: string | undefined;
  let top = 0;
  for (const [position, n] of positions) {
    if (n > top) {
      top = n;
      cuePosition = position;
    }
  }
  const recurring = (form: CueForm, name: string) => (forms[form].get(name) ?? 0) >= 2 || known.has(name);

  /** The line as a character cue, if it is one in this script's layout. */
  const cueAt = (i: number): (Cue & { doubtful: boolean }) | undefined => {
    const { line } = items[i];
    const segs = line.segments;
    if (headingLine(line)) return undefined;
    if (active("column") && segs.length >= 2) {
      const cue = parseName(segs[0].text);
      if (cue && !parseName(segs[1].text)) return { form: "column", ...cue, rest: pieceOf(line, 1), doubtful: !recurring("column", cue.name) };
    }
    if (segs.length !== 1) return undefined;
    if (active("stacked")) {
      const cue = parseName(line.text);
      if (cue && closeBelow(i)) {
        const placed = positionOf(line) === cuePosition;
        if (placed || recurring("stacked", cue.name)) return { form: "stacked", ...cue, doubtful: !recurring("stacked", cue.name) };
        guesses++;
      }
    }
    if (active("runIn")) {
      const splits = runInSplits(line.text);
      // Where a line could split more than one way, the name seen most often wins.
      let best: { name: string; rest: string } | undefined;
      let bestCount = -1;
      for (const split of splits) {
        const n = forms.runIn.get(parseName(split.name)!.name) ?? 0;
        if (n > bestCount || (n === bestCount && split.name.length > (best?.name.length ?? 0))) {
          best = split;
          bestCount = n;
        }
      }
      if (best) {
        const cue = parseName(best.name)!;
        const piece = pieceOf(line);
        return { form: "runIn", ...cue, rest: pieceAfter(piece, piece.text.length - best.rest.length), doubtful: !recurring("runIn", cue.name) };
      }
    }
    return undefined;
  };

  // Speeches and paragraphs, in order.
  const blocks: Block[] = [];
  let speech: Speech | undefined;
  let paragraph: Paragraph | undefined;
  const lastPiece = () => speech?.pieces[speech.pieces.length - 1];
  for (let i = start; i < items.length; i++) {
    const { line, gap } = items[i];
    const newPage = gap === undefined;
    const apart = !newPage && gap > m.paragraphGap;
    const cue = cueAt(i);

    if (cue) {
      // A name repeated at the top of a page, with (CONT'D), carries on the speech.
      if (newPage && speech && cue.continued && cue.name === speech.name) {
        if (cue.rest) speech.pieces.push(cue.rest);
        continue;
      }
      if (cue.doubtful) guesses++;
      speech = { kind: "speech", name: cue.name, extension: cue.extension, pieces: [] };
      if (cue.parenthetical) speech.pieces.push({ text: cue.parenthetical, x: line.x, width: 0 });
      if (cue.rest) {
        speech.pieces.push(cue.rest);
        speech.dialogueX = cue.form === "column" ? cue.rest.x : undefined;
      }
      blocks.push(speech);
      paragraph = undefined;
      continue;
    }

    if (speech && !apart) {
      const piece = pieceOf(line);
      const atSpeech = speech.dialogueX === undefined ? true : near(piece.x, speech.dialogueX) || piece.text.startsWith("(");
      if (newPage) {
        // Across a page break, a speech goes on only in the speech's place.
        const prev = lastPiece();
        if (prev && speech.dialogueX !== undefined && near(piece.x, speech.dialogueX)) {
          if (ENDS_SENTENCE_RE.test(prev.text)) guesses++;
          speech.pieces.push(piece);
          continue;
        }
      } else if (atSpeech) {
        // Lines after the first set where the speech's lines start, for the run-in form.
        if (speech.pieces.length >= 1 && speech.dialogueX === undefined && !piece.text.startsWith("(")) speech.dialogueX = piece.x;
        speech.pieces.push(piece);
        continue;
      }
    }
    speech = undefined;

    // A paragraph cut by a page break goes on, if it stopped mid-sentence in the same place.
    if (paragraph && newPage) {
      const prev = paragraph.lines[paragraph.lines.length - 1];
      const firstLine = paragraph.lines[0];
      const sameAlignment = near(line.x, prev.x) || near(line.x, firstLine.x) || (isCentered(line, m) && isCentered(prev, m));
      const heading = (l: TextLine) => isAllCapsName(l.text) || ACT_OR_SCENE_RE.test(l.text) || LOCATION_RE.test(l.text);
      if (!ENDS_SENTENCE_RE.test(prev.text) && !heading(prev) && !heading(line) && sameAlignment) {
        paragraph.lines.push(line);
        continue;
      }
    }
    if (paragraph && !apart && !newPage && !headingLine(line) && !headingLine(paragraph.lines[paragraph.lines.length - 1])) {
      paragraph.lines.push(line);
      continue;
    }
    paragraph = { kind: "paragraph", lines: [line] };
    blocks.push(paragraph);
  }

  // How wide each kind of line runs, for telling wrapped lines from broken ones.
  const lane = (piece: Piece, centred: boolean) => (centred ? "centre" : `x${Math.round(piece.x / 3)}`);
  const widest = new Map<string, number>();
  const widen = (key: string, width: number) => widest.set(key, Math.max(widest.get(key) ?? 0, width));
  let directionsCentred = 0;
  let multiLine = 0;
  for (const block of blocks) {
    if (block.kind === "speech") {
      for (const p of block.pieces) widen("speech", p.width);
    } else {
      const centred = block.lines.every((l) => isCentered(l, m)) && block.lines.some((l) => !isFullWidth(l, m));
      for (const l of block.lines) widen(lane(pieceOf(l), centred), l.xEnd - l.x);
      if (block.lines.length >= 2) {
        multiLine++;
        if (centred && !isAllCapsName(block.lines.map((l) => l.text).join(" "))) directionsCentred++;
      }
    }
  }
  const centredDirections = directionsCentred >= 2 || (directionsCentred >= 1 && directionsCentred >= 0.3 * multiLine);

  const emitParagraph = (block: Paragraph) => {
    const pieces = block.lines.map((l) => pieceOf(l));
    const text = pieces.map((p) => p.text).join(" ");
    const one = block.lines.length === 1;
    const caps = isAllCapsName(text);
    const centred = block.lines.every((l) => isCentered(l, m)) && block.lines.some((l) => !isFullWidth(l, m));
    if (block.lines.length <= 2 && isHeading(text, { caps, bold: block.lines.every((l) => l.bold), centred })) {
      out.push(LOCATION_RE.test(text) ? escape(text) : `.${escape(text.replace(/^\.+/, ""))}`);
      return;
    }
    if (one && caps && (/:$/.test(text) || /^(?:cut|fade|dissolve|smash cut|match cut)\b/i.test(text) || (block.lines[0].x > m.center && near(block.lines[0].xEnd, m.right) && !centred))) {
      out.push(`> ${escape(text)}`);
      return;
    }
    if (centred && (caps || (!centredDirections && text.length <= 60))) {
      out.push(`>${escape(text)}<`);
      return;
    }
    const key = lane(pieces[0], centred);
    const lines = reflow(pieces, widest.get(key) ?? Math.max(...pieces.map((p) => p.width)));
    out.push(lines.map((l) => (startsNewElement(l) ? `!${escape(l)}` : escape(l))).join("\n"));
  };

  const emitSpeech = (block: Speech) => {
    const name = `${block.name}${block.extension ? ` ${block.extension}` : ""}`;
    const lines: string[] = [isAllCapsName(block.name) ? name : `@${name}`];
    const widestSpeech = widest.get("speech") ?? 0;
    let run: Piece[] = [];
    const flush = () => {
      if (run.length > 0) lines.push(...reflow(run, widestSpeech).map(escape));
      run = [];
    };
    let paren: string | undefined;
    for (let piece of block.pieces) {
      if (paren !== undefined) {
        paren += ` ${piece.text}`;
        if (!paren.includes(")")) continue;
        const close = paren.indexOf(")") + 1;
        lines.push(escape(paren.slice(0, close)));
        const after = paren.slice(close).trim();
        paren = undefined;
        if (!after) continue;
        piece = { text: after, x: piece.x, width: piece.width * (after.length / Math.max(1, piece.text.length)) };
      }
      if (piece.text.startsWith("(")) {
        flush();
        const close = piece.text.indexOf(")");
        if (close < 0) {
          paren = piece.text;
          continue;
        }
        lines.push(escape(piece.text.slice(0, close + 1)));
        const after = pieceAfter(piece, close + 1);
        if (!after.text) continue;
        piece = after;
      }
      run.push(piece);
    }
    if (paren !== undefined) lines.push(escape(paren));
    flush();
    // A name with nothing said is a name in capitals on its own; keep it as action.
    if (lines.length === 1) out.push(`!${escape(name)}`);
    else out.push(lines.join("\n"));
  };

  for (const block of blocks) {
    if (block.kind === "speech") emitSpeech(block);
    else emitParagraph(block);
  }

  const titlePage = entries.map(([key, values]) =>
    values.length === 1 ? `${key}: ${escape(values[0])}` : [`${key}:`, ...values.map((v) => `    ${escape(v)}`)].join("\n"),
  );
  const parts = [...(titlePage.length > 0 ? [titlePage.join("\n")] : []), ...out];
  return { fountain: `${parts.join("\n\n")}\n`, guesses };
}
