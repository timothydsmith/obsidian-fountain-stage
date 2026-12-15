/**
 * The dialog of Export script report, Export casting breakdown and Export
 * synopsis: which format, starting with the one used last.
 */

import { type App, Modal, Setting } from "obsidian";
import { DOCUMENTS, type DocumentFormat, type DocumentKind, FORMATS } from "./fountain/documents";

class DocumentModal extends Modal {
  private format: DocumentFormat;

  constructor(
    app: App,
    private readonly kind: DocumentKind,
    private readonly fileName: string,
    initial: DocumentFormat,
    private readonly onExport: (format: DocumentFormat) => void,
  ) {
    super(app);
    const { formats } = DOCUMENTS[kind];
    this.format = formats.includes(initial) ? initial : formats[0];
  }

  onOpen(): void {
    const { contentEl } = this;
    this.setTitle(`Export ${DOCUMENTS[this.kind].name} of ${this.fileName}`);
    const setting = new Setting(contentEl).setName("Format");
    const show = () => setting.setDesc(FORMATS[this.format].desc);
    setting.addDropdown((dropdown) => {
      for (const format of DOCUMENTS[this.kind].formats) dropdown.addOption(format, FORMATS[format].name);
      dropdown.setValue(this.format).onChange((value) => {
        this.format = value as DocumentFormat;
        show();
      });
    });
    show();
    new Setting(contentEl)
      .addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((button) =>
        button
          .setButtonText("Export")
          .setCta()
          .onClick(() => {
            this.close();
            this.onExport(this.format);
          }),
      );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/** Asks which format to export a script's document in, starting with `initial`, then calls `onExport` with it. */
export function chooseDocumentFormat(app: App, kind: DocumentKind, fileName: string, initial: DocumentFormat, onExport: (format: DocumentFormat) => void): void {
  new DocumentModal(app, kind, fileName, initial, onExport).open();
}
