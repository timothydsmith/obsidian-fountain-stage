/**
 * The relationship map, as a matrix: half of a character-by-character grid,
 * each cell shaded by the scenes the two share, empty where they never meet.
 * Each name sits at the end of its row and the top of its column, so the
 * grid steps down from the first character to the last. Characters come in
 * the report's order, those with the most lines first, as many as fit.
 */

import type { SceneReport } from "../fountain/report";
import { pairing, pairingText, type Relationships } from "../fountain/relationships";
import { type Chart, ChartBuilder, type ChartType, fit, legend, SHADES } from "./chart";

/** Groups of scenes-shared counts, up to five, each with its shade. */
export function shareBins(most: number): { from: number; to: number; ink: (typeof SHADES)[number] }[] {
  const k = Math.min(SHADES.length, Math.max(most, 1));
  const bins = [];
  for (let b = 0; b < k; b++) {
    bins.push({
      from: Math.floor((b * most) / k) + 1,
      to: Math.floor(((b + 1) * most) / k),
      ink: SHADES[k === 1 ? 2 : Math.round((b * (SHADES.length - 1)) / (k - 1))],
    });
  }
  return bins;
}

export function relationshipChart(relationships: Relationships, scenes: SceneReport[], width: number, type: ChartType): Chart {
  const b = new ChartBuilder(width);
  const { size, smallSize } = type;
  const gap = Math.max(1, Math.round(size / 6));
  const most = Math.max(1, ...relationships.pairs.map((p) => p.scenes.length));
  const bins = shareBins(most);
  const binOf = (shared: number) => bins.find((bin) => shared <= bin.to) ?? bins[bins.length - 1];

  let y = legend(
    b,
    type,
    0,
    0,
    [{ ink: "empty", label: "None" }, ...bins.map((bin) => ({ ink: bin.ink, label: bin.from === bin.to ? String(bin.from) : `${bin.from}–${bin.to}` }))],
    "Scenes together:",
  );
  y += size * 0.8;

  // As many characters as fit, at a cell size between these.
  const all = relationships.names;
  const room = width / 3;
  const nameWidth = Math.min(Math.max(...all.map((n) => type.measure(n))), room);
  const pad = size * 0.5;
  const span = Math.max(width - nameWidth - pad, size);
  const largest = size * 2.2;
  const smallest = size * 1.3;
  const count = Math.max(2, Math.min(all.length, Math.floor(span / smallest) + 1));
  const names = all.slice(0, count);
  const cell = Math.min(largest, span / (names.length - 1));

  const top = y;
  names.forEach((name, row) => {
    const rowTop = top + row * cell;
    for (let col = 0; col < row; col++) {
      const other = names[col];
      const p = pairing(relationships, other, name);
      const ink = p ? binOf(p.scenes.length).ink : "empty";
      const mark = b.rect(col * cell, rowTop, cell - gap, cell - gap, ink);
      const text = p ? pairingText(p) : `${other} and ${name} never share a scene.`;
      b.tip(col * cell, rowTop, cell, cell, text, [mark], p ? scenes[p.scenes[0]]?.line : undefined);
    }
    b.text(row * cell + pad * 0.4, rowTop + (cell - gap) / 2 + size * 0.35, fit(name, room, type), "text");
  });
  y = top + names.length * cell;

  if (names.length < all.length) {
    y += smallSize * 1.4;
    b.text(0, y, `The ${names.length} characters with the most lines. The table has every pair.`, "muted", "start", true);
    y += smallSize * 0.4;
  }
  return b.done(y);
}
