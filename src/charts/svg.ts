/**
 * Draws a chart (./chart) as SVG in a tab, in the theme's colours (see
 * styles.css), with a readout for what's under the pointer and a click that
 * goes to its line of the script. The chart is built at the width it's shown
 * at, so its text is the size it was measured at.
 */

import { type Chart, type ChartType, linesUnder } from "./chart";

/** Sizes for charts on screen, in pixels. */
const SIZE = 12;
const SMALL_SIZE = 11;

/** A holder for a chart, in the font charts are drawn in, to measure text and the width in. */
export function chartHolder(parent: HTMLElement): HTMLElement {
  return parent.createDiv({ cls: "fountain-stage-chart" });
}

/** How text is set in charts on screen, measured in the holder's font. */
export function screenType(holder: HTMLElement): ChartType {
  const family = getComputedStyle(holder).fontFamily || "sans-serif";
  const context = createEl("canvas").getContext("2d");
  return {
    size: SIZE,
    smallSize: SMALL_SIZE,
    measure: (text, small) => {
      const size = small ? SMALL_SIZE : SIZE;
      if (!context) return text.length * size * 0.55;
      context.font = `${size}px ${family}`;
      return context.measureText(text).width;
    },
  };
}

/** The width a chart in the holder has to fill. */
export function holderWidth(holder: HTMLElement): number {
  return Math.max(holder.clientWidth, 240);
}

/** Draws the chart into the holder, replacing what was there. */
export function drawChart(holder: HTMLElement, chart: Chart, go?: (line: number) => void): void {
  holder.empty();
  const svg = holder.createSvg("svg", {
    attr: {
      width: chart.width,
      height: chart.height,
      viewBox: `0 0 ${chart.width} ${chart.height}`,
      // A table beside the chart gives the same figures for screen readers.
      "aria-hidden": "true",
    },
  });
  const lines = (under: boolean) => {
    for (const l of chart.lines) {
      if (linesUnder(l) !== under) continue;
      svg.createSvg("line", { attr: { x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2 }, cls: ["fountain-stage-chart-line", `is-${l.ink}`, l.dashed ? "is-dashed" : ""].filter(Boolean) });
    }
  };
  lines(true);
  const rects = chart.rects.map((r) => svg.createSvg("rect", { attr: { x: r.x, y: r.y, width: r.width, height: r.height }, cls: ["fountain-stage-chart-mark", `is-${r.ink}`] }));
  lines(false);
  for (const t of chart.texts) {
    const text = svg.createSvg("text", {
      attr: { x: t.x, y: t.y, "text-anchor": t.anchor, "font-size": t.small ? SMALL_SIZE : SIZE },
      cls: ["fountain-stage-chart-text", `is-${t.ink}`],
    });
    text.textContent = t.text;
  }

  const tip = holder.createDiv({ cls: "fountain-stage-chart-tip" });
  tip.hide();
  let lit: number[] = [];
  const at = (evt: MouseEvent): number => {
    const box = svg.getBoundingClientRect();
    if (box.width === 0) return -1;
    const px = ((evt.clientX - box.left) * chart.width) / box.width;
    const py = ((evt.clientY - box.top) * chart.height) / box.height;
    for (let i = chart.tips.length - 1; i >= 0; i--) {
      const t = chart.tips[i];
      if (px >= t.x && px <= t.x + t.width && py >= t.y && py <= t.y + t.height) return i;
    }
    return -1;
  };
  const show = (i: number, evt: MouseEvent) => {
    for (const m of lit) rects[m]?.classList.remove("is-hovered");
    lit = [];
    const t = chart.tips[i];
    svg.classList.toggle("is-pointing", t?.line !== undefined && go !== undefined);
    if (!t) {
      tip.hide();
      return;
    }
    lit = t.marks;
    for (const m of lit) rects[m]?.classList.add("is-hovered");
    tip.setText(t.text);
    tip.show();
    // Beside the pointer, but inside the chart, so a narrow tab doesn't cut it off.
    const box = holder.getBoundingClientRect();
    const pointer = evt.clientX - box.left;
    // Measured at the left, where it has the chart's whole width to fill.
    tip.setCssProps({ "--tip-left": "0px" });
    const width = tip.offsetWidth;
    const left = pointer > box.width / 2 ? pointer - width : pointer;
    tip.setCssProps({ "--tip-left": `${Math.max(0, Math.min(left, box.width - width))}px`, "--tip-top": `${evt.clientY - box.top}px` });
  };
  svg.addEventListener("mousemove", (evt) => show(at(evt), evt));
  svg.addEventListener("mouseleave", (evt) => show(-1, evt));
  svg.addEventListener("click", (evt) => {
    const line = chart.tips[at(evt)]?.line;
    if (line !== undefined) go?.(line);
  });
}
