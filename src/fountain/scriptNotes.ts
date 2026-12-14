/**
 * Script notes for the Script notes tab: every `[[note]]` in the script, by
 * scene, apart from links (`[[>…]]`), runtime targets and alternates. A
 * note's prefix is a word before a colon at its start (`[[TODO: …]]`,
 * `[[Q: …]]`). A note is done when it starts with DONE, before its prefix
 * if it has one (`[[DONE Q: …]]`); ticking it off and on rewrites that.
 */

import { isAlternateNote } from "./alternates";
import { lineAt, lineStarts } from "./lines";
import { isLinkNote } from "./links";
import type { OutlineItem } from "./outline";
import type { ParsedScript } from "./parser";
import { isTargetNote } from "./targets";
import type { TextEdit } from "./titlePage";

export interface ScriptNote {
  /** Where the note's text starts and ends, inside its brackets. */
  from: number;
  to: number;
  /** Source line, counting from 0. */
  line: number;
  /** The prefix as written, without DONE or the colon ("TODO", "Q"), if there is one. */
  prefix?: string;
  done: boolean;
  /** What the note says after its prefix, on one line. */
  text: string;
  /** Where the prefix and DONE start and end (the colon's not included), or, without either, where the text starts. */
  prefixFrom: number;
  prefixTo: number;
}

export interface SceneNotes {
  /** The scene heading as it reads, or undefined for notes before the first scene. */
  scene?: string;
  /** The heading's line, counting from 0, or -1. */
  line: number;
  notes: ScriptNote[];
}

/** An optional DONE, then an optional one-word prefix, and the colon after them. */
const PREFIX_RE = /^(\s*)(?:(done)(?:[ \t]+([A-Za-z][\w-]{0,19}))?|([A-Za-z][\w-]{0,19}))[ \t]*:/i;

/** Reads one note's text (between the brackets, starting at `from` in the source). */
export function readNote(inner: string, from: number, line: number): ScriptNote {
  const m = PREFIX_RE.exec(inner);
  const lead = (m ? m[1] : /^\s*/.exec(inner)![0]).length;
  const done = !!m?.[2];
  const prefix = m ? (m[3] ?? m[4]) : undefined;
  // DONE and the prefix run up to the colon, less any space before it.
  const word = m ? inner.slice(lead, m[0].length - 1).trimEnd() : "";
  const rest = m ? inner.slice(m[0].length) : inner;
  return {
    from,
    to: from + inner.length,
    line,
    prefix,
    done,
    text: rest.replace(/\s+/g, " ").trim(),
    prefixFrom: from + lead,
    prefixTo: from + lead + word.length,
  };
}

/** Every note in a script that's the writer's own: not a link, a runtime target or an alternate. */
export function findNotes(source: string, script: ParsedScript): ScriptNote[] {
  const starts = lineStarts(source);
  const notes: ScriptNote[] = [];
  for (const span of script.spans) {
    if (span.kind !== "note") continue;
    const inner = source.slice(span.from + 2, span.to - 2);
    if (isLinkNote(inner) || isTargetNote(inner) || isAlternateNote(inner)) continue;
    notes.push(readNote(inner, span.from + 2, lineAt(starts, span.from)));
  }
  return notes;
}

/** The scenes in an outline, in order, at any depth. */
function scenesOf(items: OutlineItem[], out: OutlineItem[] = []): OutlineItem[] {
  for (const item of items) {
    if (item.kind === "scene") out.push(item);
    scenesOf(item.children, out);
  }
  return out;
}

/** Notes grouped by the scene they're in, in script order; only scenes with notes. */
export function notesByScene(notes: ScriptNote[], outline: OutlineItem[]): SceneNotes[] {
  const scenes = scenesOf(outline).sort((a, b) => a.line - b.line);
  const groups: SceneNotes[] = [];
  for (const note of notes) {
    let scene: OutlineItem | undefined;
    for (const s of scenes) {
      if (s.line > note.line) break;
      scene = s;
    }
    const line = scene?.line ?? -1;
    const last = groups[groups.length - 1];
    if (last?.line === line) last.notes.push(note);
    else groups.push({ scene: scene?.text, line, notes: [note] });
  }
  return groups;
}

/**
 * The edit that ticks a note off, or back on. Ticked off, `TODO` becomes
 * `DONE`, another prefix follows DONE (`DONE Q`), and a note without one
 * gains `DONE: `. Ticked back on, `DONE` alone becomes `TODO`, and DONE is
 * taken off another prefix.
 */
export function toggleNoteEdit(note: ScriptNote): TextEdit {
  const at = { from: note.prefixFrom, to: note.prefixTo };
  if (note.done) return { ...at, insert: note.prefix ?? "TODO" };
  if (note.prefix === undefined) return { from: note.prefixFrom, to: note.prefixFrom, insert: "DONE: " };
  return { ...at, insert: note.prefix.toUpperCase() === "TODO" ? "DONE" : `DONE ${note.prefix}` };
}

/** A note's prefix in upper case, for filtering: DONE on its own is a done TODO, since unticking makes it one. */
export function prefixOf(note: ScriptNote): string | undefined {
  return note.prefix?.toUpperCase() ?? (note.done ? "TODO" : undefined);
}

/** The prefixes in use, in upper case, most used first, then A to Z. */
export function notePrefixes(notes: ScriptNote[]): { prefix: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const n of notes) {
    const prefix = prefixOf(n);
    if (prefix) counts.set(prefix, (counts.get(prefix) ?? 0) + 1);
  }
  return [...counts.entries()].map(([prefix, count]) => ({ prefix, count })).sort((a, b) => b.count - a.count || (a.prefix < b.prefix ? -1 : 1));
}
