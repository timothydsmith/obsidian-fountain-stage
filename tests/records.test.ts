import { describe, expect, it } from "vitest";
import { eventRecord, linkTo, readerRecord, recordFileName, recordFolder, recordNote, recordsBase, recordsFolder, submissionRecord } from "../src/fountain/records";

describe("records folder", () => {
  it("is the setting as a vault path, or Records when blank", () => {
    expect(recordsFolder(" /Play/Records/ ")).toBe("Play/Records");
    expect(recordsFolder("")).toBe("Records");
    expect(recordFolder("Records", "event")).toBe("Records/Development history");
  });
});

describe("recordNote", () => {
  it("writes dates bare, text quoted, lists as items and blanks empty", () => {
    const text = recordNote(
      [
        ["to", "Bruntwood Prize"],
        ["deadline", "2027-03-01"],
        ["sent", null],
        ["status", "Planned"],
        ["draft", linkTo("Drafts/My Play - Draft 2 - 2026-12-01.fountain", "Draft 2")],
        ["people", ["Jane", " ", "Sam \"Ace\" Lee"]],
        ["venue", "  "],
        ["tags", []],
      ],
      "## Notes\n",
    );
    expect(text).toBe(
      [
        "---",
        'to: "Bruntwood Prize"',
        "deadline: 2027-03-01",
        "sent:",
        'status: "Planned"',
        'draft: "[[Drafts/My Play - Draft 2 - 2026-12-01.fountain|Draft 2]]"',
        "people:",
        '  - "Jane"',
        '  - "Sam \\"Ace\\" Lee"',
        "venue:",
        "tags: []",
        "---",
        "",
        "## Notes",
        "",
      ].join("\n"),
    );
  });

  it("leaves the body out when there's none", () => {
    expect(recordNote([["status", "Sent"]], "")).toBe('---\nstatus: "Sent"\n---\n');
  });
});

describe("recordFileName", () => {
  it("joins parts, leaving out blanks and characters file names can't have", () => {
    expect(recordFileName(["Bruntwood: Prize", "", "2027"])).toBe("Bruntwood Prize - 2027");
    expect(recordFileName(["", " "])).toBe("Untitled");
  });
});

describe("submissionRecord", () => {
  const draft = { label: "Draft 2, 1 December 2026", title: "Draft 2", path: "Drafts/My Play - Draft 02 - 2026-12-01.fountain", pdf: "Drafts/My Play - Draft 02 - 2026-12-01.pdf" };

  it("writes the properties the base shows, linking the draft and its PDF", () => {
    const { name, text } = submissionRecord({ to: "Bruntwood: Prize", status: "Planned", deadline: "2027-01-20", sent: null, draft }, "2026-12-14");
    expect(name).toBe("Bruntwood Prize - 2027");
    expect(text).toBe(
      [
        "---",
        'to: "Bruntwood: Prize"',
        'status: "Planned"',
        "deadline: 2027-01-20",
        "sent:",
        'draft: "[[Drafts/My Play - Draft 02 - 2026-12-01.fountain|Draft 2, 1 December 2026]]"',
        'pdf: "[[Drafts/My Play - Draft 02 - 2026-12-01.pdf|Draft 2, 1 December 2026 (PDF)]]"',
        "pack:",
        "---",
        "",
        "## Notes",
        "",
      ].join("\n"),
    );
  });

  it("takes the year from the sending, or today, without a deadline", () => {
    expect(submissionRecord({ to: "Old Vic", status: "Sent", deadline: null, sent: "2025-06-01" }, "2026-12-14").name).toBe("Old Vic - 2025");
    const bare = submissionRecord({ to: "Old Vic", status: "Planned", deadline: null, sent: null, draft: { label: "Draft 1", title: "Draft 1", path: "d.fountain" } }, "2026-12-14");
    expect(bare.name).toBe("Old Vic - 2026");
    expect(bare.text).toContain("\npdf:\n");
  });
});

