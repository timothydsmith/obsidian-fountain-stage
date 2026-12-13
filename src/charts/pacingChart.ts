/**
 * The pacing chart. Along the top, a column for each scene, as wide as it
 * runs and split from the bottom into the share of it that's dialogue and
 * the share that's stage directions. Below, a row for each character,
 * marked where they're on stage. Both run left to right through the play on
 * one time axis.
 */

import type { Pacing } from "../fountain/pacing";
import type { SceneReport } from "../fountain/report";
import { formatDuration } from "../fountain/runtime";
import { type Chart, ChartBuilder, type ChartType, legend, tickLabel, timeTicks } from "./chart";

/** Text cut to fit `room`, with an ellipsis. */
function fit(text: string, room: number, type: ChartType): string {
  if (type.measure(text) <= room) return text;
  let cut = text;
  while (cut.length > 1 && type.measure(`${cut}…`) > room) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

export function pacingChart(pacing: Pacing, scenes: SceneReport[], width: number, type: ChartType): Chart {
  const b = new ChartBuilder(width);
  const { size, smallSize } = type;
  /** The space between fills, so neighbours read as separate. */
  const gap = Math.max(1, Math.round(size / 6));
  const total = pacing.total;

  let y = legend(b, type, 0, 0, [
    { ink: "series1", label: "Dialogue" },
    { ink: "series2", label: "Stage directions" },
  ]);
  y += size * 0.6;

  // Names go in a column at the left, no wider than a third of the chart.
  const presence = pacing.presence;
  const room = width / 3;
  const labelWidth = presence.length > 0 ? Math.min(Math.max(...presence.map((p) => type.measure(p.name))), room) + size * 0.8 : 0;
  const left = labelWidth;
  const plotWidth = Math.max(width - left, 1);
  const x = (seconds: number) => left + (seconds / total) * plotWidth;

  // The scenes.
  const band = size * 5;
  const top = y;
  const bottom = top + band;
  pacing.scenes.forEach((pace, i) => {
    const scene = scenes[i];
    const x1 = x(pace.start);
    const full = x(pace.start + pace.seconds) - x1;
    const w = full > gap * 2 ? full - gap : full;
    if (w <= 0) return;
    const marks: number[] = [];
    if (pace.dialogue !== undefined) {
      const said = band * pace.dialogue;
      const done = band - said;
      const split = said > gap && done > gap;
      marks.push(b.rect(x1, bottom - said, w, said, "series1"));
      marks.push(b.rect(x1, top, w, split ? done - gap : done, "series2"));
    }
    const title = scene ? `${scene.number}. ${scene.title}` : `Scene ${i + 1}`;
    const detail = pace.dialogue === undefined ? "" : `, ${percent(pace.dialogue)} dialogue`;
    b.tip(x1, top, Math.max(full, 1), band, `${title}: ${formatDuration(pace.seconds)}${detail}`, marks, scene?.line);
  });
  b.line(left, bottom, width, bottom, "axis");

  // Scene numbers under their columns, where there's room.
  y = bottom + smallSize * 1.3;
  let free = left;
  pacing.scenes.forEach((pace, i) => {
    const label = String(scenes[i]?.number ?? i + 1);
    const middle = x(pace.start + pace.seconds / 2);
    const half = type.measure(label, true) / 2;
    if (middle - half < free || middle + half > width || x(pace.start + pace.seconds) - x(pace.start) < half * 2) return;
    b.text(middle, y, label, "muted", "middle", true);
    free = middle + half + smallSize * 0.5;
  });
  y += smallSize * 0.6;

  // Who's on stage.
  if (presence.length > 0) {
    y += size * 0.8;
    const rowHeight = size * 1.6;
    const bar = size * 0.7;
    const rowsTop = y;
    const rowsBottom = rowsTop + rowHeight * presence.length;
    for (const pace of pacing.scenes.slice(1)) b.line(x(pace.start), rowsTop, x(pace.start), rowsBottom, "grid");
    presence.forEach((p, row) => {
      const middle = rowsTop + rowHeight * row + rowHeight / 2;
      b.text(left - size * 0.6, middle + size * 0.35, fit(p.name, room, type), "text", "end");
      for (const span of p.spans) {
        const x1 = x(span.start);
        const full = x(span.end) - x1;
        const w = full > gap * 2 ? full - gap : full;
        const mark = b.rect(x1, middle - bar / 2, Math.max(w, 0.5), bar, "neutral");
        const scene = scenes[span.scene];
        const where = scene ? ` in ${scene.number}. ${scene.title}` : "";
        b.tip(x1, middle - rowHeight / 2, Math.max(full, 1), rowHeight, `${p.name}, on stage ${formatDuration(span.end - span.start)}${where}`, [mark], scene?.line);
      }
    });
    y = rowsBottom;
    b.line(left, y, width, y, "axis");
  }

  // The time axis.
  const widest = type.measure("1 h 30 min", true);
  const ticks = timeTicks(total, plotWidth, widest + size);
  const tickTop = y;
  y += smallSize * 1.5;
  for (const t of ticks) {
    const at = x(t);
    b.line(at, tickTop, at, tickTop + smallSize * 0.4, "axis");
    const label = tickLabel(t);
    const half = type.measure(label, true) / 2;
    const anchor = at - half < 0 ? "start" : at + half > width ? "end" : "middle";
    b.text(anchor === "start" ? Math.max(at, 0) : anchor === "end" ? width : at, y, label, "muted", anchor, true);
  }
  return b.done(y + smallSize * 0.4);
}
