/**
 * The dialog each kind of record is added with: a row for each property,
 * then Add. Dates use the system's date picker, so they come back as
 * `YYYY-MM-DD` on every platform.
 */

import { type App, Modal, Notice, Setting } from "obsidian";
import type { RecordValue } from "./fountain/records";

interface FieldBase {
  key: string;
  name: string;
  desc?: string;
}

export type RecordField =
  | (FieldBase & { type: "text"; placeholder?: string; required?: boolean; value?: string })
  | (FieldBase & { type: "date"; required?: boolean; value?: string })
  | (FieldBase & { type: "choice"; options: readonly string[]; value?: string })
  /** Several names, typed with commas between them. */
  | (FieldBase & { type: "list"; placeholder?: string })
  /** One of the play's frozen drafts, newest first, or none. */
  | (FieldBase & { type: "draft"; drafts: { label: string; path: string }[]; value?: string });

export type RecordValues = Record<string, RecordValue>;

/** Today, as `YYYY-MM-DD` in local time. */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export class RecordModal extends Modal {
  private readonly values = new Map<string, string>();

  constructor(
    app: App,
    private readonly title: string,
    private readonly about: string,
    private readonly fields: RecordField[],
    private readonly onAdd: (values: RecordValues) => void,
  ) {
    super(app);
    for (const f of fields) this.values.set(f.key, f.type === "list" ? "" : (f.value ?? (f.type === "choice" ? f.options[0] : "")));
  }

  onOpen(): void {
    this.setTitle(this.title);
    this.contentEl.createEl("p", { text: this.about });
    let first = true;
    for (const field of this.fields) {
      const setting = new Setting(this.contentEl).setName(field.name);
      if (field.desc) setting.setDesc(field.desc);
      const set = (value: string) => this.values.set(field.key, value);
      const value = this.values.get(field.key) ?? "";
      if (field.type === "choice") {
        setting.addDropdown((d) => {
          for (const option of field.options) d.addOption(option, option);
          d.setValue(value).onChange(set);
        });
      } else if (field.type === "draft") {
        setting.addDropdown((d) => {
          d.addOption("", field.drafts.length === 0 ? "No frozen drafts" : "None");
          for (const draft of field.drafts) d.addOption(draft.path, draft.label);
          d.setValue(value).onChange(set);
        });
      } else {
        setting.addText((text) => {
          if (field.type === "date") text.inputEl.type = "date";
          else text.setPlaceholder(field.placeholder ?? "");
          text.setValue(value).onChange(set);
          text.inputEl.addEventListener("keydown", (evt) => {
            if (evt.key === "Enter" && !evt.isComposing) {
              evt.preventDefault();
              this.add();
            }
          });
          if (first) window.setTimeout(() => text.inputEl.focus(), 0);
          first = false;
        });
      }
    }
    new Setting(this.contentEl)
      .addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((button) => button.setButtonText("Add").setCta().onClick(() => this.add()));
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private add(): void {
    const values: RecordValues = {};
    for (const field of this.fields) {
      const raw = (this.values.get(field.key) ?? "").trim();
      if ((field.type === "text" || field.type === "date") && field.required && raw === "") {
        new Notice(`${field.name} is needed.`);
        return;
      }
      if (field.type === "list") values[field.key] = raw.split(",").map((s) => s.trim()).filter((s) => s !== "");
      else values[field.key] = raw === "" ? null : raw;
    }
    this.close();
    this.onAdd(values);
  }
}
