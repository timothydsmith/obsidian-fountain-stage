/**
 * The Script notes tab: every note in the script, by scene, ticked off as
 * resolved, and filtered by prefix (`[[TODO: …]]`, `[[Q: …]]`). Ticking a
 * note rewrites its prefix in the script (see ./fountain/scriptNotes).
 */

import { DropdownComponent, ToggleComponent, type WorkspaceLeaf } from "obsidian";
import type { FountainView } from "./editor/FountainView";
import { buildOutline } from "./fountain/outline";
import { findNotes, notePrefixes, notesByScene, prefixOf, type ScriptNote, toggleNoteEdit } from "./fountain/scriptNotes";
import { ScriptTabView } from "./scriptTabView";

export const VIEW_TYPE_SCRIPT_NOTES = "fountain-stage-script-notes";

/** The filter for notes without a prefix, and for every note. */
const NO_PREFIX = "\0none";
const ALL = "\0all";

export class ScriptNotesView extends ScriptTabView {
  private prefix = ALL;
  private showDone = false;
  /** Notes ticked off here, by line and text, kept in the list until the filter or the script changes, so it doesn't jump under the pointer. */
  private ticked = new Set<string>();

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_SCRIPT_NOTES;
  }

  getDisplayText(): string {
    return "Script notes";
  }

  getIcon(): string {
    return "sticky-note";
  }

  async onOpen(): Promise<void> {
    this.contentEl.addClass("fountain-stage-report", "fountain-stage-script-notes");
    await super.onOpen();
  }

  protected scriptChanged(): void {
    this.ticked.clear();
  }

  protected refresh(): void {
    const { contentEl } = this;
    const script = this.script;
    const scrollTop = contentEl.scrollTop;
    contentEl.empty();
    if (!script?.file) {
      contentEl.createDiv({ cls: "pane-empty", text: "Open a Fountain script to see its notes." });
      return;
    }
    contentEl.createDiv({ cls: "fountain-stage-report-title", text: `Notes in ${script.file.basename}` });
    const source = script.getViewData();
    const notes = findNotes(source, script.script());
    if (notes.length === 0) {
      contentEl.createEl("p", {
        cls: "fountain-stage-report-note",
        text: "No notes yet. Write one in double brackets anywhere in the script, such as [[TODO: tighten this]] or [[Q: who's at the door?]]. Notes never print.",
      });
      return;
    }
    const prefixes = notePrefixes(notes);
    if (this.prefix !== ALL && this.prefix !== NO_PREFIX && !prefixes.some((p) => p.prefix === this.prefix)) this.prefix = ALL;
    this.renderControls(contentEl, notes, prefixes);
    const shown = notes.filter((n) => (this.showDone || !n.done || this.ticked.has(keyOf(n))) && this.matches(n));
    const done = notes.filter((n) => n.done).length;
    contentEl.createEl("p", {
      cls: "fountain-stage-report-note",
      text: `${count(notes.length, "note")}, ${done} done. Click a note to go to it; tick it off when it's resolved, which writes DONE before its prefix in the script.`,
    });
    if (shown.length === 0) {
      contentEl.createDiv({ cls: "pane-empty", text: done > 0 && !this.showDone ? "Every note here is done." : "No notes match." });
    }
    for (const group of notesByScene(shown, buildOutline(source, script.isAct()))) {
      const heading = contentEl.createEl("h4", { cls: "fountain-stage-notes-scene" });
      if (group.scene === undefined) heading.setText("Before the first scene");
      else this.link(heading, group.scene, group.line);
      const list = contentEl.createEl("ul", { cls: "fountain-stage-notes-list" });
      for (const note of group.notes) this.renderNote(list, script, note);
    }
    contentEl.scrollTop = scrollTop;
  }

  private matches(note: ScriptNote): boolean {
    if (this.prefix === ALL) return true;
    return (prefixOf(note) ?? NO_PREFIX) === this.prefix;
  }

  private renderControls(el: HTMLElement, notes: ScriptNote[], prefixes: { prefix: string; count: number }[]): void {
    const row = el.createDiv({ cls: "fountain-stage-checks-controls" });
    const filter = row.createEl("label", { cls: "fountain-stage-checks-toggle" });
    filter.createSpan({ text: "Show" });
    const dropdown = new DropdownComponent(filter).addOption(ALL, `All notes (${notes.length})`);
    for (const { prefix, count: n } of prefixes) dropdown.addOption(prefix, `${prefix} (${n})`);
    const bare = notes.filter((n) => prefixOf(n) === undefined).length;
    if (bare > 0) dropdown.addOption(NO_PREFIX, `No prefix (${bare})`);
    dropdown.setValue(this.prefix).onChange((value) => {
      this.prefix = value;
      this.ticked.clear();
      this.refreshSoon(0);
    });
    const done = row.createEl("label", { cls: "fountain-stage-checks-toggle" });
    new ToggleComponent(done).setValue(this.showDone).onChange((on) => {
      this.showDone = on;
      this.ticked.clear();
      this.refreshSoon(0);
    });
    done.createSpan({ text: "Show done" });
  }

  private renderNote(list: HTMLElement, script: FountainView, note: ScriptNote): void {
    const item = list.createEl("li", { cls: ["fountain-stage-notes-item", note.done ? "is-done" : ""].filter(Boolean) });
    const box = item.createEl("input", { type: "checkbox", cls: "task-list-item-checkbox" });
    box.checked = note.done;
    box.setAttribute("aria-label", note.done ? "Mark as not done" : "Mark as done");
    box.addEventListener("change", () => {
      if (!note.done) this.ticked.add(keyOf(note));
      if (!script.editNotes([toggleNoteEdit(note)])) box.checked = note.done;
    });
    const prefix = prefixOf(note);
    if (prefix) item.createSpan({ cls: "fountain-stage-notes-prefix", text: prefix });
    this.link(item, note.text || "(empty)", note.line);
  }

  /** A link that goes to a line of the script, counting from 0. */
  private link(parent: HTMLElement, text: string, line: number): void {
    const a = parent.createEl("a", { text, cls: "fountain-stage-report-link", href: "#" });
    a.addEventListener("click", (evt) => {
      evt.preventDefault();
      const script = this.script;
      if (!script) return;
      this.app.workspace.setActiveLeaf(script.leaf, { focus: true });
      script.goToLine(line);
    });
  }
}

const keyOf = (note: ScriptNote) => `${note.line}\n${note.text}`;
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
