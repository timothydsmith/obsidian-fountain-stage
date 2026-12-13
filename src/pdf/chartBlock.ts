/**
 * A chart (../charts/chart) on a PDF page, built at the width of the text,
 * in the body font a little smaller than the text, and in print colours.
 * It never splits: a chart that doesn't fit goes to the next page.
 */

import { type Chart, type ChartMaker, type ChartType, type Ink, linesUnder, type TextInk } from "../charts/chart";
import type { Block } from "./blocks";
import type { FontSet } from "./fonts";
import type { LayoutPage } from "./model";
import type { Rgb } from "./style";

export type { ChartMaker };

const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;

/** The light theme's colours, which the palette was checked against on white. */
const INKS: Record<Ink, Rgb> = {
  series1: hex("#257de0"),
  series2: hex("#f47230"),
  shade1: hex("#84b9f3"),
  shade2: hex("#519ced"),
  shade3: hex("#257de0"),
  shade4: hex("#1b64be"),
  shade5: hex("#0f4a96"),
  empty: hex("#ececec"),
  neutral: hex("#6b6b6b"),
  grid: hex("#dddddd"),
  axis: hex("#9a9a9a"),
};
const TEXT_INKS: Record<TextInk, Rgb> = { text: [0, 0, 0], muted: [0.35, 0.35, 0.35] };

export class ChartBlock implements Block {
  spaceBefore = 6;
  spaceAfter = 10;
  private chart: Chart | undefined;
  private readonly type: ChartType;

  constructor(
    private readonly make: ChartMaker,
    private readonly fonts: FontSet,
    bodySize: number,
    private readonly indent = 0,
  ) {
    const size = Math.max(7, bodySize - 2);
    const smallSize = Math.max(6.5, size - 1);
    this.type = { size, smallSize, measure: (text, small) => fonts.width(text, "regular", small ? smallSize : size) };
  }

  wrap(availWidth: number): number {
    this.chart = this.make(Math.max(availWidth - this.indent, 1), this.type);
    return this.chart.height;
  }

  split(): Block[] {
    return [];
  }

  draw(page: LayoutPage, x: number, y: number): void {
    const chart = this.chart;
    if (!chart) return;
    const left = x + this.indent;
    const top = y + chart.height;
    const shapes = (page.shapes ??= []);
    const line = (under: boolean) => {
      for (const l of chart.lines) {
        if (linesUnder(l) !== under) continue;
        // A series' line is the data, so heavier than the grid and axes.
        const width = l.ink === "series1" || l.ink === "series2" ? 1.5 : 0.5;
        shapes.push({ kind: "line", x1: left + l.x1, y1: top - l.y1, x2: left + l.x2, y2: top - l.y2, width, color: INKS[l.ink], dashed: l.dashed });
      }
    };
    line(true);
    for (const r of chart.rects) shapes.push({ kind: "rect", x: left + r.x, y: top - r.y - r.height, width: r.width, height: r.height, color: INKS[r.ink] });
    line(false);
    for (const t of chart.texts) {
      const size = t.small ? this.type.smallSize : this.type.size;
      const width = this.fonts.width(t.text, "regular", size);
      const tx = t.anchor === "start" ? t.x : t.anchor === "end" ? t.x - width : t.x - width / 2;
      page.texts.push({ x: left + tx, y: top - t.y, text: t.text, face: "regular", size, color: TEXT_INKS[t.ink] });
    }
  }
}
