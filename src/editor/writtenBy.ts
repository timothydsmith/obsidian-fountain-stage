/** What an edit wrote, for the writing log. */

import type { Text, Transaction } from "@codemirror/state";
import { countWords } from "../fountain/runtime";

/** The user events that are typing (or undoing it), rather than a command such as a rename. */
const TYPING_EVENTS = ["input", "delete", "undo", "redo", "move"];

/**
 * The words an edit added (or, below 0, took away), and whether it was
 * typed. Only the lines it touched are counted, since words never cross a
 * line. Undefined for a transaction that doesn't change the text.
 */
export function writtenBy(tr: Transaction): { words: number; typing: boolean } | undefined {
  if (!tr.docChanged) return undefined;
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
  const lines = (doc: Text, from: number, to: number) => doc.sliceString(doc.lineAt(from).from, doc.lineAt(to).to);
  const words = countWords(lines(tr.newDoc, fromB, toB)) - countWords(lines(tr.startState.doc, fromA, toA));
  return { words, typing: TYPING_EVENTS.some((event) => tr.isUserEvent(event)) };
}
