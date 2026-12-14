/** The commands that add records of the play, each with its dialog. */

import { type App, Notice } from "obsidian";
import { type DraftChoice, EVENT_KINDS, eventRecord, readerRecord, SUBMISSION_STATUSES, submissionRecord } from "./fountain/records";
import { RecordModal, type RecordValues, todayIso } from "./recordModal";
import type { Records } from "./records";

/** A text value from the dialog, or null. */
const textOf = (values: RecordValues, key: string): string | null => {
  const value = values[key];
  return typeof value === "string" ? value : null;
};

/** Makes a record's note and opens it, or says why it couldn't. */
async function addRecord(records: Records, kind: Parameters<Records["add"]>[0], record: { name: string; text: string }): Promise<void> {
  try {
    await records.add(kind, record.name, record.text);
  } catch (error) {
    console.error("[fountain-stage] couldn't add the record", error);
    new Notice("Couldn't add the record. The console has the details.");
  }
}

/** Asks for a submission's details, and makes its record. `drafts` are newest first; the newest is picked to start with. */
export function addSubmission(app: App, records: Records, drafts: DraftChoice[]): void {
  new RecordModal(
    app,
    "Add submission",
    "A record of the play sent, or to send, to a theatre, company or competition. It's a note in the records folder, for anything else about it.",
    [
      { type: "text", key: "to", name: "To", desc: "The theatre, company or competition.", placeholder: "Bruntwood Prize", required: true },
      { type: "choice", key: "status", name: "Status", options: SUBMISSION_STATUSES },
      { type: "date", key: "deadline", name: "Deadline", desc: "Leave it blank if there's none." },
      { type: "date", key: "sent", name: "Sent", desc: "Leave it blank until it's sent." },
      { type: "draft", key: "draft", name: "Draft", desc: "The frozen draft sent, or to send.", drafts, value: drafts[0]?.path ?? "" },
    ],
    (values) => {
      const record = submissionRecord(
        {
          to: textOf(values, "to") ?? "",
          status: textOf(values, "status") ?? SUBMISSION_STATUSES[0],
          deadline: textOf(values, "deadline"),
          sent: textOf(values, "sent"),
          draft: drafts.find((d) => d.path === textOf(values, "draft")),
        },
        todayIso(),
      );
      void addRecord(records, "submission", record);
    },
  ).open();
}

/** Asks who a draft went to, and makes their record, with a Feedback heading for what they say. */
export function addReader(app: App, records: Records, drafts: DraftChoice[]): void {
  new RecordModal(
    app,
    "Add reader",
    "A record of a draft sent to a reader for feedback. It's a note in the records folder, with a Feedback heading to write or paste what they say under.",
    [
      { type: "text", key: "reader", name: "Reader", desc: "Who it went to.", placeholder: "Jane Smith", required: true },
      { type: "draft", key: "draft", name: "Draft", desc: "The frozen draft they have.", drafts, value: drafts[0]?.path ?? "" },
      { type: "date", key: "sent", name: "Sent", desc: "When it went to them.", value: todayIso() },
      { type: "date", key: "feedback", name: "Feedback in", desc: "When their feedback came in. Leave it blank until it does." },
    ],
    (values) => {
      const record = readerRecord({
        reader: textOf(values, "reader") ?? "",
        draft: drafts.find((d) => d.path === textOf(values, "draft")),
        sent: textOf(values, "sent"),
        feedback: textOf(values, "feedback"),
      });
      void addRecord(records, "reader", record);
    },
  ).open();
}

/** Asks about a reading, workshop, showing or production, and makes its record. */
export function addEvent(app: App, records: Records, drafts: DraftChoice[]): void {
  new RecordModal(
    app,
    "Add development event",
    "A record of a reading, workshop, showing or production of the play. It's a note in the records folder, with a Notes heading for how it went.",
    [
      { type: "choice", key: "kind", name: "Kind", options: EVENT_KINDS },
      { type: "date", key: "date", name: "Date", desc: "When it was, or the first day.", value: todayIso(), required: true },
      { type: "text", key: "venue", name: "Venue", desc: "Where it was.", placeholder: "Soho Theatre" },
      { type: "list", key: "people", name: "People", desc: "Who was involved, with commas between names.", placeholder: "Jane Smith, Sam Lee" },
      { type: "draft", key: "draft", name: "Draft", desc: "The frozen draft used.", drafts, value: drafts[0]?.path ?? "" },
    ],
    (values) => {
      const people = values.people;
      const record = eventRecord({
        kind: textOf(values, "kind") ?? EVENT_KINDS[0],
        date: textOf(values, "date") ?? todayIso(),
        venue: textOf(values, "venue"),
        people: Array.isArray(people) ? people : [],
        draft: drafts.find((d) => d.path === textOf(values, "draft")),
      });
      void addRecord(records, "event", record);
    },
  ).open();
}
