/**
 * Records of the play: submissions, readers and development events, each a
 * Markdown note with properties in a subfolder of the records folder, and
 * `Records.base`, which shows them as tables. Plain text in and out, so it
 * can be tested; ../records.ts writes the files.
 */

import type { HistoryEntry } from "./pack";

export type RecordKind = "submission" | "reader" | "event";

/** Each kind's subfolder of the records folder. */
export const RECORD_FOLDERS: Record<RecordKind, string> = {
  submission: "Submissions",
  reader: "Readers",
  event: "Development history",
};

/** Each kind's date properties, which can start blank and are given the Date type. */
export const DATE_PROPERTIES: Record<RecordKind, readonly string[]> = {
  submission: ["deadline", "sent"],
  reader: ["sent", "feedback"],
  event: ["date"],
};

export const SUBMISSION_STATUSES = ["Planned", "Sent", "Longlisted", "Shortlisted", "Accepted", "Declined", "Withdrawn"] as const;
export const EVENT_KINDS = ["Reading", "Workshop", "Showing", "Production", "Other"] as const;

export const BASE_NAME = "Records.base";
export const DEFAULT_RECORDS_FOLDER = "Records";

/** A property's value: text, a date (`YYYY-MM-DD`), a link (`[[…]]`), a list, or nothing yet. */
export type RecordValue = string | string[] | null;

/** The records folder from its setting: a vault path, or the default for a blank one. */
export function recordsFolder(setting: string): string {
  return setting.trim().replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/^\/+|\/+$/g, "") || DEFAULT_RECORDS_FOLDER;
}

