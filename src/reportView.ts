/** The script report tab: totals, characters, scenes, the interval, settings, pacing, who's in each scene, relationships, doubling, the smallest cast and the draft history, for the script you're in. */

import type { WorkspaceLeaf } from "obsidian";
import { FountainView, type ScriptChange } from "./editor/FountainView";
import type { ScriptReport } from "./fountain/report";
import {
  castSummary,
  firstAndLast,
  fitSummary,
  formatCount,
  formatPages,
  formatRuntime,
  formatShare,
  formatSilence,
  halvesRows,
  HISTORY_HEADER,
  historyRows,
  historySummary,
  intervalSummary,
  oneHalfOnly,
  pacingRows,
  pacingSummary,
  presenceRows,
  REPLIES_NOTE,
  relationshipRows,
  relationshipsSummary,
  sceneLabel,
  settingsRows,
  setsSummary,
  showStretches,
  stretchRows,
  totalsRows,
} from "./fountain/reportMarkdown";
import { formatDuration } from "./fountain/runtime";
import { ScriptTabView } from "./scriptTabView";
import type { Chart, ChartType } from "./charts/chart";
import { historyChart } from "./charts/historyChart";
import { pacingChart } from "./charts/pacingChart";
import type { DraftHistory } from "./fountain/draftHistory";
import { relationshipChart } from "./charts/relationshipChart";
import { chartHolder, drawChart, holderWidth, screenType } from "./charts/svg";

export const VIEW_TYPE_REPORT = "fountain-stage-report";

export interface ReportHost {
  reportOf(script: FountainView): ScriptReport;
  /** The script at each frozen draft before it and now, once they're read and measured; undefined without an earlier frozen draft. */
  historyOf(script: FountainView, report: ScriptReport): Promise<DraftHistory | undefined>;
  saveReport(script: FountainView): void;
  exportReportCsv(script: FountainView): void;
  exportReportPdf(script: FountainView): void;
  /** The cast size to check the play against, or 0 for none. */
  castSize(): number;
  setCastSize(actors: number): void;
}

