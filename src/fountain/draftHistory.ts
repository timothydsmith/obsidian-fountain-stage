/**
 * Draft history: the script's size at each frozen draft and now, measured
 * as the report measures it, to show whether rewrites are tightening or
 * growing the play.
 */

import type { ScriptReport } from "./report";

export interface DraftPoint {
  /** Short, for an axis: the draft's number, or "Now" for the working script. */
  label: string;
  /** "Draft 3", "Draft 3 (2)" for a second freeze the same day, or "Working draft". */
  title: string;
  /** When it was frozen, or today for the working script, written out: "21 November 2026". */
  date: string;
  /** The script's runtime, by the method in settings, if there is one. */
  seconds?: number;
  /** Pages, as laid out in its house style, if they could be. */
  pages?: number;
  /** Characters in a scene. */
  cast: number;
  /** Words spoken. */
  words: number;
}

export interface DraftHistory {
  /** Oldest first, the script as it is now last. */
  drafts: DraftPoint[];
}

/** A draft's measures, from its report. */
export function draftPoint(report: ScriptReport, label: string, title: string, date: string): DraftPoint {
  const { totals } = report;
  return { label, title, date, seconds: totals.seconds, pages: totals.pages, cast: totals.characters, words: totals.words };
}

/** "Draft 3, 21 November 2026". */
export const draftName = (d: DraftPoint) => `${d.title}, ${d.date}`;

export type Measure = "seconds" | "pages" | "cast" | "words";

/** The measures in the order they're shown, with their names. */
export const MEASURES: readonly { key: Measure; title: string }[] = [
  { key: "seconds", title: "Runtime" },
  { key: "pages", title: "Pages" },
  { key: "cast", title: "Cast" },
  { key: "words", title: "Words spoken" },
];
