/**
 * An actor's side: the script laid out as it always is, with their speeches
 * marked by a grey band behind each printed line, like a highlighter, and
 * their character cue in bold. The marks go on after layout, so nothing
 * reflows and the pages match the script's.
 */

import { cueName } from "../fountain/characters";
import { parseFountain, type ParsedScript } from "../fountain/parser";
import { recordFileName } from "../fountain/records";
import type { FontSet } from "./fonts";
import type { LayoutPage } from "./model";
import type { Face, PlayStyle } from "./style";

/** The script lines of some characters' speeches: each cue, and every line of dialogue and parenthetical after it. */
export interface SpeechLines {
  cues: Set<number>;
  lines: Set<number>;
}

/** The lines of every speech by one of `names` (upper case, as cues are compared). */
export function speechLines(script: ParsedScript, names: readonly string[]): SpeechLines {
  const wanted = new Set(names.map((n) => n.toUpperCase()));
  const cues = new Set<number>();
  const lines = new Set<number>();
  let theirs = false;
  for (const el of script.elements) {
    if (el.type === "character") {
      theirs = wanted.has(cueName(el.text).toUpperCase());
      if (theirs) {
        cues.add(el.line);
        lines.add(el.line);
      }
    } else if (el.type === "dialogue" || el.type === "parenthetical") {
      if (theirs) for (let line = el.line; line <= el.endLine; line++) lines.add(line);
    } else {
      theirs = false;
    }
  }
  return { cues, lines };
}

/** Every character with a speech, upper case, most speeches first. */
export function speakingCharacters(source: string): string[] {
  const counts = new Map<string, number>();
  for (const el of parseFountain(source).elements) {
    if (el.type !== "character") continue;
    const name = cueName(el.text).toUpperCase();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
}

/** A character's name as a file name has it: "MRS SMITH" is "Mrs Smith". */
export function nameForFile(name: string): string {
  return name.toLowerCase().replace(/(^|[\s'’-])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}

/** A side marks the speeches in the whole script; a cue script gives only the speeches, each after its cue. */
export type SidesForm = "side" | "cue";

/** The PDF's name, without `.pdf`: "My Play - Sides - Alex and Sam", or "My Play - Cue script - Alex". */
export function sidesName(script: string, names: readonly string[], form: SidesForm = "side"): string {
  return recordFileName([script, form === "side" ? "Sides" : "Cue script", names.map(nameForFile).join(" and ")]);
}

const BOLD: Record<Face, Face> = { regular: "bold", bold: "bold", italic: "boldItalic", boldItalic: "boldItalic" };

/** How far the band reaches past the ends of the text, as a share of the text size. */
const BAND_OVERHANG = 0.2;

/**
 * Marks the speeches on laid-out pages: their cues in bold, then a band
 * behind each printed line. The band is as tall as a line of text, or the
 * leading if that's less, so lines of a speech run into one another.
 */
export function markSpeeches(pages: LayoutPage[], speeches: SpeechLines, style: PlayStyle, fonts: FontSet): void {
  const size = style.text.size;
  const height = Math.min(style.text.leading, 1.25 * size);
  for (const page of pages) {
    for (const drawn of page.drawn) {
      if (!speeches.lines.has(drawn.line) || !drawn.extents) continue;
      const cue = speeches.cues.has(drawn.line);
      drawn.baselines.forEach((y, i) => {
        let [left, right] = drawn.extents![i];
        if (cue) {
          // The cue's own text on this line, not a first line of dialogue sharing its baseline.
          for (const t of page.texts) {
            if (Math.abs(t.y - y) > 0.01 || t.x < left - 0.01 || t.x >= right) continue;
            t.face = BOLD[t.face];
            right = Math.max(right, t.x + fonts.width(t.text, t.face, t.size));
          }
        }
        if (right <= left) return;
        const overhang = BAND_OVERHANG * size;
        (page.shapes ??= []).push({
          kind: "rect",
          x: left - overhang,
          y: y + 0.33 * size - height / 2,
          width: right - left + 2 * overhang,
          height,
          color: style.sides.band,
        });
      });
    }
  }
}
