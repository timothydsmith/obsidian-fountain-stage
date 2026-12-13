/**
 * The casting breakdown: each character with their description from the
 * Characters list, the size of their part, their scenes, and who they could
 * double with, as a Markdown note to send to a director or casting agent.
 */

import { listName } from "./characters";
import type { ParsedScript } from "./parser";
import type { CharacterReport, ScriptReport } from "./report";
import { castSummary, formatCount, formatShare, sceneNumbers } from "./reportMarkdown";
import { formatDuration } from "./runtime";

export interface CastEntry {
  /** Upper case, as the report names characters. */
  name: string;
  /** What the list says after the name, or "" for nothing. */
  description: string;
}

export interface CastList {
  entries: CastEntry[];
  /** Lines in the list that aren't characters, such as "KARIM and DR ABEL are played by the same actor." */
  notes: string[];
}

/** Characters in capitals, separated by commas, all on one line: "ANNA, TOM, MRS PIKE". */
function namesOnly(line: string): string[] | undefined {
  const parts = line.split(",").map((p) => p.trim());
  if (parts.length < 2 || !parts.every((p) => p !== "" && /\p{L}/u.test(p) && !/\p{Ll}/u.test(p) && p.split(/\s+/).length <= 4)) return undefined;
  return parts;
}

/** What follows the name in a list entry, without the comma, dash or spaces between. */
function descriptionAfter(line: string, name: string): string {
  // The name as written may be in mixed case or have a part in brackets ("Mrs Smith (Jean)").
  const at = line.toUpperCase().indexOf(name);
  let rest = at >= 0 ? line.slice(at + name.length) : "";
  rest = rest.replace(/^\s*\([^)]*\)/, "");
  return rest.replace(/^[\s,:;–—-]+/, "").trim();
}

/** The script's Characters list, from its title page or a `***Characters***` section. */
export function castList(script: ParsedScript): CastList {
  const entries: CastEntry[] = [];
  const notes: string[] = [];
  const add = (name: string, description: string) => {
    if (!entries.some((e) => e.name === name)) entries.push({ name, description });
  };
  for (const value of script.titleValues.characters ?? []) {
    for (const raw of value.split("\n")) {
      const line = raw.trim();
      if (line === "") continue;
      const several = namesOnly(line);
      if (several) {
        for (const name of several) add(name.toUpperCase(), "");
        continue;
      }
      const name = listName(line);
      if (name) add(name, descriptionAfter(line, name));
      else notes.push(line);
    }
  }
  return { entries, notes };
}

export interface CastingOptions {
  /** The script's name. */
  title: string;
  /** When it was made, as it should read. */
  date: string;
}

const plural = (n: number, one: string, many: string) => `${formatCount(n)} ${n === 1 ? one : many}`;

/** How big a part is: speeches, words, share of the dialogue and time speaking. */
export function roleSize(c: CharacterReport): string {
  if (c.speeches === 0) return "No lines.";
  const share = formatShare(c.share);
  return `${plural(c.speeches, "speech", "speeches")} and ${plural(c.words, "word", "words")}: ${share} of the dialogue, ${c.seconds < 0.5 ? "under a second" : `about ${formatDuration(c.seconds)}`} speaking.`;
}

export function castingMarkdown(report: ScriptReport, list: CastList, options: CastingOptions): string {
  const { characters, scenes, cast } = report;
  const byName = new Map(characters.map((c) => [c.name, c]));
  const described = new Map(list.entries.map((e) => [e.name, e.description]));
  // The list's order, then anyone else who speaks or is seen, biggest part first.
  // A listed character the script never mentions has no lines and no scenes.
  const order: CharacterReport[] = [
    ...list.entries.map((e) => byName.get(e.name) ?? { name: e.name, speeches: 0, words: 0, share: 0, seconds: 0, scenes: [], couldDouble: [] }),
    ...characters.filter((c) => !described.has(c.name) && (c.speeches > 0 || c.scenes.length > 0)),
  ];
  const actorOf = new Map<string, string[]>();
  for (const parts of cast.actors) for (const name of parts) actorOf.set(name, parts);

  const out: string[] = [`# ${options.title}: casting breakdown`, ""];
  const count = plural(order.length, "character", "characters");
  out.push(`Made ${options.date}. ${count}${cast.size > 0 ? `. ${castSummary(cast)}` : "."}`, "");

  if (list.notes.length > 0) {
    out.push("## Notes", "");
    for (const note of list.notes) out.push(note, "");
  }

  out.push("## Characters", "");
  for (const c of order) {
    out.push(`### ${c.name}`, "");
    const description = described.get(c.name);
    if (description) out.push(description, "");
    else if (description === undefined) out.push("*Not in the Characters list.*", "");
    out.push(`- **Part:** ${roleSize(c)}`);
    out.push(
      c.scenes.length === 0
        ? "- **Scenes:** none."
        : `- **Scenes:** ${formatCount(c.scenes.length)} of ${formatCount(scenes.length)} (${sceneNumbers(c.scenes, scenes)}).`,
    );
    if (c.scenes.length > 0) {
      out.push(`- **Could double with:** ${c.couldDouble.length > 0 ? `${c.couldDouble.join(", ")}.` : "no one: they share a scene with every other character."}`);
    }
    const parts = actorOf.get(c.name);
    if (parts && cast.actors.some((p) => p.length > 1)) {
      const others = parts.filter((name) => name !== c.name);
      const actor = cast.actors.indexOf(parts) + 1;
      out.push(`- **In the smallest cast:** actor ${actor}${others.length > 0 ? `, also playing ${others.join(", ")}` : ", playing only this part"}.`);
    }
    out.push("");
  }

  if (cast.actors.some((parts) => parts.length > 1)) {
    out.push("## Smallest cast", "", "One way to share out the parts, an actor to a line:", "");
    cast.actors.forEach((parts, i) => out.push(`${i + 1}. ${parts.join(", ")}`));
    out.push("");
  }

  if (scenes.length > 0) {
    out.push("## Scenes", "", "| # | Scene | Act |", "| ---: | --- | --- |");
    for (const s of scenes) out.push(`| ${s.number} | ${s.title.replace(/\|/g, "\\|")} | ${(s.act ?? "").replace(/\|/g, "\\|")} |`);
    out.push("");
  }
  return out.join("\n");
}
