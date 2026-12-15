/**
 * A cue script: only an actor's speeches, each after its cue, the last few
 * words of whatever comes before it. It's made as Fountain, so the PDF
 * export lays it out in the house style like any script.
 */

import type { IsAct } from "./acts";
import { cueName } from "./characters";
import { eolOf } from "./lines";
import { parseFountain, type ScriptElement } from "./parser";

/** What comes before a speech: someone's line, or a stage direction (no speaker). */
interface Cue {
  speaker?: string;
  text: string;
}

/** The last `count` words of some text, with an ellipsis if there were more. Emphasis marks are dropped. */
export function lastWords(text: string, count: number): string {
  const words = text.replace(/[*_\\]/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const kept = words.slice(-Math.max(1, count)).join(" ");
  return words.length > count ? `…${kept}` : kept;
}

/** A cue as a forced action line, so it prints as a direction whatever its words: `!SAM: …in the bag.` */
function cueLine(cue: Cue, words: number): string | undefined {
  const said = lastWords(cue.text, words);
  if (!said) return undefined;
  return `!${cue.speaker ? `${cue.speaker}: ` : ""}${said}`;
}

/**
 * The cue script of some characters (upper case) as Fountain: the title
 * page, each of their speeches as written, with the cue before it, and the
 * act and scene headings of the acts and scenes they speak in. A speech
 * that follows straight on from one of theirs has no cue.
 */
export function cueScriptSource(source: string, names: readonly string[], words: number, isAct: IsAct): string {
  const script = parseFountain(source);
  const lines = source.split(/\r?\n/);
  const eol = eolOf(source);
  const wanted = new Set(names.map((n) => n.toUpperCase()));
  const blocks: string[] = [];

  const titleEnd = script.titlePage.reduce((end, entry) => Math.max(end, entry.endLine), -1);
  if (titleEnd >= 0) blocks.push(lines.slice(0, titleEnd + 1).join(eol));

  // Headings wait until the actor speaks under them: a new scene replaces a waiting scene, a new act both.
  let act: string | undefined;
  let scene: string | undefined;
  let cue: Cue | undefined;

  const elements = script.elements;
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (el.type === "scene_heading") {
      const raw = lines[el.line];
      if (isAct(el.text)) {
        act = raw;
        scene = undefined;
      } else {
        scene = raw;
      }
      cue = undefined;
    } else if (el.type === "character") {
      const name = cueName(el.text).toUpperCase();
      // The speech runs on through its dialogue and parentheticals.
      let end = i;
      while (end + 1 < elements.length && (elements[end + 1].type === "dialogue" || elements[end + 1].type === "parenthetical")) end++;
      if (wanted.has(name)) {
        if (act !== undefined) blocks.push(act);
        if (scene !== undefined) blocks.push(scene);
        act = scene = undefined;
        const before = cue && !(cue.speaker && wanted.has(cue.speaker)) ? cueLine(cue, words) : undefined;
        if (before) blocks.push(before);
        const speech = lines.slice(el.line, elements[end].endLine + 1);
        // One half of a dual dialogue pair prints on its own.
        speech[0] = speech[0].replace(/\s*\^\s*$/, "");
        blocks.push(speech.join(eol));
      }
      const said = lastSaid(elements.slice(i + 1, end + 1));
      cue = said ? { speaker: name, text: said } : cue;
      i = end;
    } else if (el.type === "action" || el.type === "transition") {
      cue = { text: el.text };
    }
  }
  return blocks.join(eol + eol) + eol;
}

/** The last line of dialogue in a speech, or undefined if it has only parentheticals. */
function lastSaid(speech: ScriptElement[]): string | undefined {
  for (let i = speech.length - 1; i >= 0; i--) if (speech[i].type === "dialogue" && speech[i].text.trim()) return speech[i].text;
  return undefined;
}
