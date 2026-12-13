/**
 * Draft history as small multiples: a line chart for each measure (runtime,
 * pages, cast, words), one above the other, with the drafts in order along
 * a shared axis. Each has its own scale, at least a fifth of its largest
 * value from top to bottom, so a small change reads as small. The latest
 * value is written beside each.
 */

import { type DraftHistory, draftName, MEASURES } from "../fountain/draftHistory";
import { formatMeasure } from "../fountain/reportMarkdown";
import { type Chart, ChartBuilder, type ChartType, fit } from "./chart";

export function historyChart(history: DraftHistory, width: number, type: ChartType): Chart {
  const b = new ChartBuilder(width);
  const { size, smallSize } = type;
  const { drafts } = history;
  const last = drafts[drafts.length - 1];

  // The measures' names and latest values in a column at the left.
  const room = width / 3;
  const widest = Math.max(...MEASURES.flatMap(({ key, title }) => [type.measure(title), type.measure(formatMeasure(key, last[key]))]));
  const left = Math.min(widest, room) + size;
  // Room either side for the drafts' labels, centred on their points.
  const edge = Math.max(...drafts.map((d) => type.measure(d.label, true))) / 2 + 2;
  const x0 = left + edge;
  const x1 = Math.max(width - edge, x0 + 1);
  const x = (i: number) => (drafts.length === 1 ? (x0 + x1) / 2 : x0 + (i * (x1 - x0)) / (drafts.length - 1));

  const rowHeight = size * 3.4;
  const rowGap = size * 0.9;
  const marker = Math.max(4, size * 0.6);
  const top = size * 0.4;
  const bottom = top + MEASURES.length * rowHeight + (MEASURES.length - 1) * rowGap;

  for (let i = 0; i < drafts.length; i++) b.line(x(i), top, x(i), bottom, "grid");

  MEASURES.forEach(({ key, title }, row) => {
    const rowTop = top + row * (rowHeight + rowGap);
    b.text(0, rowTop + size, fit(title, room, type), "text");
    b.text(0, rowTop + size * 2.3, formatMeasure(key, last[key]), "muted", "start", true);

    const values = drafts.map((d) => d[key]);
    const known = values.filter((v): v is number => v !== undefined);
    if (known.length === 0) return;
    const lo = Math.min(...known);
    const hi = Math.max(...known);
    const span = Math.max(hi - lo, 0.2 * Math.max(Math.abs(hi), 1));
    const middle = (hi + lo) / 2;
    const plotTop = rowTop + marker / 2;
    const plotHeight = rowHeight - marker;
    const y = (v: number) => plotTop + plotHeight * (0.5 - (v - middle) / span);

    // The line, broken where a draft has no value.
    for (let i = 1; i < values.length; i++) {
      const a = values[i - 1];
      const c = values[i];
      if (a !== undefined && c !== undefined) b.line(x(i - 1), y(a), x(i), y(c), "series1");
    }
    values.forEach((v, i) => {
      if (v === undefined) return;
      const mark = b.rect(x(i) - marker / 2, y(v) - marker / 2, marker, marker, "series1");
      // Each point's hover reaches halfway to its neighbours.
      const from = i === 0 ? left : (x(i - 1) + x(i)) / 2;
      const to = i === drafts.length - 1 ? width : (x(i) + x(i + 1)) / 2;
      b.tip(from, rowTop, to - from, rowHeight, `${draftName(drafts[i])}: ${title.toLowerCase()} ${formatMeasure(key, v)}`, [mark]);
    });
  });
  b.line(left, bottom, width, bottom, "axis");

  // The drafts' labels, where there's room.
  const labelY = bottom + smallSize * 1.4;
  let free = 0;
  drafts.forEach((d, i) => {
    const half = type.measure(d.label, true) / 2;
    if (x(i) - half < free) return;
    b.text(x(i), labelY, d.label, "muted", "middle", true);
    free = x(i) + half + smallSize * 0.6;
  });
  return b.done(labelY + smallSize * 0.4);
}
