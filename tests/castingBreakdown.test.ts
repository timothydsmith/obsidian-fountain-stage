import { describe, expect, it } from "vitest";
import { castingMarkdown, castList, roleSize } from "../src/fountain/castingBreakdown";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { buildReport } from "../src/fountain/report";
import { wordsTimeline } from "../src/fountain/runtime";

describe("castList", () => {
  it("reads each character's description from the title page", () => {
    const script = parseFountain(["Title: A Play", "Characters:", "    MARGARET, sixties", "    DAVID - her son", "    Mrs Smith (Jean), a neighbour", "", ".SCENE ONE", ""].join("\n"));
    expect(castList(script)).toEqual({
      entries: [
        { name: "MARGARET", description: "sixties" },
        { name: "DAVID", description: "her son" },
        { name: "MRS SMITH", description: "a neighbour" },
      ],
      notes: [],
    });
  });

  it("reads names listed on one line", () => {
    const script = parseFountain("Characters: ANNA, TOM, MRS PIKE\n\n.SCENE ONE\n");
    expect(castList(script).entries.map((e) => e.name)).toEqual(["ANNA", "TOM", "MRS PIKE"]);
  });

  it("keeps lines that aren't characters as notes, from a Characters section", () => {
    const script = parseFountain(
      ["***Characters***", "ALEX              41 years old", "DR ABEL           Alex's therapist", "", "KARIM and DR ABEL are played by the same actor.", "", ".SCENE ONE", ""].join("\n"),
    );
    const list = castList(script);
    expect(list.entries).toEqual([
      { name: "ALEX", description: "41 years old" },
      { name: "DR ABEL", description: "Alex's therapist" },
    ]);
    expect(list.notes).toEqual(["KARIM and DR ABEL are played by the same actor."]);
  });
});

describe("castingMarkdown", () => {
  const source = [
    "Title: A Play",
    "Characters:",
    "    ANNA, thirties",
    "    TOM, her brother",
    "    RUTH, a stranger",
    "    Ruth and Tom may be played by one actor.",
    "",
    ".SCENE ONE",
    "",
    "ANNA",
    "One two three four.",
    "",
    "TOM",
    "Five six.",
    "",
    ".SCENE TWO",
    "",
    "RUTH",
    "Seven.",
    "",
    "A POSTMAN passes. ANNA waves.",
    "",
    "POSTMAN",
    "Morning.",
  ].join("\n");
  const script = parseFountain(source);
  const report = buildReport(script, buildOutline(source), { wordsPerMinute: 60, timeline: wordsTimeline(script, 60) });
  const md = castingMarkdown(report, castList(script), { title: "A Play", date: "13 December 2026" });

  it("gives each character in the list's order, then anyone else", () => {
    const headings = md.split("\n").filter((l) => l.startsWith("### "));
    expect(headings).toEqual(["### ANNA", "### TOM", "### RUTH", "### POSTMAN"]);
    expect(md).toContain("### POSTMAN\n\n*Not in the Characters list.*");
  });

  it("gives the description, part, scenes and doubling", () => {
    expect(md).toContain(
      [
        "### TOM",
        "",
        "her brother",
        "",
        "- **Part:** 1 speech and 2 words: 25% of the dialogue, about 2 s speaking.",
        "- **Scenes:** 1 of 2 (1).",
        "- **Could double with:** POSTMAN, RUTH.",
        "- **In the smallest cast:** actor 2, also playing POSTMAN.",
      ].join("\n"),
    );
    expect(md).toContain("- **Could double with:** no one: they share a scene with every other character.");
  });

  it("puts the list's other lines under Notes, and ends with the scenes", () => {
    expect(md).toContain("## Notes\n\nRuth and Tom may be played by one actor.");
    expect(md).toContain("| 2 | SCENE TWO |  |");
    expect(md).toMatch(/^# A Play: casting breakdown\n\nMade 13 December 2026\. 4 characters\. The play needs at least/);
  });

  it("keeps a listed character the script never mentions", () => {
    const text = "Characters: ANNA, MRS PIKE\n\n.SCENE ONE\n\nANNA\nHello.\n";
    const s = parseFountain(text);
    const r = buildReport(s, buildOutline(text), { wordsPerMinute: 60 });
    expect(castingMarkdown(r, castList(s), { title: "X", date: "today" })).toContain("### MRS PIKE\n\n- **Part:** No lines.\n- **Scenes:** none.");
  });

  it("says when a character has no lines", () => {
    expect(roleSize({ name: "X", speeches: 0, words: 0, share: 0, seconds: 0, scenes: [], couldDouble: [] })).toBe("No lines.");
  });
});
