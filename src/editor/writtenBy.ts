/** What an edit wrote, for the writing log. */

import type { Text, Transaction } from "@codemirror/state";
import { TITLE_PAGE_KEY_RE } from "../fountain/parser";
import { countWords } from "../fountain/runtime";

/** The user event of ticking a note off in the Script notes tab, which isn't writing. */
export const NOTE_EDIT = "edit.note";

/** The user events that are typing (or undoing it), rather than a command such as a rename. */
const TYPING_EVENTS = ["input", "delete", "undo", "redo", "move"];

/**
 * How many lines the title page takes at the top of a document, or 0
 * without one: the first block of lines, if it starts with a key and every
 * line is a key or indented under one, as the parser reads it.
 */
export function titlePageLines(doc: Text): number {
  let end = 0;
  while (end < doc.lines && doc.line(end + 1).text.trim() !== "") end++;
  if (end === 0 || !TITLE_PAGE_KEY_RE.test(doc.line(1).text)) return 0;
  for (let n = 1; n <= end; n++) {
    const text = doc.line(n).text;
    if (!TITLE_PAGE_KEY_RE.test(text) && !/^[ \t]/.test(text)) return 0;
  }
  return end;
}

/** Words on the lines from `from` to `to`, leaving out the title page. */
function bodyWords(doc: Text, from: number, to: number): number {
  const first = Math.max(doc.lineAt(from).number, titlePageLines(doc) + 1);
  const last = doc.lineAt(to).number;
  return first > last ? 0 : countWords(doc.sliceString(doc.line(first).from, doc.line(last).to));
}

/**
 * The words an edit added (or, below 0, took away), and whether it was
 * typed. Only the lines it touched are counted, since words never cross a
 * line, and the title page isn't the play, so its words don't count.
 * Undefined for a transaction that doesn't change the text, or that ticks
 * a note off.
 */
export function writtenBy(tr: Transaction): { words: number; typing: boolean } | undefined {
  if (!tr.docChanged || tr.isUserEvent(NOTE_EDIT)) return undefined;
  let fromA = Infinity;
  let toA = -1;
  let fromB = Infinity;
  let toB = -1;
  tr.changes.iterChangedRanges((a1, a2, b1, b2) => {
    fromA = Math.min(fromA, a1);
    toA = Math.max(toA, a2);
    fromB = Math.min(fromB, b1);
    toB = Math.max(toB, b2);
  });
  if (toA < 0) return undefined;
  const words = bodyWords(tr.newDoc, fromB, toB) - bodyWords(tr.startState.doc, fromA, toA);
  return { words, typing: TYPING_EVENTS.some((event) => tr.isUserEvent(event)) };
}
