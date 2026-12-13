/**
 * The script report as CSV, one file per table: scenes, characters,
 * doubling, the pairs who share scenes and the drafts, for a spreadsheet. Numbers are written plainly (no thousands
 * separators) and runtimes as h:mm:ss, which spreadsheets read as durations.
 */

import type { ScriptReport } from "./report";

/** A CSV file to save: the end of its name ("Scenes") and its text. */
export interface CsvFile {
  table: "Scenes" | "Characters" | "Doubling" | "Pairs" | "Drafts";
  text: string;
}

/** A field, quoted when it has to be. */
function field(value: string | number | undefined): string {
  const text = value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV text, with CRLF line endings as the format asks, and a byte order mark so spreadsheets read it as UTF-8. */
export function csv(rows: (string | number | undefined)[][]): string {
  return "﻿" + rows.map((row) => row.map(field).join(",")).join("\r\n") + "\r\n";
}

/** "0:03:07", or blank without a runtime. */
export function clockTime(seconds: number | undefined): string {
  if (seconds === undefined) return "";
  const total = Math.round(seconds);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(total / 3600)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}

const pages = (n: number | undefined) => (n === undefined ? undefined : Math.round(n * 10) / 10);
const list = (names: string[]) => names.join("; ");

export function reportCsvFiles(report: ScriptReport): CsvFile[] {
  const { scenes, characters, sets, cast, pacing } = report;

  const settingOf = new Map<number, string>();
  for (const setting of sets.settings) for (const i of setting.scenes) settingOf.set(i, setting.name);
  const percent = (share: number | undefined) => (share === undefined ? undefined : Math.round(share * 1000) / 10);
  const sceneRows = scenes.map((s, i) => {
    const dialogue = pacing?.scenes[i]?.dialogue;
    return [
      s.number,
      s.title,
      s.act,
      settingOf.get(i),
      pages(s.pages),
      clockTime(s.seconds),
      clockTime(s.silence),
      s.speeches,
      s.words,
      list(s.characters),
      percent(dialogue),
      percent(dialogue === undefined ? undefined : 1 - dialogue),
    ];
  });

  const onStage = new Map((pacing?.presence ?? []).map((p) => [p.name, p.seconds]));

  const label = (i: number | undefined) => (i === undefined ? undefined : `${scenes[i].number}. ${scenes[i].title}`);
  const characterRows = characters.map((c) => [
    c.name,
    c.speeches,
    c.words,
    Math.round(c.share * 1000) / 10,
    c.words > 0 ? clockTime(c.seconds) : "",
    c.scenes.length,
    label(c.scenes[0]),
    label(c.scenes[c.scenes.length - 1]),
    clockTime(onStage.get(c.name)),
  ]);

  const actorOf = new Map<string, number>();
  cast.actors.forEach((parts, i) => parts.forEach((name) => actorOf.set(name, i + 1)));
  const doublingRows = characters
    .filter((c) => c.scenes.length > 0)
    .map((c) => [c.name, actorOf.get(c.name), list(c.couldDouble)]);

  const files: CsvFile[] = [
    {
      table: "Scenes",
      text: csv([["#", "Scene", "Act", "Setting", "Pages", "Runtime", "Silence", "Speeches", "Words", "Characters", "Dialogue (%)", "Stage directions (%)"], ...sceneRows]),
    },
    {
      table: "Characters",
      text: csv([["Character", "Speeches", "Words", "Share (%)", "Speaking", "Scenes", "First scene", "Last scene", "On stage"], ...characterRows]),
    },
    {
      table: "Doubling",
      text: csv([["Character", "Actor in the smallest cast", "Could double with"], ...doublingRows]),
    },
  ];
  const pairs = report.relationships?.pairs ?? [];
  if (pairs.length > 0) {
    files.push({
      table: "Pairs",
      text: csv([
        ["First", "Second", "Scenes together", "Scenes", "Second speaks after first", "First speaks after second"],
        ...pairs.map((p) => [p.a, p.b, p.scenes.length, p.scenes.map((i) => scenes[i].number).join(", "), p.aThenB, p.bThenA]),
      ]),
    });
  }
  if (report.history) {
    files.push({
      table: "Drafts",
      text: csv([
        ["Draft", "Date", "Runtime", "Pages", "Cast", "Words spoken"],
        ...report.history.drafts.map((d) => [d.title, d.date, clockTime(d.seconds), d.pages, d.cast, d.words]),
      ]),
    });
  }
  return files;
}
