/** Setting runtime targets for the play and its headings, from the outline or the command palette. */

import { type App, Modal, Notice, Setting } from "obsidian";
import type { FountainView } from "./editor/FountainView";
import { itemAt, buildOutline, type OutlineItem } from "./fountain/outline";
import { formatTarget, headingTarget, headingTargetEdits, parseDuration, playTarget, playTargetEdits } from "./fountain/targets";
import { parseTargetDate, playTargetDate } from "./fountain/goals";
import { plainTitle } from "./fountain/titlePage";
import { dayLabel } from "./fountain/writingLog";

const KIND_NAMES: Record<OutlineItem["kind"], string> = { act: "act", scene: "scene", section: "beat", action: "action beat" };

/**
 * Asks for a target, starting from the current one. Blank takes it off.
 * The play's target also asks for a date to reach it by (`date` is the
 * current one, or null for none), blank for none.
 */
class TargetModal extends Modal {
  private value: string;
  private dateValue: string;

  constructor(
    app: App,
    private readonly title: string,
    private readonly about: string,
    current: number | undefined,
    private readonly onSet: (seconds: number | null, date: string | null) => void,
    private readonly date?: string | null,
  ) {
    super(app);
    this.value = current === undefined ? "" : formatTarget(current);
    this.dateValue = date ? dayLabel(date) : "";
  }

  onOpen(): void {
    this.setTitle(this.title);
    this.contentEl.createEl("p", { text: this.about });
    new Setting(this.contentEl)
      .setName("Target")
      .setDesc("Such as 10 min, 1 h 30 min or 12:30. Leave it blank for none.")
      .addText((text) => {
        text
          .setPlaceholder("10 min")
          .setValue(this.value)
          .onChange((value) => (this.value = value));
        text.inputEl.addEventListener("keydown", (evt) => {
          if (evt.key === "Enter" && !evt.isComposing) {
            evt.preventDefault();
            this.set();
          }
        });
        window.setTimeout(() => {
          text.inputEl.focus();
          text.inputEl.select();
        }, 0);
      });
    if (this.date !== undefined) {
      new Setting(this.contentEl)
        .setName("By")
        .setDesc("The date to reach it by, such as 1 March 2027. The status bar then gives the pace: how much to write, or cut, each day. Leave it blank for none.")
        .addText((text) => {
          text
            .setPlaceholder("1 March 2027")
            .setValue(this.dateValue)
            .onChange((value) => (this.dateValue = value));
          text.inputEl.addEventListener("keydown", (evt) => {
            if (evt.key === "Enter" && !evt.isComposing) {
              evt.preventDefault();
              this.set();
            }
          });
        });
    }
    new Setting(this.contentEl)
      .addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((button) => button.setButtonText("Set").setCta().onClick(() => this.set()));
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private set(): void {
    // A date needs a target; taking the target off takes the date with it.
    if (!this.value.trim()) {
      this.onSet(null, null);
      this.close();
      return;
    }
    let date: string | null = null;
    if (this.date !== undefined && this.dateValue.trim()) {
      const parsed = parseTargetDate(this.dateValue);
      if (parsed === undefined) {
        new Notice(`Couldn't read "${this.dateValue.trim()}" as a date. Try 1 March 2027.`);
        return;
      }
      date = parsed;
    }
    const seconds = parseDuration(this.value);
    if (seconds === undefined || seconds <= 0) {
      new Notice(`Couldn't read "${this.value.trim()}" as a length of time. Try 10 min, 1 h 30 min or 12:30.`);
      return;
    }
    this.onSet(seconds, date);
    this.close();
  }
}

/** Asks for the target of an act, scene or section, and writes it under its heading. */
export function setHeadingTarget(app: App, view: FountainView, item: OutlineItem): void {
  if (view.refuseIfFrozen()) return;
  const source = view.getViewData();
  const current = headingTarget(source.split("\n"), view.script(), item.line)?.seconds;
  new TargetModal(app, `Runtime target for this ${KIND_NAMES[item.kind]}`, item.text, current, (seconds) => {
    // The text as it is now, in case it changed while the dialog was open.
    view.applyChanges(headingTargetEdits(view.getViewData(), view.script(), item.line, seconds));
  }).open();
}

/** Asks for the play's target and the date to reach it by, and writes them on the title page. */
export function setPlayTarget(app: App, view: FountainView): void {
  if (view.refuseIfFrozen()) return;
  const script = view.script();
  new TargetModal(
    app,
    "Runtime target for the play",
    "How long the whole play should run, and by when.",
    playTarget(script),
    (seconds, date) => {
      const now = view.script();
      view.applyChanges(playTargetEdits(view.getViewData(), now, seconds, plainTitle(now) || view.file?.basename || "Untitled", date));
    },
    playTargetDate(script) ?? null,
  ).open();
}

/** Asks for the target of the act, scene or section the cursor is in. */
export function setTargetHere(app: App, view: FountainView): void {
  const item = itemAt(buildOutline(view.getViewData(), view.isAct()), view.cursorLine().line);
  if (!item) {
    new Notice("The cursor isn't in an act, scene or section. Put it under a heading, or set the play's target.");
    return;
  }
  setHeadingTarget(app, view, item);
}
