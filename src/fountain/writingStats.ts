/**
 * Figures from the writing log for the Writing progress tab: totals, each
 * month, and each draft, where a draft's writing is the days from the
 * freeze before it to its own freeze.
 */

import { MONTHS } from "./titlePage";
import type { WritingDay } from "./writingLog";

export interface WritingTotals {
  /** Days with any words or minutes. */
  days: number;
  words: number;
  minutes: number;
}

const written = (d: WritingDay) => d.words !== 0 || d.minutes > 0;

function total(days: WritingDay[]): WritingTotals {
  const counted = days.filter(written);
  return { days: counted.length, words: counted.reduce((n, d) => n + d.words, 0), minutes: counted.reduce((n, d) => n + d.minutes, 0) };
}

/** The log as one row a day, in date order: rows for the same day (as two devices might leave them) added together. */
export function byDay(days: WritingDay[]): WritingDay[] {
  const map = new Map<string, WritingDay>();
  for (const d of days) {
    const day = map.get(d.date);
    map.set(d.date, day ? { date: d.date, words: day.words + d.words, minutes: day.minutes + d.minutes } : { ...d });
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Everything in the log, and the seven days to `today`, today included. */
export function writingTotals(days: WritingDay[], today: string): { all: WritingTotals; week: WritingTotals } {
  const weekStart = addDays(today, -6);
  return { all: total(days), week: total(days.filter((d) => d.date >= weekStart && d.date <= today)) };
}

export interface MonthRow extends WritingTotals {
  /** "December 2026". */
  month: string;
}

/** Each month with writing in it, latest first. */
export function monthRows(days: WritingDay[]): MonthRow[] {
  const months = new Map<string, WritingDay[]>();
  for (const d of days.filter(written)) {
    const key = d.date.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), d]);
  }
  return [...months.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([key, list]) => ({ month: `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`, ...total(list) }));
}

export interface DraftPeriod {
  /** "Draft 3", or "Working draft". */
  title: string;
  /** When it was frozen, as an ISO date; none for the working draft. */
  frozen?: string;
}

export interface DraftRow extends DraftPeriod, WritingTotals {}

/**
 * The writing that went into each draft: the days after the freeze before
 * it, up to and including its own. Drafts frozen the same day as the one
 * before get none of that day. `drafts` are in order, the working draft last.
 */
export function draftRows(days: WritingDay[], drafts: DraftPeriod[]): DraftRow[] {
  let after = "";
  return drafts.map((draft) => {
    const until = draft.frozen;
    const theirs = days.filter((d) => d.date > after && (until === undefined || d.date <= until));
    if (until !== undefined && until > after) after = until;
    return { ...draft, ...total(theirs) };
  });
}

/** An ISO date `n` days after (or, below 0, before) another. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d + n));
  const pad = (k: number) => String(k).padStart(2, "0");
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;
}

/** The day of the week, Monday 0 to Sunday 6. */
export function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}