export class ReportView extends ScriptTabView {
  /** Draws each chart in the tab again, at the tab's width. */
  private charts: (() => void)[] = [];
  private resizeFrame: number | null = null;
  /** Counts the report's drawings, so a draft history read for an earlier one isn't added to a later. */
  private drawing = 0;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly host: ReportHost,
  ) {
    super(leaf);
    // Actions are shown right to left, so this reads note, CSV, PDF.
    this.addAction("file-down", "Export to PDF", () => {
      if (this.script) this.host.exportReportPdf(this.script);
    });
    this.addAction("file-spreadsheet", "Export to CSV", () => {
      if (this.script) this.host.exportReportCsv(this.script);
    });
    this.addAction("file-text", "Save as a note", () => {
      if (this.script) this.host.saveReport(this.script);
    });
  }

  getViewType(): string {
    return VIEW_TYPE_REPORT;
  }

  getDisplayText(): string {
    return "Script report";
  }

  getIcon(): string {
    return "table";
  }

  async onOpen(): Promise<void> {
    this.contentEl.addClass("fountain-stage-report");
    await super.onOpen();
  }

  /** The text, and the pages once they're laid out, for a runtime by pages. */
  protected refreshesOn(change: ScriptChange): boolean {
    return change === "text" || change === "pages";
  }

  protected refresh(): void {
    const { contentEl } = this;
    const scrollTop = contentEl.scrollTop;
    contentEl.empty();
    const script = this.script;
    if (!script?.file) {
      contentEl.createDiv({ cls: "pane-empty", text: "Open a Fountain script to see its report." });
      return;
    }
    this.charts = [];
    const report = this.host.reportOf(script);
    contentEl.createDiv({ cls: "fountain-stage-report-title", text: script.file.basename });
    if (report.scenes.length === 0 && report.totals.speeches === 0) {
      contentEl.createDiv({ cls: "pane-empty", text: "Nothing to report yet. The report counts speeches, scenes and characters once the script has some." });
      return;
    }
    this.renderTotals(contentEl, report);
    this.renderCharacters(contentEl, report);
    this.renderScenes(contentEl, report);
    this.renderInterval(contentEl, report);
    this.renderSets(contentEl, report);
    this.renderPacing(contentEl, report);
    this.renderChart(contentEl, report);
    this.renderRelationships(contentEl, report);
    this.renderDoubling(contentEl, report);
    this.renderCast(contentEl, report);
    this.renderHistory(contentEl.createDiv(), script, report);
    contentEl.scrollTop = scrollTop;
  }

  /** The draft history, last, once the frozen drafts are measured, unless the report's been drawn again since. */
  private renderHistory(el: HTMLElement, script: FountainView, report: ScriptReport): void {
    const drawing = ++this.drawing;
    this.host
      .historyOf(script, report)
      .then((history) => {
        if (!history || drawing !== this.drawing) return;
        const scrollTop = this.contentEl.scrollTop;
        el.createEl("h4", { text: "Draft history" });
        el.createEl("p", { cls: "fountain-stage-report-note", text: `${historySummary(history)} Each chart follows one measure through the drafts, on a scale of its own; hover for each draft's figure.` });
        this.chart(el, (width, type) => historyChart(history, width, type));
        this.textTable(el, HISTORY_HEADER, historyRows(history), [false, false, true, true, true, true]);
        this.contentEl.scrollTop = scrollTop;
      })
      .catch((error) => console.error("[fountain-stage] couldn't read the drafts for the draft history", error));
  }

  /** Goes to a line of the script. */
  private goTo(line: number): void {
    const script = this.script;
    if (!script) return;
    this.app.workspace.setActiveLeaf(script.leaf, { focus: true });
    script.revealLine(line);
  }

  /** A link that goes to a line of the script. */
  private link(parent: HTMLElement, text: string, line: number | undefined): void {
    if (line === undefined) {
      parent.setText(text);
      return;
    }
    const a = parent.createEl("a", { text, cls: "fountain-stage-report-link", href: "#" });
    a.addEventListener("click", (evt) => {
      evt.preventDefault();
      this.goTo(line);
    });
  }

  /** A chart, drawn at the tab's width and again whenever that changes. */
  private chart(parent: HTMLElement, build: (width: number, type: ChartType) => Chart): void {
    const holder = chartHolder(parent);
    let drawnAt = 0;
    // Obsidian calls onResize often, not only when the width changes; redrawing then would drop the hover.
    const draw = () => {
      const width = holderWidth(holder);
      if (width === drawnAt) return;
      drawnAt = width;
      drawChart(holder, build(width, screenType(holder)), (line) => this.goTo(line));
    };
    this.charts.push(draw);
    draw();
  }

  async onClose(): Promise<void> {
    if (this.resizeFrame !== null) window.cancelAnimationFrame(this.resizeFrame);
    this.resizeFrame = null;
    await super.onClose();
  }

  onResize(): void {
    if (this.resizeFrame !== null) return;
    this.resizeFrame = window.requestAnimationFrame(() => {
      this.resizeFrame = null;
      for (const draw of this.charts) draw();
    });
  }

  /** How the time is spent, scene by scene, and who's on stage when. */
  private renderPacing(el: HTMLElement, { pacing, scenes }: ScriptReport): void {
    if (!pacing) return;
    el.createEl("h4", { text: "Pacing" });
    el.createEl("p", {
      cls: "fountain-stage-report-note",
      text: `${pacingSummary(pacing)} Each column is a scene, as wide as it runs. Below, each character's row is marked where they're on stage, from the entrances and exits.`,
    });
    this.chart(el, (width, type) => pacingChart(pacing, scenes, width, type));
    this.textTable(el, ["#", "Scene", "Runtime", "Dialogue", "Stage directions"], pacingRows(pacing, scenes), [true, false, true, true, true]);
    if (pacing.presence.length > 0) this.textTable(el, ["Character", "On stage", "Of the runtime"], presenceRows(pacing), [false, true, true]);
  }

  /** Who shares scenes with whom, as a matrix and a table of the pairs. */
  private renderRelationships(el: HTMLElement, { relationships, scenes }: ScriptReport): void {
    if (!relationships) return;
    el.createEl("h4", { text: "Relationships" });
    el.createEl("p", {
      cls: "fountain-stage-report-note",
      text: `${relationshipsSummary(relationships)} Each cell is a pair, darker the more scenes they share; hover for who speaks straight after whom.`,
    });
    this.chart(el, (width, type) => relationshipChart(relationships, scenes, width, type));
    if (relationships.pairs.length === 0) return;
    this.textTable(el, ["Characters", "Scenes together", "Replies"], relationshipRows(relationships), [false, true, true]);
    el.createEl("p", { cls: "fountain-stage-report-note", text: REPLIES_NOTE });
  }

  private table(parent: HTMLElement, header: string[], numeric: boolean[]): HTMLTableSectionElement {
    const wrap = parent.createDiv({ cls: "fountain-stage-report-table-wrap" });
    const table = wrap.createEl("table", { cls: "fountain-stage-report-table" });
    const row = table.createEl("thead").createEl("tr");
    header.forEach((h, i) => row.createEl("th", { text: h, cls: numeric[i] ? "is-number" : undefined }));
    return table.createEl("tbody");
  }

  private renderTotals(el: HTMLElement, report: ScriptReport): void {
    el.createEl("h4", { text: "Totals" });
    const list = el.createDiv({ cls: "fountain-stage-report-totals" });
    for (const [label, value] of totalsRows(report)) {
      const item = list.createDiv({ cls: "fountain-stage-report-total" });
      item.createDiv({ cls: "fountain-stage-report-total-value", text: value });
      item.createDiv({ cls: "fountain-stage-report-total-label", text: label });
    }
  }

  private renderCharacters(el: HTMLElement, { characters, scenes }: ScriptReport): void {
    el.createEl("h4", { text: "Characters" });
    const numeric = [false, true, true, true, true, true, false, false];
    const body = this.table(el, ["Character", "Speeches", "Words", "Share", "Speaking", "Scenes", "First scene", "Last scene"], numeric);
    for (const c of characters) {
      const row = body.createEl("tr");
      this.link(row.createEl("td"), c.name, c.firstLine);
      const [first, last] = firstAndLast(c, scenes);
      const cells = [
        formatCount(c.speeches),
        formatCount(c.words),
        formatShare(c.share),
        c.words > 0 ? formatDuration(c.seconds) : "–",
        formatCount(c.scenes.length),
      ];
      for (const text of cells) row.createEl("td", { text, cls: "is-number" });
      this.link(row.createEl("td"), sceneLabel(first), first?.line);
      this.link(row.createEl("td"), sceneLabel(last), last?.line);
    }
  }

  private renderScenes(el: HTMLElement, { scenes }: ScriptReport): void {
    el.createEl("h4", { text: "Scenes" });
    const numeric = [true, false, false, true, true, true, true, true, false];
    const body = this.table(el, ["#", "Scene", "Act", "Pages", "Runtime", "Silence", "Speeches", "Words", "Characters"], numeric);
    for (const s of scenes) {
      const row = body.createEl("tr");
      row.createEl("td", { text: String(s.number), cls: "is-number" });
      this.link(row.createEl("td"), s.title, s.line);
      row.createEl("td", { text: s.act ?? "" });
      for (const text of [formatPages(s.pages), formatRuntime(s.seconds), formatSilence(s.silence), formatCount(s.speeches), formatCount(s.words)]) {
        row.createEl("td", { text, cls: "is-number" });
      }
      row.createEl("td", { text: s.characters.join(", "), cls: "fountain-stage-report-cast" });
    }
  }

  /** A plain table of text, the first column a label unless `numeric` says otherwise. */
  private textTable(el: HTMLElement, header: string[], rows: string[][], numeric: boolean[]): void {
    const body = this.table(el, header, numeric);
    for (const cells of rows) {
      const row = body.createEl("tr");
      cells.forEach((text, i) => row.createEl("td", { text, cls: numeric[i] ? "is-number" : undefined }));
    }
  }

  /** Where an interval would split the play evenly, and the halves it makes. */
  private renderInterval(el: HTMLElement, report: ScriptReport): void {
    const { interval } = report;
    if (!interval) return;
    el.createEl("h4", { text: "Interval" });
    const sentences = intervalSummary(report);
    [interval.nearest, interval.act].forEach((b, i) => {
      if (!b) return;
      el.createEl("p", { cls: "fountain-stage-report-note", text: sentences[i] });
      this.textTable(el, ["", "First half", "Second half"], halvesRows(b), [false, true, true]);
      el.createEl("p", { cls: "fountain-stage-report-note", text: oneHalfOnly(b) });
    });
  }

  /** Settings from the scene headings, and each stretch before a set change. */
  private renderSets(el: HTMLElement, { sets, scenes }: ScriptReport): void {
    if (scenes.length === 0) return;
    el.createEl("h4", { text: "Settings" });
    el.createEl("p", { cls: "fountain-stage-report-note", text: setsSummary(sets, scenes) });
    if (sets.settings.length > 0) this.textTable(el, ["Setting", "Scenes", "Runtime"], settingsRows(sets, scenes), [false, false, true]);
    if (!showStretches(sets)) return;
    el.createEl("p", { cls: "fountain-stage-report-note", text: "Each stretch in one setting, up to a set change:" });
    this.textTable(el, ["#", "Setting", "Scenes", "Runtime"], stretchRows(sets, scenes), [true, false, false, true]);
  }

  private renderChart(el: HTMLElement, { characters, scenes }: ScriptReport): void {
    const cast = characters.filter((c) => c.scenes.length > 0);
    if (cast.length === 0 || scenes.length === 0) return;
    el.createEl("h4", { text: "Who's in each scene" });
    el.createEl("p", { cls: "fountain-stage-report-note", text: "Scenes are numbered as in the table above. A character is in a scene if they speak or are named in a stage direction there." });
    const wrap = el.createDiv({ cls: "fountain-stage-report-table-wrap" });
    const table = wrap.createEl("table", { cls: "fountain-stage-report-table fountain-stage-report-chart" });
    const head = table.createEl("thead").createEl("tr");
    head.createEl("th", { text: "Character" });
    for (const s of scenes) {
      const th = head.createEl("th", { cls: "is-scene" });
      this.link(th, String(s.number), s.line);
      th.setAttribute("aria-label", s.act ? `${s.title} (${s.act})` : s.title);
    }
    const body = table.createEl("tbody");
    for (const c of cast) {
      const row = body.createEl("tr");
      this.link(row.createEl("th"), c.name, c.firstLine);
      scenes.forEach((s, i) => {
        const td = row.createEl("td", { cls: "is-scene" });
        if (c.scenes.includes(i)) {
          td.addClass("is-in");
          td.setText("●");
          td.setAttribute("aria-label", `${c.name} in ${s.number}. ${s.title}`);
        }
      });
    }
  }

  private renderDoubling(el: HTMLElement, { characters }: ScriptReport): void {
    const doubles = characters.filter((c) => c.scenes.length > 0 && c.couldDouble.length > 0);
    el.createEl("h4", { text: "Doubling" });
    if (doubles.length === 0) {
      el.createEl("p", { cls: "fountain-stage-report-note", text: "Every character shares a scene with every other, so no one actor can play two of them." });
      return;
    }
    el.createEl("p", { cls: "fountain-stage-report-note", text: "Characters who never share a scene, so one actor could play both:" });
    const list = el.createEl("ul", { cls: "fountain-stage-report-doubling" });
    for (const c of doubles) {
      const item = list.createEl("li");
      item.createEl("strong", { text: c.name });
      item.appendText(` with ${c.couldDouble.join(", ")}`);
    }
  }

  /** The smallest cast, one way to share out the parts, and whether a cast of the size you give can play it. */
  private renderCast(el: HTMLElement, { cast, scenes }: ScriptReport): void {
    if (cast.size === 0) return;
    el.createEl("h4", { text: "Smallest cast" });
    el.createEl("p", { cls: "fountain-stage-report-note", text: castSummary(cast) });

    const row = el.createDiv({ cls: "fountain-stage-report-cast-size" });
    const label = row.createEl("label", { text: "Check a cast of " });
    const input = label.createEl("input", { type: "number", cls: "fountain-stage-report-cast-input" });
    input.min = "1";
    input.step = "1";
    input.placeholder = String(cast.size);
    const size = this.host.castSize();
    if (size > 0) input.value = String(size);
    label.appendText(" actors");
    const fit = el.createEl("p", { cls: "fountain-stage-report-note" });
    const showFit = (actors: number) => {
      fit.setText(actors > 0 ? fitSummary(cast, scenes, actors) : "");
      fit.toggleClass("is-warning", actors > 0 && actors < cast.size);
    };
    showFit(size);
    input.addEventListener("change", () => {
      const actors = Math.max(0, Math.floor(Number(input.value) || 0));
      this.host.setCastSize(actors);
      showFit(actors);
    });

    if (!cast.actors.some((parts) => parts.length > 1)) return;
    el.createEl("p", { cls: "fountain-stage-report-note", text: "One way to share out the parts, an actor to a line:" });
    const list = el.createEl("ol", { cls: "fountain-stage-report-doubling" });
    for (const parts of cast.actors) {
      const item = list.createEl("li");
      item.createEl("strong", { text: parts[0] });
      if (parts.length > 1) item.appendText(`, ${parts.slice(1).join(", ")}`);
    }
  }
}
