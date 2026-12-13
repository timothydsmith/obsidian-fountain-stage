/**
 * The character journey tab: for the character picked, their share of the
 * dialogue act by act (or scene by scene), the scenes they're in, and every
 * line they speak, each going to its place in the script.
 */

import { DropdownComponent, type WorkspaceLeaf } from "obsidian";
import { journeyChart } from "./charts/journeyChart";
import { TabCharts } from "./charts/tabCharts";
import { type Journey, buildJourney, journeySummary } from "./fountain/journey";
import type { ScriptReport } from "./fountain/report";
import { formatCount } from "./fountain/reportMarkdown";
import { ScriptTabView } from "./scriptTabView";
import type { FountainView } from "./editor/FountainView";

export const VIEW_TYPE_JOURNEY = "fountain-stage-journey";

export interface JourneyHost {
  reportOf(script: FountainView): ScriptReport;
}

/** Emphasis marks taken out, for reading. */
const plain = (text: string) => text.replace(/[*_]/g, "");

export class JourneyView extends ScriptTabView {
  /** The character picked in each script, by its path. */
  private readonly picked = new Map<string, string>();
  private readonly charts = new TabCharts((line) => this.goTo(line));

  constructor(
    leaf: WorkspaceLeaf,
    private readonly host: JourneyHost,
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_JOURNEY;
  }

  getDisplayText(): string {
    return "Character journey";
  }

  getIcon(): string {
    return "footprints";
  }

  async onOpen(): Promise<void> {
    this.contentEl.addClass("fountain-stage-report", "fountain-stage-journey");
    await super.onOpen();
  }

  async onClose(): Promise<void> {
    this.charts.close();
    await super.onClose();
  }

  onResize(): void {
    this.charts.resized();
  }

  /** Follows `name` through `script`. */
  choose(script: FountainView, name: string): void {
    if (script.file) this.picked.set(script.file.path, name);
    if (script === this.script) void this.refresh();
    else this.setScript(script);
  }

  /** Goes to a line of the script. */
  private goTo(line: number): void {
    const script = this.script;
    if (!script) return;
    this.app.workspace.setActiveLeaf(script.leaf, { focus: true });
    script.revealLine(line);
  }

  /** A link that goes to a line of the script. */
  private link(parent: HTMLElement, text: string, line: number): HTMLElement {
    const a = parent.createEl("a", { text, cls: "fountain-stage-report-link", href: "#" });
    a.addEventListener("click", (evt) => {
      evt.preventDefault();
      this.goTo(line);
    });
    return a;
  }

  protected refresh(): void {
    const { contentEl } = this;
    const scrollTop = contentEl.scrollTop;
    contentEl.empty();
    this.charts.clear();
    const script = this.script;
    if (!script?.file) {
      contentEl.createDiv({ cls: "pane-empty", text: "Open a Fountain script to follow a character through it." });
      return;
    }
    const report = this.host.reportOf(script);
    const cast = report.characters.filter((c) => c.speeches > 0 || c.scenes.length > 0);
    contentEl.createDiv({ cls: "fountain-stage-report-title", text: script.file.basename });
    if (cast.length === 0) {
      contentEl.createDiv({ cls: "pane-empty", text: "No characters yet. A character's journey shows once the script has speeches." });
      return;
    }
    const path = script.file.path;
    const wanted = this.picked.get(path);
    const name = cast.some((c) => c.name === wanted) ? (wanted as string) : cast[0].name;

    const picker = contentEl.createDiv({ cls: "fountain-stage-journey-picker" });
    picker.createSpan({ text: "Character" });
    const dropdown = new DropdownComponent(picker);
    for (const c of cast) dropdown.addOption(c.name, c.name);
    dropdown.setValue(name).onChange((value) => {
      this.picked.set(path, value);
      void this.refresh();
    });

    const journey = buildJourney(script.script(), report, name);
    contentEl.createEl("p", { cls: "fountain-stage-report-note", text: journeySummary(journey, report) });
    this.renderShare(contentEl, journey);
    this.renderScenes(contentEl, journey, report);
    this.renderLines(contentEl, journey, report);
    contentEl.scrollTop = scrollTop;
  }

  /** Their share of the dialogue, act by act or scene by scene. */
  private renderShare(el: HTMLElement, journey: Journey): void {
    if (journey.parts.length === 0) return;
    const byAct = journey.by === "act";
    el.createEl("h4", { text: byAct ? "Act by act" : "Scene by scene" });
    el.createEl("p", {
      cls: "fountain-stage-report-note",
      text: `Each column is ${byAct ? "an act" : "a scene"}, as tall as ${journey.name}'s share of the words spoken in it, with a mark under each ${byAct ? "act" : "scene"} they're in. Hover for the figures, and click to go there.`,
    });
    this.charts.add(el, (width, type) => journeyChart(journey, width, type));
  }

  /** The scenes they're in, with their speeches and words in each. */
  private renderScenes(el: HTMLElement, journey: Journey, report: ScriptReport): void {
    if (journey.scenes.length === 0) return;
    el.createEl("h4", { text: "Scenes" });
    const wrap = el.createDiv({ cls: "fountain-stage-report-table-wrap" });
    const table = wrap.createEl("table", { cls: "fountain-stage-report-table" });
    const head = table.createEl("thead").createEl("tr");
    const numeric = [true, false, true, true];
    ["#", "Scene", "Speeches", "Words"].forEach((h, i) => head.createEl("th", { text: h, cls: numeric[i] ? "is-number" : undefined }));
    const body = table.createEl("tbody");
    for (const i of journey.scenes) {
      const scene = report.scenes[i];
      const theirs = journey.speeches.filter((s) => s.scene === i);
      const row = body.createEl("tr");
      row.createEl("td", { text: String(scene.number), cls: "is-number" });
      this.link(row.createEl("td"), scene.title, scene.line);
      row.createEl("td", { text: theirs.length > 0 ? String(theirs.length) : "–", cls: "is-number" });
      const words = theirs.reduce((n, s) => n + s.words, 0);
      row.createEl("td", { text: words > 0 ? formatCount(words) : "–", cls: "is-number" });
    }
  }

  /** Every speech, in order, under the scene it's in. */
  private renderLines(el: HTMLElement, journey: Journey, report: ScriptReport): void {
    if (journey.speeches.length === 0) return;
    el.createEl("h4", { text: "Lines" });
    let scene = -1;
    for (const speech of journey.speeches) {
      if (speech.scene !== scene) {
        scene = speech.scene;
        const s = report.scenes[scene];
        if (s) this.link(el.createDiv({ cls: "fountain-stage-journey-scene" }), `${s.number}. ${s.title}`, s.line);
      }
      const item = el.createDiv({ cls: "fountain-stage-journey-speech", attr: { tabindex: "0", role: "link" } });
      for (const part of speech.parts) {
        item.createSpan({ text: plain(part.text), cls: part.parenthetical ? "fountain-stage-journey-parenthetical" : undefined });
        item.appendText(" ");
      }
      item.addEventListener("click", () => this.goTo(speech.line));
      item.addEventListener("keydown", (evt) => {
        if (evt.key === "Enter") this.goTo(speech.line);
      });
    }
  }
}
