/**
 * The submission pack: one PDF of what theatres and competitions ask for.
 * This is what goes in it, in order, and the Markdown of the parts written
 * for it. The PDF is put together by ../pdf/pack.
 */

import type { ScriptReport } from "./report";
import { formatCount } from "./reportMarkdown";
import { formatDuration } from "./runtime";
import { longDate } from "./titlePage";

export type PackPart = "titlePage" | "glance" | "synopsis" | "characters" | "history" | "samples" | "bio";

/** The parts in the order they print, with how the dialog names them. */
export const PACK_PARTS: readonly { id: PackPart; name: string; desc: string }[] = [
  { id: "titlePage", name: "Title page", desc: "The script's own title page." },
  { id: "glance", name: "At a glance", desc: "The cast size, with doubling, the running time and the length." },
  { id: "synopsis", name: "Synopsis", desc: "The scenes, each with its synopsis, as Save synopsis as note gathers them." },
  { id: "characters", name: "Character breakdown", desc: "Each character's description, part and scenes, as the casting breakdown gives them." },
  { id: "history", name: "Development history", desc: "Readings, workshops, showings and productions from the records, newest first." },
  { id: "samples", name: "Sample pages", desc: "The script's first pages, as Export to PDF lays them out." },
  { id: "bio", name: "Bio", desc: "A note about you, printed last." },
];

/** What the pack dialog asks, remembered for next time. */
export interface PackChoices {
  parts: Record<PackPart, boolean>;
  /** How many sample pages. */
  samplePages: number;
  /** The bio note's path, or blank for none. */
  bio: string;
}

export const DEFAULT_PACK: PackChoices = {
  parts: { titlePage: true, glance: true, synopsis: true, characters: true, history: true, samples: true, bio: true },
  samplePages: 10,
  bio: "",
};

/** The most sample pages a pack may have. */
export const MAX_SAMPLE_PAGES = 100;

/** Pack choices as saved, with defaults for what's missing or the wrong kind. */
export function readPackChoices(saved: unknown): PackChoices {
  const s = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  const savedParts = (typeof s.parts === "object" && s.parts !== null ? s.parts : {}) as Record<string, unknown>;
  const parts = { ...DEFAULT_PACK.parts };
  for (const { id } of PACK_PARTS) if (typeof savedParts[id] === "boolean") parts[id] = savedParts[id];
  const pages = s.samplePages;
  return {
    parts,
    samplePages: typeof pages === "number" && Number.isInteger(pages) && pages >= 1 ? Math.min(pages, MAX_SAMPLE_PAGES) : DEFAULT_PACK.samplePages,
    bio: typeof s.bio === "string" ? s.bio : DEFAULT_PACK.bio,
  };
}

const plural = (n: number, one: string, many: string) => `${formatCount(n)} ${n === 1 ? one : many}`;

/** The play at a glance: its cast size, running time and length, as far as they're known. */
export function glanceMarkdown(report: ScriptReport): string {
  const { totals, cast } = report;
  const parts = cast.actors.reduce((n, actor) => n + actor.length, 0);
  const out = ["# At a glance", ""];
  if (cast.size > 0) {
    const doubling = parts > cast.size ? `, playing ${plural(parts, "part", "parts")} with doubling` : "";
    out.push(`- **Cast:** ${plural(cast.size, "actor", "actors")}${doubling}.`);
  }
  if (totals.seconds !== undefined && totals.seconds > 0) out.push(`- **Running time:** about ${formatDuration(totals.seconds)}.`);
  const length = [
    totals.pages !== undefined ? plural(totals.pages, "page", "pages") : "",
    totals.acts > 0 ? plural(totals.acts, "act", "acts") : "",
    totals.scenes > 0 ? plural(totals.scenes, "scene", "scenes") : "",
  ].filter(Boolean);
  if (length.length > 0) out.push(`- **Length:** ${length.join(", ")}.`);
  return out.join("\n") + "\n";
}

/** Whether the play at a glance has anything to say. */
export function hasGlance(report: ScriptReport): boolean {
  return glanceMarkdown(report).includes("- **");
}

/**
 * The synopsis as Save synopsis as note gathers it, for a reader rather than the
 * writer: titled Synopsis, without the line saying when it was made, and
 * without the "No synopsis yet" of scenes that have none.
 */
export function packSynopsis(markdown: string): string {
  const lines = markdown.split("\n");
  const out = ["# Synopsis"];
  let i = 1;
  // The line saying when it was made, and the blank line after it.
  while (i < lines.length && (lines[i].trim() === "" || lines[i].startsWith("Made "))) i++;
  out.push("");
  for (; i < lines.length; i++) if (lines[i].trim() !== "*No synopsis yet.*") out.push(lines[i]);
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

/** The casting breakdown, titled Character breakdown, without when it was made. */
export function packCharacters(markdown: string): string {
  const lines = markdown.split("\n");
  lines[0] = "# Character breakdown";
  const made = lines.findIndex((line) => line.startsWith("Made "));
  if (made >= 0) lines[made] = lines[made].replace(/^Made [^.]*\.\s*/, "");
  return lines.join("\n");
}

/** A development event, as the pack lists it. */
export interface HistoryEntry {
  /** YYYY-MM-DD. */
  date: string;
  kind: string;
  venue?: string;
  /** How the draft used is named, such as "Draft 3, 21 November 2026". */
  draft?: string;
}

/** A date written out, from YYYY-MM-DD: "21 November 2026". */
function writtenDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? longDate(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : iso;
}

/** Brackets and other marks that would read as Markdown, taken out of text from a record. */
const plainText = (text: string) => text.replace(/[*_`[\]#|<>\\]/g, "").trim();

/** The development history, newest first, one event to a line. Undefined when there are none. */
export function historyMarkdown(entries: readonly HistoryEntry[]): string | undefined {
  if (entries.length === 0) return undefined;
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const out = ["# Development history", ""];
  for (const e of sorted) {
    const what = [plainText(e.kind), e.venue ? plainText(e.venue) : ""].filter(Boolean).join(", ");
    const draft = e.draft ? ` (${plainText(e.draft)})` : "";
    out.push(`- **${writtenDate(e.date)}:** ${what}${draft}.`);
  }
  return out.join("\n") + "\n";
}
