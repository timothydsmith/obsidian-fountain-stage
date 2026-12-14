import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { NOTE_EDIT, writtenBy } from "../src/editor/writtenBy";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { findNotes, notePrefixes, notesByScene, prefixOf, readNote, type ScriptNote, toggleNoteEdit } from "../src/fountain/scriptNotes";

const source = [
  "Title: Notes",
  "",
  "[[TODO: an opening image]]",
  "",
  "INT. KITCHEN - DAY",
  "[[target: 2 min]]",
  "",
  "Anna fills the kettle. [[Q: whose kettle is it?]]",
  "",
  "ANNA",
  "We keep it. [[>Beat - Catalyst]]",
  "",
  "[[alt: We sell it.]]",
  "",
  "INT. HALL - NIGHT",
  "",
  "[[DONE: cut the stairs]] Tom waits. [[DONE Q: is he",
  "wet?]]",
  "",
  "/* [[TODO: in the boneyard]] */",
  "[[a plain note]]",
].join("\n");

const notes = findNotes(source, parseFountain(source));

function toggled(note: ScriptNote): string {
  const edit = toggleNoteEdit(note);
  return source.slice(0, edit.from) + edit.insert + source.slice(edit.to);
}

describe("findNotes", () => {
  it("finds the writer's notes, not links, targets, alternates or the boneyard", () => {
    expect(notes.map((n) => [n.line, n.prefix, n.done, n.text])).toEqual([
      [2, "TODO", false, "an opening image"],
      [7, "Q", false, "whose kettle is it?"],
      [16, undefined, true, "cut the stairs"],
      [16, "Q", true, "is he wet?"],
      [20, undefined, false, "a plain note"],
    ]);
  });

  it("reads only one word as a prefix", () => {
    expect(readNote("done with this scene: cut", 0, 0)).toMatchObject({ prefix: undefined, done: false, text: "done with this scene: cut" });
    expect(readNote(" todo : x", 0, 0)).toMatchObject({ prefix: "todo", done: false, text: "x", prefixFrom: 1, prefixTo: 5 });
  });
});

describe("notesByScene", () => {
  it("groups notes under the scene they're in", () => {
    const groups = notesByScene(notes, buildOutline(source));
    expect(groups.map((g) => [g.scene, g.line, g.notes.length])).toEqual([
      [undefined, -1, 1],
      ["INT. KITCHEN - DAY", 4, 1],
      ["INT. HALL - NIGHT", 14, 3],
    ]);
  });
});

describe("ticking notes", () => {
  it("writes DONE in place of TODO, before another prefix, or as a prefix", () => {
    expect(toggled(notes[0])).toContain("[[DONE: an opening image]]");
    expect(toggled(notes[1])).toContain("[[Q: whose kettle is it?]]".replace("Q:", "DONE Q:"));
    expect(toggled(notes[4])).toContain("[[DONE: a plain note]]");
  });

  it("turns DONE back into TODO, or takes it off another prefix", () => {
    expect(toggled(notes[2])).toContain("[[TODO: cut the stairs]]");
    expect(toggled(notes[3])).toContain("[[Q: is he\nwet?]]");
  });

  it("comes back to where it started, given a prefix", () => {
    const once = toggled(notes[1]);
    const again = findNotes(once, parseFountain(once))[1];
    expect(again).toMatchObject({ prefix: "Q", done: true });
    const edit = toggleNoteEdit(again);
    expect(once.slice(0, edit.from) + edit.insert + once.slice(edit.to)).toBe(source);
  });

  it("files DONE on its own under TODO", () => {
    expect(notes.map(prefixOf)).toEqual(["TODO", "Q", "TODO", "Q", undefined]);
    expect(notePrefixes(notes)).toEqual([
      { prefix: "Q", count: 2 },
      { prefix: "TODO", count: 2 },
    ]);
  });

  it("isn't counted as writing", () => {
    const state = EditorState.create({ doc: source });
    const edit = toggleNoteEdit(notes[4]);
    expect(writtenBy(state.update({ changes: edit, userEvent: NOTE_EDIT }))).toBeUndefined();
    expect(writtenBy(state.update({ changes: edit, userEvent: "input" }))?.words).toBe(1);
  });
});
