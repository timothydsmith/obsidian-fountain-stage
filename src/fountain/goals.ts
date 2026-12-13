/**
 * Writing goals: words a day, from settings, and a date to reach the play's
 * runtime target by, from a `Target date:` title-page key that never
 * prints. The pace is the runtime still to write (or cut) spread over the
 * days left, today included.
 */

import type { ParsedScript } from "./parser";
import { formatDuration } from "./runtime";
import { MONTHS } from "./titlePage";
import { dayLabel } from "./writingLog";

/** "2027-03-01" from "1 March 2027", "1 Mar 2027", "March 1, 2027" or "2027-03-01"; undefined if it isn't a real date. */
export function parseTargetDate(text: string): string | undefined {
  const t = text.trim().replace(/\s+/g, " ");
  const month = (name: string) => {
    const lower = name.toLowerCase();
    const i = MONTHS.findIndex((m) => m.toLowerCase() === lower || (lower.length >= 3 && m.toLowerCase().startsWith(lower)));
    return i < 0 ? undefined : i + 1;
  };
  let y: number | undefined;
  let m: number | undefined;
  let d: number | undefined;
  let match: RegExpExecArray | null;
  if ((match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else if ((match = /^(\d{1,2}) ([A-Za-z]+)\.? (\d{4})$/.exec(t))) [d, m, y] = [Number(match[1]), month(match[2]), Number(match[3])];
  else if ((match = /^([A-Za-z]+)\.? (\d{1,2}),? (\d{4})$/.exec(t))) [m, d, y] = [month(match[1]), Number(match[2]), Number(match[3])];
  if (y === undefined || m === undefined || d === undefined) return undefined;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return undefined;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** The date in the play's `Target date:` key, if it has one that can be read. */
export function playTargetDate(script: ParsedScript): string | undefined {
  const value = script.titleValues["target date"];
  return value ? parseTargetDate(value.join(" ")) : undefined;
}

/** Days from `today` to `date`, both counted: 1 on the day itself, 0 or less once it's passed. */
export function daysLeft(today: string, date: string): number {
  const utc = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(date) - utc(today)) / 86_400_000) + 1;
}

/** How the runtime is estimated, to turn runtime into words or pages. */
export interface PaceRates {
  method: "words" | "pages";
  wordsPerMinute: number;
  minutesPerPage: number;
}

export type Pace =
  /** The target date has gone. */
  | { kind: "passed"; date: string }
  /** Within the target already. */
  | { kind: "on"; date: string; days: number }
  /** Runtime to add (or, if `cut`, to take out) each day. */
  | { kind: "pace"; date: string; days: number; seconds: number; cut: boolean; words?: number; pages?: number };

/** `on` is targetDelta's "on target": within 15 seconds, or 5 % of a long target. */
export function pace(runtime: number, target: number, on: boolean, today: string, date: string, rates: PaceRates): Pace {
  const days = daysLeft(today, date);
  if (days <= 0) return { kind: "passed", date };
  if (on) return { kind: "on", date, days };
  const seconds = Math.abs(target - runtime) / days;
  const cut = runtime > target;
  if (rates.method === "pages") return { kind: "pace", date, days, seconds, cut, pages: seconds / 60 / rates.minutesPerPage };
  return { kind: "pace", date, days, seconds, cut, words: Math.round((seconds / 60) * rates.wordsPerMinute) };
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** "1.5 pages" or "0.3 pages". */
const pages = (n: number) => `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10} ${n === 1 ? "page" : "pages"}`;

/** "14 s a day (about 35 words of dialogue)", "cut 10 s a day (…)", "on target" or "the target date has passed". */
export function paceText(p: Pace): string {
  if (p.kind === "passed") return "the target date has passed";
  if (p.kind === "on") return "on target";
  const amount = p.words !== undefined ? plural(p.words, "word", "words") : p.pages !== undefined ? pages(p.pages) : "";
  return `${p.cut ? "cut " : ""}${formatDuration(p.seconds)} a day${amount ? ` (about ${amount})` : ""}`;
}

/** "78 days to 1 March 2027", "1 day to 1 March 2027" (the day itself), or "1 March 2027 has passed". */
export function daysText(p: Pace): string {
  if (p.kind === "passed") return `${dayLabel(p.date)} has passed`;
  return `${plural(p.days, "day", "days")} to ${dayLabel(p.date)}`;
}

/** The status bar's words today: "312 words today", or "312 / 500 words today" against a goal. */
export function todayText(words: number, goal: number): string {
  const n = words.toLocaleString("en-US").replace(/^-/, "−");
  return goal > 0 ? `${n} / ${goal.toLocaleString("en-US")} words today` : `${n} ${Math.abs(words) === 1 ? "word" : "words"} today`;
}
