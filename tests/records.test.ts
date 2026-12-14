import { describe, expect, it } from "vitest";
import { linkTo, recordFileName, recordFolder, recordNote, recordsBase, recordsFolder } from "../src/fountain/records";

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
        ["draft", linkTo("Drafts/Still - Draft 2 - 2026-12-01.fountain", "Draft 2")],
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
        'draft: "[[Drafts/Still - Draft 2 - 2026-12-01.fountain|Draft 2]]"',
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
  });

  it("is as Obsidian writes it, for the default folder", () => {
    const ours = recordsBase("Records");
    expect(ours.startsWith("filters:\n  and:\n    - file.inFolder(\"Records\")\n    - file.ext == \"md\"\nproperties:\n  file.name:\n    displayName: Record\n")).toBe(true);
    expect(ours).toContain("    order:\n      - file.name\n      - kind\n      - date\n      - venue\n      - people\n      - draft\n    sort:\n      - property: date\n        direction: DESC\n");
  });
});