describe("readerRecord", () => {
  it("names the record for the reader and the draft, with a Feedback heading", () => {
    const draft = { label: "Draft 3, 21 November 2026", title: "Draft 3", path: "Drafts/My Play - Draft 03 - 2026-11-21.fountain" };
    const { name, text } = readerRecord({ reader: "Jane Smith", draft, sent: "2026-12-14", feedback: null });
    expect(name).toBe("Jane Smith - Draft 3");
    expect(text).toBe(
      [
        "---",
        'reader: "Jane Smith"',
        'draft: "[[Drafts/My Play - Draft 03 - 2026-11-21.fountain|Draft 3, 21 November 2026]]"',
        "sent: 2026-12-14",
        "feedback:",
        "---",
        "",
        "## Feedback",
        "",
      ].join("\n"),
    );
  });

  it("is named for the reader alone without a draft", () => {
    expect(readerRecord({ reader: "Sam", sent: null, feedback: "2026-12-20" }).name).toBe("Sam");
  });
});

describe("eventRecord", () => {
  it("names the record by date, kind and venue, and lists the people", () => {
    const draft = { label: "Draft 3, 21 November 2026", title: "Draft 3", path: "Drafts/My Play - Draft 03 - 2026-11-21.fountain" };
    const { name, text } = eventRecord({ kind: "Workshop", date: "2026-12-14", venue: "Soho Theatre", people: ["Jane Smith", "Sam Lee"], draft });
    expect(name).toBe("2026-12-14 - Workshop - Soho Theatre");
    expect(text).toBe(
      [
        "---",
        'kind: "Workshop"',
        "date: 2026-12-14",
        'venue: "Soho Theatre"',
        "people:",
        '  - "Jane Smith"',
        '  - "Sam Lee"',
        'draft: "[[Drafts/My Play - Draft 03 - 2026-11-21.fountain|Draft 3, 21 November 2026]]"',
        "---",
        "",
        "## Notes",
        "",
      ].join("\n"),
    );
  });

  it("leaves out a venue not given, and keeps an empty list", () => {
    const { name, text } = eventRecord({ kind: "Reading", date: "2027-02-01", venue: null, people: [] });
    expect(name).toBe("2027-02-01 - Reading");
    expect(text).toContain("\nvenue:\npeople: []\ndraft:\n");
  });
});

describe("recordsBase", () => {
  const base = recordsBase("Play's/Records");

  it("takes notes in the records folder, quoting the path", () => {
    expect(base).toContain(`filters:\n  and:\n    - 'file.inFolder("Play''s/Records")'\n    - file.ext == "md"\n`);
  });

  it("has a table of each kind, and the deadlines still to meet", () => {
    expect([...base.matchAll(/^ {2}- type: table\n {4}name: (.+)$/gm)].map((m) => m[1])).toEqual(["Submissions", "Deadlines", "Readers", "Development history"]);
    expect(base).toContain(
      [
        "    name: Deadlines",
        "    filters:",
        "      and:",
        `        - 'file.inFolder("Play''s/Records/Submissions")'`,
        "        - note.status == \"Planned\"",
        "        - note.deadline >= today()",
        "    order:",
        "      - file.name",
        "      - to",
        "      - deadline",
        "      - draft",
        "    sort:",
        "      - property: deadline",
        "        direction: ASC",
      ].join("\n"),
    );
  });

  it("names the columns", () => {
    expect(base).toContain("  note.feedback:\n    displayName: Feedback in\n");
    expect(base).toContain("  note.pack:\n    displayName: Pack\n");
  });

  it("shows each submission's pack", () => {
    expect(base).toContain("    name: Submissions\n");
    expect(base).toContain("      - sent\n      - draft\n      - pack\n    sort:\n      - property: deadline\n        direction: DESC\n");
  });

  it("is as Obsidian writes it, for the default folder", () => {
    const ours = recordsBase("Records");
    expect(ours.startsWith("filters:\n  and:\n    - file.inFolder(\"Records\")\n    - file.ext == \"md\"\nproperties:\n  file.name:\n    displayName: Record\n")).toBe(true);
    expect(ours).toContain("    order:\n      - file.name\n      - kind\n      - date\n      - venue\n      - people\n      - draft\n    sort:\n      - property: date\n        direction: DESC\n");
  });
});
