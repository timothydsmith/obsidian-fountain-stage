import { describe, expect, it } from "vitest";
import { addToLog, dailyLine, dayLabel, daySummary, parseDayLabel, parseWritingLog, setDailyLine, writingLogName } from "../src/fountain/writingLog";
import { EditorState } from "@codemirror/state";
import { writtenBy } from "../src/editor/writtenBy";

describe("writing log note", () => {
  it("is named after the play", () => {
    expect(writingLogName("My Play")).toBe("My Play - Writing log");
  });

  it("writes and reads dates in full", () => {
    expect(dayLabel("2026-12-03")).toBe("3 December 2026");
    expect(parseDayLabel("3 December 2026")).toBe("2026-12-03");
    expect(parseDayLabel("3 Decembre 2026")).toBeUndefined();
  });

  it("starts a new log with a heading, a line about it and the day's row", () => {
    const { text, day } = addToLog("", "My Play", { date: "2026-12-13", words: 312, minutes: 45 });
    expect(text).toBe(
      [
        "# Writing log of My Play",
        "",
        "Words added to the script and minutes spent typing in it, day by day.",
        "",
        "| Date | Words | Minutes |",
        "| --- | --- | --- |",
        "| 13 December 2026 | 312 | 45 |",
        "",
      ].join("\n"),
    );
    expect(day).toEqual({ date: "2026-12-13", words: 312, minutes: 45 });
  });

  it("adds to the day's row, as a second device would", () => {
    const first = addToLog("", "My Play", { date: "2026-12-13", words: 1200, minutes: 45 }).text;
    const { text, day } = addToLog(first, "My Play", { date: "2026-12-13", words: -8, minutes: 3 });
    expect(day).toEqual({ date: "2026-12-13", words: 1192, minutes: 48 });
    expect(parseWritingLog(text)).toEqual([day]);
    expect(text).toContain("| 13 December 2026 | 1,192 | 48 |");
  });

  it("puts a new day in date order, keeping the rest of the note", () => {
    let text = addToLog("", "My Play", { date: "2026-12-10", words: 100, minutes: 10 }).text;
    text = addToLog(text, "My Play", { date: "2026-12-13", words: 300, minutes: 30 }).text;
    text = `${text}\nA note of my own.\n`;
    text = addToLog(text, "My Play", { date: "2026-12-11", words: 200, minutes: 20 }).text;
    expect(parseWritingLog(text).map((d) => d.date)).toEqual(["2026-12-10", "2026-12-11", "2026-12-13"]);
    expect(text).toContain("A note of my own.");
  });

  it("keeps a note's line endings", () => {
    const text = addToLog("", "My Play", { date: "2026-12-10", words: 1, minutes: 0 }).text.replace(/\n/g, "\r\n");
    const after = addToLog(text, "My Play", { date: "2026-12-11", words: 2, minutes: 0 }).text;
    expect(after.split("\r\n").length).toBe(after.split("\n").length);
  });

  it("reads negative days, written either way", () => {
    expect(parseWritingLog("| 1 December 2026 | −8 | 4 |\n| 2 December 2026 | -1,050 | 0 |")).toEqual([
      { date: "2026-12-01", words: -8, minutes: 4 },
      { date: "2026-12-02", words: -1050, minutes: 0 },
    ]);
  });
});

describe("daily note line", () => {
  const day = { date: "2026-12-13", words: 312, minutes: 45 };

  it("sums up the day, linking to the log", () => {
    expect(daySummary(day)).toBe("312 words, 45 min");
    expect(daySummary({ date: "2026-12-13", words: -1, minutes: 0 })).toBe("−1 word");
    expect(dailyLine("My Play - Writing log", "My Play", day)).toBe("- [[My Play - Writing log|My Play]]: 312 words, 45 min");
  });

  it("goes at the end of the daily note, then is updated in place", () => {
    const line = dailyLine("My Play - Writing log", "My Play", day);
    const first = setDailyLine("# Today\n\n- Walk\n", "My Play - Writing log", line);
    expect(first).toBe("# Today\n\n- Walk\n- [[My Play - Writing log|My Play]]: 312 words, 45 min\n");
    const later = dailyLine("My Play - Writing log", "My Play", { ...day, words: 500 });
    const second = setDailyLine(`${first}- Shop\n`, "My Play - Writing log", later);
    expect(second).toBe("# Today\n\n- Walk\n- [[My Play - Writing log|My Play]]: 500 words, 45 min\n- Shop\n");
  });

  it("fills an empty daily note", () => {
    expect(setDailyLine("", "My Play - Writing log", "- x")).toBe("- x\n");
  });
});

describe("writtenBy", () => {
  const state = EditorState.create({ doc: "ANNA\nOne two three.\n\nTOM\nFour." });

  it("counts the words an edit adds or takes away, on the lines it touched", () => {
    const typed = state.update({ changes: { from: 14, insert: " four five" }, userEvent: "input.type" });
    expect(writtenBy(typed)).toEqual({ words: 2, typing: true });
    // Joining two words into one takes one away.
    const joined = state.update({ changes: { from: 8, to: 9 }, userEvent: "delete.backward" });
    expect(writtenBy(joined)).toEqual({ words: -1, typing: true });
    // Taking out a line break joins the lines, and their words still count once.
    const lines = state.update({ changes: { from: 4, to: 5, insert: " " }, userEvent: "delete" });
    expect(writtenBy(lines)).toEqual({ words: 0, typing: true });
  });

  it("counts a command's edits as words, not typing", () => {
    const renamed = state.update({ changes: [{ from: 0, to: 4, insert: "ANNA MAY" }, { from: 21, to: 24, insert: "THOMAS" }], userEvent: "edit.rename" });
    expect(writtenBy(renamed)).toEqual({ words: 1, typing: false });
  });

  it("leaves the title page out", () => {
    const titled = EditorState.create({ doc: "Title: My Play\nTarget: 90 min\n\nANNA\nOne." });
    const key = titled.update({ changes: { from: 28, insert: "\nTarget date: 1 March 2027" }, userEvent: "edit.target" });
    expect(writtenBy(key)).toEqual({ words: 0, typing: false });
    const typed = titled.update({ changes: { from: 7, insert: "My Play " }, userEvent: "input.type" });
    expect(writtenBy(typed)).toEqual({ words: 0, typing: true });
    // An edit across the title page and the play counts only the play's words.
    const across = titled.update({ changes: { from: 0, to: titled.doc.length, insert: "Title: My Play\n\nANNA\nOne two." } });
    expect(writtenBy(across)?.words).toBe(1);
    // Without a title page, a line with a colon is the play.
    const plain = EditorState.create({ doc: "INT. ROOM\n\nNote: this." });
    expect(writtenBy(plain.update({ changes: { from: 22, insert: " Here" } }))?.words).toBe(1);
  });

  it("ignores a transaction that leaves the text alone", () => {
    expect(writtenBy(state.update({ selection: { anchor: 3 } }))).toBeUndefined();
  });
});
