/**
 * A chart as plain data: rectangles, lines and text placed on a canvas of a
 * given width, measured from the top left, with areas that say something
 * when hovered. A chart is built once and drawn two ways: as SVG in a tab
 * (./svg) and as shapes on a PDF page (../pdf/chartBlock). Marks name the
 * job their colour does, not the colour, so each draws them in its own:
 * the theme's on screen, print colours in the PDF.
 */

/**
 * What a mark is drawn in. `series1` and `series2` are the first two
 * categorical colours; `shade1` to `shade5` a sequential ramp, from least to
 * most; `empty` a cell with nothing in it.
 */
export type Ink = "series1" | "series2" | "shade1" | "shade2" | "shade3" | "shade4" | "shade5" | "empty" | "neutral" | "grid" | "axis";

/** The ramp's inks, least to most. */
export const SHADES: readonly Ink[] = ["shade1", "shade2", "shade3", "shade4", "shade5"];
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

/** Whether a line goes under the rectangles: grid lines, and a series' line, so its markers sit on it. Axis lines go over. */
export const linesUnder = (l: ChartLine) => l.ink === "grid" || l.ink === "series1" || l.ink === "series2";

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

/**
 * A legend: a swatch and label for each item, in a row starting at (x, y) as
 * the top, after a title if there is one, going onto another row where the
 * chart is too narrow. Returns its height.
 */
export function legend(b: ChartBuilder, type: ChartType, x: number, y: number, items: { ink: Ink; label: string }[], title?: string): number {
  const swatch = type.size * 0.75;
  const height = type.size * 1.4;
  const width = b.chart.width;
  let row = y;
  let at = x;
  if (title) {
    b.text(at, row + height / 2 + type.size * 0.35, title, "text");
    at += type.measure(title) + type.size * 0.8;
  }
  for (const item of items) {
    const room = swatch + type.size * 0.4 + type.measure(item.label);
    if (at > x && at + room > width) {
      row += height;
      at = x;
    }
    b.rect(at, row + (height - swatch) / 2, swatch, swatch, item.ink);
    b.text(at + swatch + type.size * 0.4, row + height / 2 + type.size * 0.35, item.label, "text");
    at += room + type.size * 1.2;
  }
  return row - y + height;
}

/** Text cut to fit `room`, with an ellipsis. */
export function fit(text: string, room: number, type: ChartType): string {
  if (type.measure(text) <= room) return text;
  let cut = text;
  while (cut.length > 1 && type.measure(`${cut}…`) > room) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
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
