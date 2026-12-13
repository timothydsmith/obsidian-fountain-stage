/** The charts in a tab: each drawn at the tab's width, and again whenever that changes. */

import type { Chart, ChartType } from "./chart";
import { chartHolder, drawChart, holderWidth, screenType } from "./svg";

export class TabCharts {
  private draws: (() => void)[] = [];
  private frame: number | null = null;

  /** `go` goes to a line of the script, when a chart is clicked. */
  constructor(private readonly go: (line: number) => void) {}

  /** Forgets the charts, before the tab is drawn again. */
  clear(): void {
    this.draws = [];
  }

  /** Adds a chart to `parent`, built to fill its width. */
  add(parent: HTMLElement, build: (width: number, type: ChartType) => Chart): void {
    const holder = chartHolder(parent);
    let drawnAt = 0;
    // Obsidian calls onResize often, not only when the width changes; redrawing then would drop the hover.
    const draw = () => {
      const width = holderWidth(holder);
      if (width === drawnAt) return;
      drawnAt = width;
      drawChart(holder, build(width, screenType(holder)), this.go);
    };
    this.draws.push(draw);
    draw();
  }

  /** Draws the charts again at the next frame, from the tab's onResize. */
  resized(): void {
    if (this.frame !== null) return;
    this.frame = window.requestAnimationFrame(() => {
      this.frame = null;
      for (const draw of this.draws) draw();
    });
  }

  /** Stops a redraw that's waiting, from the tab's onClose. */
  close(): void {
    if (this.frame !== null) window.cancelAnimationFrame(this.frame);
    this.frame = null;
  }
}
