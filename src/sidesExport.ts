/**
 * Export sides: an actor's copy of the script, as a PDF beside it, with the
 * speeches of the characters they play marked. Several characters make one
 * PDF, for an actor who doubles.
 */

import { type App, Modal, Notice, Setting, type TFile } from "obsidian";
import { houseStyle, loadStyles, savePdf } from "./export";
import { parseFountain } from "./fountain/parser";
import type { Library } from "./library";
import { buildPdf } from "./pdf/render";
import { sidesName, speakingCharacters } from "./pdf/sides";

class SidesModal extends Modal {
  private readonly picked = new Set<string>();

  constructor(
    app: App,
    private readonly fileName: string,
    private readonly characters: readonly string[],
    initial: readonly string[],
    private readonly onExport: (names: string[]) => void,
  ) {
    super(app);
    for (const name of initial) if (characters.includes(name)) this.picked.add(name);
  }

  onOpen(): void {
    const { contentEl } = this;
    this.setTitle(`Export sides of ${this.fileName}`);
    contentEl.createEl("p", {
      text: "The script as a PDF, with the speeches of the characters you pick marked by a grey band. Pick more than one for an actor who doubles.",
    });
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
    this.onExport(names);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/**
 * Asks which characters, then saves the script as a PDF beside it in its
 * house style, their speeches marked. `initial` are ticked to start with.
 */
export function exportSides(
  app: App,
  library: Library,
  file: TFile,
  source: string,
  rememberedStyle: string,
  initial: readonly string[],
  remember: (names: string[]) => void,
): void {
  const characters = speakingCharacters(source);
  if (characters.length === 0) {
    new Notice("This script has no speeches to mark.");
    return;
  }
  new SidesModal(app, file.basename, characters, initial, (names) => {
    remember(names);
    void (async () => {
      const name = sidesName(file.basename, names);
      try {
        const script = parseFountain(source);
        const { style } = houseStyle(await loadStyles(library), script, rememberedStyle);
        const { choice, notice } = await library.fontsFor(style);
        if (notice) new Notice(notice);
        const { bytes, layout } = await buildPdf(script, style, choice, { side: names });
        const pdf = await savePdf(app, file, name, bytes);
        new Notice(`Exported ${pdf.name} (${style.name}, ${layout.pages.length} pages)`);
      } catch (error) {
        console.error("[fountain-stage] sides export failed", error);
        new Notice(`Couldn't export ${name}.pdf: ${error instanceof Error ? error.message : String(error)}`);
      }
    })();
  }).open();
}
