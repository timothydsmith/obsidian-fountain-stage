/**
 * The Writing progress tab: today's words against the daily goal, the
 * runtime target and the pace to its date, a calendar of writing days, and
 * the writing that went into each draft, all from the writing log.
 */

import { ButtonComponent, type WorkspaceLeaf } from "obsidian";
import type { FountainView } from "./editor/FountainView";
import { calendarChart } from "./charts/calendarChart";
import { TabCharts } from "./charts/tabCharts";
import { type Pace, daysText, paceText, playTargetDate } from "./fountain/goals";
import { formatDuration } from "./fountain/runtime";
import { playTarget, targetDelta } from "./fountain/targets";
import { isoDate } from "./fountain/titlePage";
import { type WritingDay, dayLabel } from "./fountain/writingLog";
import { type DraftPeriod, draftRows, monthRows, writingTotals } from "./fountain/writingStats";
import { ScriptTabView } from "./scriptTabView";

export const VIEW_TYPE_WRITING = "fountain-stage-writing";

export interface WritingHost {
  /** Every day in the script's log, or undefined for a script that isn't written in, such as a frozen draft. */
  days(script: FountainView): Promise<WritingDay[] | undefined>;
  /** Words a day to aim for, or 0. */
  goal(): number;
  /** The script's runtime, once it's worked out. */
  runtime(script: FountainView): number | undefined;
  pace(script: FountainView): Pace | undefined;
  /** The play's drafts in order, the working draft last. */
  drafts(script: FountainView): DraftPeriod[];
  /** Asks for the play's runtime target and its date. */
  setTarget(script: FountainView): void;
  /** Calls `listener` when the log may have changed. Returns a function that stops it. */
  onLogChange(listener: () => void): () => void;
}

const count = (n: number) => n.toLocaleString("en-US").replace(/^-/, "−");
const time = (minutes: number) => (minutes > 0 ? formatDuration(minutes * 60) : "–");

