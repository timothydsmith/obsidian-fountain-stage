/**
 * A chart as plain data: rectangles, lines and text placed on a canvas of a
 * given width, measured from the top left, with areas that say something
 * when hovered. A chart is built once and drawn two ways: as SVG in a tab
 * (./svg) and as shapes on a PDF page (../pdf/chartBlock). Marks name the
 * job their colour does, not the colour, so each draws them in its own:
 * the theme's on screen, print colours in the PDF.
 */

/** What a mark is drawn in. `series1` and `series2` are the first two categorical colours. */
export type Ink = "series1" | "series2" | "neutral" | "grid" | "axis";
export type TextInk = "text" | "muted";

export interface ChartRect {
  x: number;
  y: number;
  width: number;
  height: number;
  ink: Ink;
}

export interface ChartLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  ink: Ink;
  dashed?: boolean;
}

export interface ChartText {
  /** Where the baseline starts, ends or is centred, by `anchor`. */
  x: number;
  y: number;
  text: string;
  ink: TextInk;
  anchor: "start" | "middle" | "end";
  /** At the small size, for axis labels. */
  small?: boolean;
}

/** An area that, hovered, says something, and clicked goes to a line of the script. */
export interface ChartTip {
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  line?: number;
  /** The rectangles it's about, picked out while it's hovered, as indexes into the chart's rects. */
  marks: number[];
}

export interface Chart {
  width: number;
  height: number;
  rects: ChartRect[];
  lines: ChartLine[];
  texts: ChartText[];
  tips: ChartTip[];
}

/** Type as the place drawing the chart sets it, in its own units (pixels or points). */
export interface ChartType {
  size: number;
  smallSize: number;
  /** How wide a piece of text is set. */
  measure(text: string, small?: boolean): number;
}

/** Builds a chart to fill a width, with text set as given. */
export type ChartMaker = (width: number, type: ChartType) => Chart;

/** A chart under construction. */
export class ChartBuilder {
  readonly chart: Chart;

  constructor(width: number) {
    this.chart = { width, height: 0, rects: [], lines: [], texts: [], tips: [] };
  }

  /** Adds a rectangle, if it has any size, and returns its index, or -1. */
  rect(x: number, y: number, width: number, height: number, ink: Ink): number {
    if (width <= 0 || height <= 0) return -1;
    return this.chart.rects.push({ x, y, width, height, ink }) - 1;
  }

  line(x1: number, y1: number, x2: number, y2: number, ink: Ink, dashed = false): void {
    this.chart.lines.push(dashed ? { x1, y1, x2, y2, ink, dashed } : { x1, y1, x2, y2, ink });
  }

  text(x: number, y: number, text: string, ink: TextInk, anchor: ChartText["anchor"] = "start", small = false): void {
    this.chart.texts.push(small ? { x, y, text, ink, anchor, small } : { x, y, text, ink, anchor });
  }

  tip(x: number, y: number, width: number, height: number, text: string, marks: number[], line?: number): void {
    const tip: ChartTip = { x, y, width, height, text, marks: marks.filter((m) => m >= 0) };
    if (line !== undefined) tip.line = line;
    this.chart.tips.push(tip);
  }

  done(height: number): Chart {
    this.chart.height = height;
    return this.chart;
  }
}

/** A legend: a swatch and label for each series, in a row, starting at (x, y) as the top. Returns its height. */
export function legend(b: ChartBuilder, type: ChartType, x: number, y: number, items: { ink: Ink; label: string }[]): number {
  const swatch = type.size * 0.75;
  const height = type.size * 1.4;
  let at = x;
  for (const item of items) {
    b.rect(at, y + (height - swatch) / 2, swatch, swatch, item.ink);
    at += swatch + type.size * 0.4;
    b.text(at, y + height / 2 + type.size * 0.35, item.label, "text");
    at += type.measure(item.label) + type.size * 1.2;
  }
  return height;
}

/** Ticks for a time axis of `total` seconds across `width`, every so many minutes, no closer than `minGap`. */
export function timeTicks(total: number, width: number, minGap: number): number[] {
  const minutes = [1, 2, 5, 10, 15, 20, 30, 60, 120];
  const step = (minutes.find((m) => (m * 60 * width) / total >= minGap) ?? 240) * 60;
  const ticks: number[] = [];
  for (let t = 0; t <= total + 1e-6; t += step) ticks.push(t);
  return ticks;
}

/** "0", "15 min", "1 h", "1 h 30 min", for an axis. */
export function tickLabel(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes === 0) return "0";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