/** A kind's subfolder. */
export function recordFolder(folder: string, kind: RecordKind): string {
  return `${folder}/${RECORD_FOLDERS[kind]}`;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A value as YAML: dates bare, so Obsidian reads them as dates; text quoted. */
function yamlScalar(value: string): string {
  return DATE_RE.test(value) ? value : JSON.stringify(value);
}

/**
 * A record's note: its properties as frontmatter, then its body. Empty text
 * and lists are written with no value, so the property is there to fill in.
 */
export function recordNote(properties: [string, RecordValue][], body: string): string {
  const lines = ["---"];
  for (const [key, value] of properties) {
    if (Array.isArray(value)) {
      const items = value.map((v) => v.trim()).filter((v) => v !== "");
      lines.push(items.length === 0 ? `${key}: []` : `${key}:`, ...items.map((v) => `  - ${yamlScalar(v)}`));
    } else if (value === null || value.trim() === "") lines.push(`${key}:`);
    else lines.push(`${key}: ${yamlScalar(value.trim())}`);
  }
  lines.push("---", "");
  const text = body.trim();
  return `${lines.join("\n")}${text ? `\n${text}\n` : ""}`;
}

/** A note's file name from parts such as a theatre and a year: joined with " - ", without the characters file names can't have. */
export function recordFileName(parts: string[]): string {
  const name = parts
    .map((p) => p.replace(/[\\/:*?"<>|#^[\]]/g, " ").replace(/\s+/g, " ").trim())
    .filter((p) => p !== "")
    .join(" - ")
    .replace(/^\.+/, "");
  return name || "Untitled";
}

/** A wiki link to a vault file, with the text to show, for a property. */
export function linkTo(path: string, display?: string): string {
  return `[[${path}${display ? `|${display}` : ""}]]`;
}

/**
 * An expression in a base, as Obsidian writes it: bare, unless something in
 * it (from a folder's name) needs quoting in YAML.
 */
const expr = (text: string) => (/^[\w.]/.test(text) && !/: | #|:$|'/.test(text) ? text : `'${text.replace(/'/g, "''")}'`);
const inFolder = (path: string) => expr(`file.inFolder(${JSON.stringify(path)})`);

/** A note property's name without `note.`, as Obsidian writes columns and sorts. */
const bare = (key: string) => key.replace(/^note\./, "");

interface ViewSpec {
  name: string;
  folder: string;
  filters?: string[];
  columns: string[];
  sort: [string, "ASC" | "DESC"];
}

/** Column headings, for the base's properties. */
const DISPLAY_NAMES: [string, string][] = [
  ["file.name", "Record"],
  ["note.to", "To"],
  ["note.status", "Status"],
  ["note.deadline", "Deadline"],
  ["note.sent", "Sent"],
  ["note.draft", "Draft"],
  ["note.pdf", "PDF"],
  ["note.pack", "Pack"],
  ["note.reader", "Reader"],
  ["note.feedback", "Feedback in"],
  ["note.kind", "Kind"],
  ["note.date", "Date"],
  ["note.venue", "Venue"],
  ["note.people", "People"],
];

/**
 * `Records.base`: a table of each kind of record, and of submissions still
 * to send whose deadline hasn't passed, soonest first. Written as Obsidian
 * writes a base, so it doesn't change when Obsidian saves it. Made once, so
 * changes made to it in Obsidian stay. Columns and sorts name note
 * properties bare (`deadline`), as Obsidian does; the properties
 * section and filters use `note.`.
 */
export function recordsBase(folder: string): string {
  const submissions = recordFolder(folder, "submission");
  const views: ViewSpec[] = [
    {
      name: "Submissions",
      folder: submissions,
      columns: ["file.name", "note.to", "note.status", "note.deadline", "note.sent", "note.draft", "note.pack"],
      sort: ["note.deadline", "DESC"],
    },
    {
      name: "Deadlines",
      folder: submissions,
      filters: [expr(`note.status == "Planned"`), expr("note.deadline >= today()")],
      columns: ["file.name", "note.to", "note.deadline", "note.draft"],
      sort: ["note.deadline", "ASC"],
    },
    {
      name: "Readers",
      folder: recordFolder(folder, "reader"),
      columns: ["file.name", "note.reader", "note.draft", "note.sent", "note.feedback"],
      sort: ["note.sent", "DESC"],
    },
    {
      name: "Development history",
      folder: recordFolder(folder, "event"),
      columns: ["file.name", "note.kind", "note.date", "note.venue", "note.people", "note.draft"],
      sort: ["note.date", "DESC"],
    },
  ];
  const lines = [
    "filters:",
    "  and:",
    `    - ${inFolder(folder)}`,
    `    - ${expr(`file.ext == "md"`)}`,
    "properties:",
    ...DISPLAY_NAMES.flatMap(([key, name]) => [`  ${key}:`, `    displayName: ${name}`]),
    "views:",
  ];
  for (const view of views) {
    lines.push(
      "  - type: table",
      `    name: ${view.name}`,
      "    filters:",
      "      and:",
      `        - ${inFolder(view.folder)}`,
      ...(view.filters ?? []).map((f) => `        - ${f}`),
      "    order:",
      ...view.columns.map((c) => `      - ${bare(c)}`),
      "    sort:",
      `      - property: ${bare(view.sort[0])}`,
      `        direction: ${view.sort[1]}`,
    );
  }
  return `${lines.join("\n")}\n`;
}

/** A frozen draft a record can name: its file, and its PDF beside it if there is one. */
export interface DraftChoice {
  /** "Draft 3, 21 November 2026", as the record's link shows it. */
  label: string;
  /** "Draft 3", for a record's name. */
  title: string;
  path: string;
  pdf?: string;
}

export interface Submission {
  /** The theatre, company or competition. */
  to: string;
  deadline: string | null;
  sent: string | null;
  status: string;
  draft?: DraftChoice;
}

/** A submission's note and file name, `To - Year`, the year being the deadline's, or else the sending's, or else this one. */
export function submissionRecord(s: Submission, today: string): { name: string; text: string } {
  const year = (s.deadline ?? s.sent ?? today).slice(0, 4);
  const text = recordNote(
    [
      ["to", s.to],
      ["status", s.status],
      ["deadline", s.deadline],
      ["sent", s.sent],
      ["draft", s.draft ? linkTo(s.draft.path, s.draft.label) : null],
      ["pdf", s.draft?.pdf ? linkTo(s.draft.pdf, `${s.draft.label} (PDF)`) : null],
      ["pack", null],
    ],
    "## Notes",
  );
  return { name: recordFileName([s.to, year]), text };
}

export interface ReaderSent {
  reader: string;
  draft?: DraftChoice;
  sent: string | null;
  /** When their feedback came in, or null until it does. */
  feedback: string | null;
}

/** A reader's record of one draft: its note, with a Feedback heading to write it under, and its name, `Reader - Draft 3`. */
export function readerRecord(r: ReaderSent): { name: string; text: string } {
  const text = recordNote(
    [
      ["reader", r.reader],
      ["draft", r.draft ? linkTo(r.draft.path, r.draft.label) : null],
      ["sent", r.sent],
      ["feedback", r.feedback],
    ],
    "## Feedback",
  );
  return { name: recordFileName([r.reader, r.draft?.title ?? ""]), text };
}

export interface DevelopmentEvent {
  /** One of EVENT_KINDS. */
  kind: string;
  date: string;
  venue: string | null;
  people: string[];
  draft?: DraftChoice;
}

/** An event's note, with a Notes heading for how it went, and its name, `Date - Kind - Venue`, so they list in order. */
export function eventRecord(e: DevelopmentEvent): { name: string; text: string } {
  const text = recordNote(
    [
      ["kind", e.kind],
      ["date", e.date],
      ["venue", e.venue],
      ["people", e.people],
      ["draft", e.draft ? linkTo(e.draft.path, e.draft.label) : null],
    ],
    "## Notes",
  );
  return { name: recordFileName([e.date, e.kind, e.venue ?? ""]), text };
}

/** Where a link in a property goes: the path or name in `[[…]]`, without display text or a heading; or the text itself if it isn't a link. Blank for none. */
export function linkTarget(link: unknown): string {
  if (typeof link !== "string") return "";
  const m = /^\s*\[\[([^\]|#]*)[^\]]*\]\]\s*$/.exec(link);
  return (m ? m[1] : link).trim();
}

/** The link a submission record gives its pack. */
export const PACK_LINK_TEXT = "Submission pack";

/** What a link to a draft shows: its display text, or the name of the file it goes to. */
export function linkLabel(link: string): string {
  const m = /^\s*\[\[([^\]|]*)(?:\|([^\]]*))?\]\]\s*$/.exec(link);
  if (!m) return link.trim();
  if (m[2]?.trim()) return m[2].trim();
  const name = m[1].split("/").pop() ?? m[1];
  return name.replace(/\.[^.]+$/, "").trim();
}

/** A development event's record, from its note's properties, or undefined if it has no date. */
export function historyEntry(properties: unknown): HistoryEntry | undefined {
  if (typeof properties !== "object" || properties === null) return undefined;
  const p = properties as Record<string, unknown>;
  const date = typeof p.date === "string" ? /^\d{4}-\d{2}-\d{2}/.exec(p.date)?.[0] : undefined;
  if (!date) return undefined;
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
  const draft = text(p.draft);
  return { date, kind: text(p.kind) ?? "Event", venue: text(p.venue), draft: draft && linkLabel(draft) };
}
