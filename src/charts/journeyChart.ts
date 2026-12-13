/**
 * A character's share of the dialogue through the play: a column for each
 * act (or scene), as tall as their share of the words spoken in it, and a
 * mark under each one they're in, so a scene they're in but silent shows.
 */

import type { Journey } from "../fountain/journey";
import { formatCount } from "../fountain/reportMarkdown";
import { type Chart, ChartBuilder, type ChartType, legend } from "./chart";

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** What hovering a column says. */
export function partText(part: Journey["parts"][number]): string {
  if (!part.present) return `${part.title}: not in it`;
  if (part.theirs === 0) return `${part.title}: in it, but silent`;
  return `${part.title}: ${percent(part.theirs / part.words)} of the words spoken (${formatCount(part.theirs)} of ${formatCount(part.words)})`;
}

export function journeyChart(journey: Journey, width: number, type: ChartType): Chart {
  const b = new ChartBuilder(width);
  const { size, smallSize } = type;
  const { parts } = journey;
  const gap = Math.max(1, Math.round(size / 6));

  let y = legend(b, type, 0, 0, [
    { ink: "series1", label: "Share of the words spoken" },
    { ink: "neutral", label: journey.by === "act" ? "In the act" : "In the scene" },
  ]);
  y += size * 0.8;

  // A scale in quarters, up to the largest share.
  const shares = parts.map((p) => (p.words > 0 ? p.theirs / p.words : 0));
  const top = Math.max(0.25, Math.ceil(Math.max(...shares, 0) * 4) / 4);
  const left = type.measure("100%", true) + size * 0.6;
  const plotWidth = Math.max(width - left, 1);
  const band = size * 7;
  const plotTop = y + smallSize * 0.4;
  const bottom = plotTop + band;
  for (let q = 0.25; q <= top + 1e-9; q += 0.25) {
    const at = bottom - (q / top) * band;
    b.line(left, at, width, at, "grid");
    b.text(left - size * 0.4, at + smallSize * 0.35, percent(q), "muted", "end", true);
  }
  b.text(left - size * 0.4, bottom + smallSize * 0.35, "0", "muted", "end", true);

  const slot = plotWidth / Math.max(parts.length, 1);
  const barWidth = slot > gap * 3 ? slot - gap : slot;
  const strip = size * 0.5;
  const stripTop = bottom + size * 0.4;
  parts.forEach((part, i) => {
    const x = left + i * slot;
    const marks: number[] = [];
    const height = (shares[i] / top) * band;
    if (height > 0) marks.push(b.rect(x, bottom - height, barWidth, height, "series1"));
    if (part.present) marks.push(b.rect(x, stripTop, barWidth, strip, "neutral"));
    b.tip(x, plotTop, slot, stripTop + strip - plotTop, partText(part), marks, part.line);
  });
  b.line(left, bottom, width, bottom, "axis");

  // Labels under the columns, where there's room.
  y = stripTop + strip + smallSize * 1.3;
  let free = left;
  parts.forEach((part, i) => {
    const middle = left + i * slot + barWidth / 2;
    const half = type.measure(part.label, true) / 2;
    if (middle - half < free || middle + half > width) return;
    b.text(middle, y, part.label, "muted", "middle", true);
    free = middle + half + smallSize * 0.5;
  });
  return b.done(y + smallSize * 0.4);
}
