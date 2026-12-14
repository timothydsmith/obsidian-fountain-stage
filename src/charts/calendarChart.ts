/**
 * The calendar of writing days: a square a day, a column a week from Monday
 * at the top, up to a year ending with this week, each shaded by the words
 * added that day. Days of typing that added no words, or cut more than they
 * added, are grey; days without writing are empty.
 */

import { addDays, weekday } from "../fountain/writingStats";
import { type WritingDay, dayLabel, daySummary } from "../fountain/writingLog";
import { MONTHS } from "../fountain/titlePage";
import { type Chart, ChartBuilder, type ChartType, type Ink, legend } from "./chart";
import { shareBins } from "./relationshipChart";

const DAY_LABELS: [number, string][] = [
  [0, "Mon"],
  [2, "Wed"],
  [4, "Fri"],
];

export function calendarChart(days: WritingDay[], today: string, width: number, type: ChartType): Chart {
  const b = new ChartBuilder(width);
  const { size, smallSize } = type;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const most = Math.max(1, ...days.map((d) => d.words));
  // Shades only once a day has added words, so an empty log's legend reads None.
  const bins = days.some((d) => d.words > 0) ? shareBins(most) : [];
  const inkOf = (day: WritingDay | undefined): Ink => {
    if (!day || (day.words === 0 && day.minutes <= 0)) return "empty";
    if (day.words <= 0) return "neutral";
    return (bins.find((bin) => day.words <= bin.to) ?? bins[bins.length - 1]).ink;
  };
  const count = (n: number) => n.toLocaleString("en-US");

  let y = legend(b, type, 0, 0, [
    { ink: "empty", label: "None" },
    ...(days.some((d) => d.words <= 0 && d.minutes > 0) ? [{ ink: "neutral" as const, label: "No words added" }] : []),
    ...bins.map((bin) => ({ ink: bin.ink, label: bin.from === bin.to ? count(bin.from) : `${count(bin.from)}–${count(bin.to)}` })),
  ], "Words a day");
  y += size * 0.6;

  const labelWidth = Math.max(...DAY_LABELS.map(([, l]) => type.measure(l, true))) + size * 0.5;
  const gap = Math.max(1, Math.round(size / 6));
  const cell = Math.round(size * 1.1);
  const pitch = cell + gap;
  const weeks = Math.max(1, Math.min(53, Math.floor((width - labelWidth + gap) / pitch)));
  const lastMonday = addDays(today, -weekday(today));
  const firstMonday = addDays(lastMonday, -7 * (weeks - 1));

  // Month names above the first week and the week each month starts in, where there's room.
  const monthsY = y + smallSize;
  let roomFrom = 0;
  for (let w = 0; w < weeks; w++) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(firstMonday, 7 * w + i));
    const named = week.find((date) => date.endsWith("-01")) ?? (w === 0 ? week[0] : undefined);
    if (!named) continue;
    const x = labelWidth + w * pitch;
    const name = MONTHS[Number(named.slice(5, 7)) - 1].slice(0, 3);
    if (x < roomFrom) continue;
    b.text(x, monthsY, name, "muted", "start", true);
    roomFrom = x + type.measure(name, true) + size * 0.5;
  }
  const top = monthsY + smallSize * 0.6;

  for (const [row, label] of DAY_LABELS) b.text(0, top + row * pitch + cell / 2 + smallSize * 0.35, label, "muted", "start", true);
  for (let w = 0; w < weeks; w++) {
    for (let row = 0; row < 7; row++) {
      const date = addDays(firstMonday, 7 * w + row);
      if (date > today) break;
      const day = byDate.get(date);
      const x = labelWidth + w * pitch;
      const yy = top + row * pitch;
      const mark = b.rect(x, yy, cell, cell, inkOf(day));
      const written = day && (day.words !== 0 || day.minutes > 0);
      b.tip(x - gap / 2, yy - gap / 2, pitch, pitch, `${dayLabel(date)}: ${written ? daySummary(day) : "no writing"}`, [mark]);
    }
  }
  return b.done(top + 7 * pitch - gap);
}
