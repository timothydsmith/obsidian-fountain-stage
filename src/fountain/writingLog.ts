/**
 * The writing log: words added to the script and time spent typing in it,
 * day by day, kept in a note beside the script (`Play - Writing log.md`),
 * and a line for the day in the daily note, if wanted.
 *
 * Words are net, as a sprint counts them: cutting counts against the day.
 * Typing time counts the gaps between keystrokes up to `TYPING_GAP_MS`, so
 * a pause to think counts and a walk away doesn't.
 */

import { formatDuration } from "./runtime";
import { MONTHS, longDate, safeFileName } from "./titlePage";

/** The longest gap between keystrokes that still counts as writing. */
export const TYPING_GAP_MS = 5 * 60_000;

export interface WritingDay {
  /** "2026-12-13". */
  date: string;
  /** Net words added. */
  words: number;
  minutes: number;
}

/** The writing log's name, without `.md`. */
export function writingLogName(title: string): string {
  return `${safeFileName(title)} - Writing log`;
}

/** "13 December 2026" from "2026-12-13". */
export function dayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return longDate(new Date(y, m - 1, d));
}

/** "2026-12-13" from "13 December 2026", or undefined. */
export function parseDayLabel(label: string): string | undefined {
  const match = /^(\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec(label.trim());
  if (!match) return undefined;
  const month = MONTHS.findIndex((m) => m.toLowerCase() === match[2].toLowerCase());
  if (month < 0) return undefined;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${match[3]}-${pad(month + 1)}-${pad(Number(match[1]))}`;
}

/** A whole number as written in the log: "1,204", "−8" or "-8". */
function parseNumber(text: string): number | undefined {
  const plain = text.trim().replace(/,/g, "").replace(/^−/, "-");
  return /^-?\d+$/.test(plain) ? Number(plain) : undefined;
}

/** Each table row of the log that's a day, in the order written. Other lines are left alone. */
export function parseWritingLog(text: string): WritingDay[] {
  const days: WritingDay[] = [];
  for (const line of text.split(/\r?\n/)) {
    const day = rowDay(line);
    if (day) days.push(day);
  }
  return days;
}

function rowDay(line: string): WritingDay | undefined {
  const match = /^\s*\|([^|]*)\|([^|]*)\|([^|]*)\|\s*$/.exec(line);
  if (!match) return undefined;
  const date = parseDayLabel(match[1]);
  const words = parseNumber(match[2]);
  const minutes = parseNumber(match[3]);
  return date !== undefined && words !== undefined && minutes !== undefined ? { date, words, minutes } : undefined;
}

const row = (day: WritingDay) => `| ${dayLabel(day.date)} | ${day.words.toLocaleString("en-US")} | ${day.minutes} |`;

/**
 * The log with `add` added to its day's row: the row's words and minutes go
 * up by it, or a row is put in for the day, in date order. Anything else in
 * the note is kept. Returns the day's totals too.
 */
export function addToLog(text: string, play: string, add: WritingDay): { text: string; day: WritingDay } {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.trim() === "" ? [] : text.replace(/\s*$/, "").split(/\r?\n/);
  let total: WritingDay | undefined;
  for (let i = 0; i < lines.length; i++) {
    const day = rowDay(lines[i]);
    if (day?.date !== add.date) continue;
    total = { date: add.date, words: day.words + add.words, minutes: day.minutes + add.minutes };
    lines[i] = row(total);
    break;
  }
  if (!total) {
    total = add;
    const rows = lines.map((line, i) => ({ i, day: rowDay(line) })).filter((r) => r.day);
    if (rows.length === 0) {
      if (lines.length === 0) lines.push(`# Writing log of ${play}`, "", "Words added to the script and minutes spent typing in it, day by day.");
      lines.push("", "| Date | Words | Minutes |", "| --- | --- | --- |", row(add));
    } else {
      const after = rows.filter((r) => (r.day as WritingDay).date < add.date);
      const at = after.length > 0 ? after[after.length - 1].i + 1 : rows[0].i;
      lines.splice(at, 0, row(add));
    }
  }
  return { text: lines.join(eol) + eol, day: total };
}

/** "312 words, 45 min" for a day. */
export function daySummary(day: WritingDay): string {
  const words = `${day.words.toLocaleString("en-US").replace(/^-/, "−")} ${Math.abs(day.words) === 1 ? "word" : "words"}`;
  return day.minutes > 0 ? `${words}, ${formatDuration(day.minutes * 60)}` : words;
}

/** The daily note's line for the script, linking to its log: "- [[My Play - Writing log|My Play]]: 312 words, 45 min". */
export function dailyLine(logName: string, play: string, day: WritingDay): string {
  const label = play.replace(/[[\]|]/g, "");
  return `- [[${logName}|${label}]]: ${daySummary(day)}`;
}

/** The daily note with the script's line put in, in place of an earlier one, or at the end. */
export function setDailyLine(text: string, logName: string, line: string): string {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith(`- [[${logName}|`) || l.startsWith(`- [[${logName}]]`));
  if (at >= 0) {
    lines[at] = line;
    return lines.join(eol);
  }
  const body = text.replace(/\s*$/, "");
  return body === "" ? line + eol : `${body}${eol}${line}${eol}`;
}

