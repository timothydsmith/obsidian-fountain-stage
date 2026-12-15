/**
 * Export sides: an actor's copy of the script, as a PDF beside it. A side
 * is the whole script with the speeches of the characters they play
 * marked; a cue script is only those speeches, each after its cue. Several
 * characters make one PDF, for an actor who doubles.
 */

import { type App, Modal, Notice, Setting, type TFile } from "obsidian";
import { houseStyle, loadStyles, savePdf } from "./export";
import { actMatcher } from "./fountain/acts";
import { cueScriptSource } from "./fountain/cueScript";
import { parseFountain } from "./fountain/parser";
import type { Library } from "./library";
import { buildPdf } from "./pdf/render";
import { type SidesForm, sidesName, speakingCharacters } from "./pdf/sides";

/** What the dialog asks for, remembered for next time. */
export interface SidesChoice {
  names: string[];
  form: SidesForm;
  /** How many words of each cue a cue script gives. */
  words: number;
}

export const DEFAULT_SIDES: SidesChoice = { names: [], form: "side", words: 4 };

const FORMS: Record<SidesForm, { name: string; desc: string }> = {
  side: { name: "Side", desc: "The whole script, with the speeches of the characters you pick marked by a grey band." },
  cue: { name: "Cue script", desc: "Only their speeches, each after the last few words of what comes before it, with the headings of the scenes they're in." },
};

class SidesModal extends Modal {
  private readonly picked = new Set<string>();
  private form: SidesForm;
  private words: number;

  constructor(
    app: App,
    private readonly fileName: string,
    private readonly characters: readonly string[],
    initial: SidesChoice,
    private readonly onExport: (choice: SidesChoice) => void,
  ) {
    super(app);
    for (const name of initial.names) if (characters.includes(name)) this.picked.add(name);
    this.form = initial.form;
    this.words = initial.words;
  }

  onOpen(): void {
    const { contentEl } = this;
    this.setTitle(`Export sides of ${this.fileName}`);
    contentEl.createEl("p", { text: "An actor's copy of the script, as a PDF. Pick more than one character for an actor who doubles." });

    const formSetting = new Setting(contentEl).setName("Form");
    const wordsSetting = new Setting(contentEl).setName("Cue words").setDesc("How many of the cue's last words come before each speech.");
    const show = () => {
      formSetting.setDesc(FORMS[this.form].desc);
      wordsSetting.settingEl.toggle(this.form === "cue");
    };
    formSetting.addDropdown((dropdown) => {
      for (const [id, form] of Object.entries(FORMS)) dropdown.addOption(id, form.name);
      dropdown.setValue(this.form).onChange((value) => {
        this.form = value as SidesForm;
        show();
      });
    });
    wordsSetting.addText((text) => {
      text.inputEl.type = "number";
      text.inputEl.min = "1";
      text.inputEl.max = "20";
      text.setValue(String(this.words)).onChange((value) => {
        const n = Number(value);
        if (Number.isInteger(n) && n >= 1) this.words = Math.min(n, 20);
      });
    });
    show();

    const list = contentEl.createDiv({ cls: "fountain-stage-sides-characters" });
    for (const name of this.characters) {
      new Setting(list).setName(name).addToggle((toggle) =>
        toggle.setValue(this.picked.has(name)).onChange((on) => {
          if (on) this.picked.add(name);
          else this.picked.delete(name);
        }),
      );
    }
    new Setting(contentEl)
      .addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((button) =>
        button
          .setButtonText("Export")
          .setCta()
          .onClick(() => this.export()),
      );
  }

  private export(): void {
    // In the script's order of who speaks most, not the order they were ticked.
    const names = this.characters.filter((name) => this.picked.has(name));
    if (names.length === 0) {
      new Notice("Pick a character.");
      return;
    }
    this.close();
    this.onExport({ names, form: this.form, words: this.words });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/**
 * Asks which characters and which form, then saves the side or cue script
 * as a PDF beside the script in its house style. `initial` is what the
 * dialog starts with.
 */
export function exportSides(
  app: App,
  library: Library,
  file: TFile,
  source: string,
  rememberedStyle: string,
  initial: SidesChoice,
  remember: (choice: SidesChoice) => void,
): void {
  const characters = speakingCharacters(source);
  if (characters.length === 0) {
    new Notice("This script has no speeches.");
    return;
  }
  new SidesModal(app, file.basename, characters, initial, (picked) => {
    remember(picked);
    void (async () => {
      const name = sidesName(file.basename, picked.names, picked.form);
      try {
        const script = parseFountain(source);
        const { style } = houseStyle(await loadStyles(library), script, rememberedStyle);
        const { choice, notice } = await library.fontsFor(style);
        if (notice) new Notice(notice);
        const { bytes, layout } =
          picked.form === "side"
            ? await buildPdf(script, style, choice, { side: picked.names })
            : await buildPdf(parseFountain(cueScriptSource(source, picked.names, picked.words, actMatcher(style.act.pattern))), style, choice);
        const pdf = await savePdf(app, file, name, bytes);
        const pages = layout.pages.length;
        new Notice(`Exported ${pdf.name} (${style.name}, ${pages} ${pages === 1 ? "page" : "pages"})`);
      } catch (error) {
        console.error("[fountain-stage] sides export failed", error);
        new Notice(`Couldn't export ${name}.pdf: ${error instanceof Error ? error.message : String(error)}`);
      }
    })();
  }).open();
}