export class WritingView extends ScriptTabView {
  private readonly charts = new TabCharts(() => undefined);
  /** Counts draws, so a slow read of the log doesn't draw over a later one. */
  private drawing = 0;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly host: WritingHost,
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_WRITING;
  }

  getDisplayText(): string {
    return "Writing progress";
  }

  getIcon(): string {
    return "pencil-line";
  }

  async onOpen(): Promise<void> {
    this.contentEl.addClass("fountain-stage-report", "fountain-stage-writing");
    this.register(this.host.onLogChange(() => this.refreshSoon()));
    await super.onOpen();
  }

  async onClose(): Promise<void> {
    this.charts.close();
    await super.onClose();
  }

  onResize(): void {
    this.charts.resized();
  }

  protected async refresh(): Promise<void> {
    const drawing = ++this.drawing;
    const script = this.script;
    const days = script?.file ? await this.host.days(script) : undefined;
    if (drawing !== this.drawing) return;
    const { contentEl } = this;
    const scrollTop = contentEl.scrollTop;
    contentEl.empty();
    this.charts.clear();
    if (!script?.file) {
      contentEl.createDiv({ cls: "pane-empty", text: "Open a Fountain script to see your writing progress." });
      return;
    }
    contentEl.createDiv({ cls: "fountain-stage-report-title", text: script.file.basename });
    if (!days) {
      contentEl.createDiv({ cls: "pane-empty", text: "A frozen draft isn't written in, so it has no writing log. Open the working script." });
      return;
    }
    const today = isoDate(new Date());
    this.renderTotals(contentEl, days, today);
    this.renderTarget(contentEl, script);
    this.renderCalendar(contentEl, days, today);
    this.renderDrafts(contentEl, days, script);
    contentEl.scrollTop = scrollTop;
  }

  /** Today, this week and everything logged, as tiles. */
  private renderTotals(el: HTMLElement, days: WritingDay[], today: string): void {
    const goal = this.host.goal();
    const todays = days.find((d) => d.date === today) ?? { date: today, words: 0, minutes: 0 };
    const { all, week } = writingTotals(days, today);
    const tiles = el.createDiv({ cls: "fountain-stage-report-totals" });
    const tile = (value: string, label: string) => {
      const t = tiles.createDiv({ cls: "fountain-stage-report-total" });
      t.createDiv({ cls: "fountain-stage-report-total-value", text: value });
      t.createDiv({ cls: "fountain-stage-report-total-label", text: label });
    };
    tile(count(todays.words), goal > 0 ? `Words today, of ${count(goal)}` : "Words today");
    tile(time(todays.minutes), "Typing today");
    tile(count(week.words), "Words in the last 7 days");
    tile(String(all.days), all.days === 1 ? "Day written" : "Days written");
    tile(count(all.words), "Words logged");
    tile(time(all.minutes), "Typing logged");
    if (all.days === 0) {
      el.createEl("p", {
        cls: "fountain-stage-report-note",
        text: "Nothing logged yet. The words you add and the time you spend typing are logged as you write, in a note beside the script.",
      });
    }
  }

  /** The runtime target, its date and the pace, with a button to set them. */
  private renderTarget(el: HTMLElement, script: FountainView): void {
    el.createEl("h4", { text: "Runtime target" });
    const parsed = script.script();
    const target = playTarget(parsed);
    const runtime = this.host.runtime(script);
    const p = this.host.pace(script);
    let text: string;
    if (target === undefined) text = "No runtime target. Set one, with a date to reach it by, to see the pace you need.";
    else {
      const delta = runtime === undefined ? undefined : targetDelta(runtime, target);
      const against =
        runtime === undefined || delta === undefined
          ? `The target is ${formatDuration(target)}.`
          : `The runtime is ${formatDuration(runtime)}, against a target of ${formatDuration(target)}: ${delta.on ? "on target" : `${formatDuration(delta.seconds)} ${delta.over ? "over" : "under"}`}.`;
      const date = playTargetDate(parsed);
      const by = p ? ` ${capital(daysText(p))}: ${paceText(p)}.` : date ? ` The date to reach it by is ${dayLabel(date)}.` : " Give it a date to reach it by to see the pace you need.";
      text = against + by;
    }
    const row = el.createDiv({ cls: "fountain-stage-writing-target" });
    row.createEl("p", { text });
    new ButtonComponent(row).setButtonText(target === undefined ? "Set target" : "Change target").onClick(() => this.host.setTarget(script));
  }

  /** The calendar of writing days, and a table of each month. */
  private renderCalendar(el: HTMLElement, days: WritingDay[], today: string): void {
    el.createEl("h4", { text: "Writing days" });
    el.createEl("p", {
      cls: "fountain-stage-report-note",
      text: "Each square is a day, a column a week, shaded by the words added to the script. Hover for the words and the time spent typing.",
    });
    this.charts.add(el, (width, type) => calendarChart(days, today, width, type));
    const months = monthRows(days);
    if (months.length === 0) return;
    this.table(
      el,
      ["Month", "Days", "Words", "Typing"],
      months.map((m) => [m.month, String(m.days), count(m.words), time(m.minutes)]),
    );
  }

  /** The writing that went into each draft, once there's a frozen one. */
  private renderDrafts(el: HTMLElement, days: WritingDay[], script: FountainView): void {
    const drafts = this.host.drafts(script);
    if (!drafts.some((d) => d.frozen !== undefined)) return;
    el.createEl("h4", { text: "Drafts" });
    el.createEl("p", {
      cls: "fountain-stage-report-note",
      text: "The writing in each draft: the days after the draft before it was frozen, up to its own freeze. The log only has days since it began, so early drafts may show none.",
    });
    this.table(
      el,
      ["Draft", "Frozen", "Days", "Words", "Typing"],
      draftRows(days, drafts).map((d) => [d.title, d.frozen ? dayLabel(d.frozen) : "–", String(d.days), count(d.words), time(d.minutes)]),
    );
  }

  /** A table: the first column names the row, and the rest are figures, apart from a date. */
  private table(el: HTMLElement, headings: string[], rows: string[][]): void {
    const numeric = (i: number) => i > 0 && headings[i] !== "Frozen";
    const wrap = el.createDiv({ cls: "fountain-stage-report-table-wrap" });
    const table = wrap.createEl("table", { cls: "fountain-stage-report-table" });
    const head = table.createEl("thead").createEl("tr");
    headings.forEach((h, i) => head.createEl("th", { text: h, cls: numeric(i) ? "is-number" : undefined }));
    const body = table.createEl("tbody");
    for (const cells of rows) {
      const tr = body.createEl("tr");
      cells.forEach((c, i) => tr.createEl("td", { text: c, cls: numeric(i) ? "is-number" : undefined }));
    }
  }
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
