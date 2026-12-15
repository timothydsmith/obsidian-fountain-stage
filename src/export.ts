/**
 * Exporting a script to PDF from Obsidian: the export dialog (style,
 * watermark, notes, synopses and linked notes), laying out, and saving the
 * PDF beside the script. Also notes made from a script, such as its report,
 * as PDFs in its house style.
 */

import { type App, FileView, Modal, normalizePath, Notice, Setting, TFile } from "obsidian";
import { type ParsedScript, parseFountain } from "./fountain/parser";
import type { ExportChoices, Library } from "./library";
import { appendableNotes, buildAppendix, notesToAppend } from "./linkedNotes";
import type { LayoutOptions } from "./pdf/layout";
import { parseMarkdown } from "./pdf/markdown";
import { layoutNote, titledNote } from "./pdf/note";
import type { ChartMaker } from "./pdf/chartBlock";
import { buildPdf, drawPdf } from "./pdf/render";
import type { PlayStyle } from "./pdf/style";
import { findStyle } from "./pdf/styles";

class ExportModal extends Modal {
  private readonly choices: ExportChoices;
  private style: PlayStyle;

  constructor(
    app: App,
    private readonly fileName: string,
    private readonly styles: readonly PlayStyle[],
    initial: PlayStyle,
    remembered: ExportChoices,
    /** Explains where the style comes from, or why the script's own isn't used. */
    private readonly styleNote: string | undefined,
    /** The linked notes the PDF could append: "kept" for a frozen draft's own copy, or how many the script links to. */
    private readonly appendable: number | "kept",
    private readonly onExport: (style: PlayStyle, choices: ExportChoices) => void,
  ) {
    super(app);
    this.style = initial;
    this.choices = { ...remembered, style: initial.id };
  }

  onOpen(): void {
    const { contentEl } = this;
    this.setTitle(`Export ${this.fileName} to PDF`);
    contentEl.addClass("fountain-stage-export");

    const styleSetting = new Setting(contentEl).setName("Style");
    const describe = () => {
      styleSetting.descEl.empty();
      styleSetting.descEl.createDiv({ text: this.style.description });
      if (this.styleNote) styleSetting.descEl.createDiv({ text: this.styleNote, cls: "fountain-stage-export-note" });
    };
    styleSetting.addDropdown((dropdown) => {
      for (const [i, style] of this.styles.entries()) dropdown.addOption(String(i), style.name);
      dropdown.setValue(String(this.styles.indexOf(this.style)));
      dropdown.onChange((value) => {
        this.style = this.styles[Number(value)];
        this.choices.style = this.style.id;
        describe();
      });
    });
    describe();

    new Setting(contentEl)
      .setName("Watermark")
      .setDesc("Printed faintly across every page, such as DRAFT. Leave it blank for none.")
      .addText((text) =>
        text
          .setPlaceholder("None")
          .setValue(this.choices.watermark)
          .onChange((value) => (this.choices.watermark = value)),
      );

    new Setting(contentEl)
      .setName("Include notes")
      .setDesc("Print [[notes]] in grey, in square brackets, where they're written.")
      .addToggle((toggle) => toggle.setValue(this.choices.notes).onChange((value) => (this.choices.notes = value)));

    new Setting(contentEl)
      .setName("Include synopses")
      .setDesc("Print = synopsis lines in grey, where they're written.")
      .addToggle((toggle) => toggle.setValue(this.choices.synopses).onChange((value) => (this.choices.synopses = value)));

    if (this.appendable !== 0) {
      const which =
        this.appendable === "kept"
          ? "the notes this draft links to (as they were when it was frozen)"
          : this.appendable === 1
            ? "the note the script links to"
            : `the ${this.appendable} notes the script links to`;
      new Setting(contentEl)
        .setName("Append linked notes")
        .setDesc(`Add ${which} after the script, each under its title.`)
        .addToggle((toggle) => toggle.setValue(this.choices.appendix).onChange((value) => (this.choices.appendix = value)));
    }

    new Setting(contentEl)
      .addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((button) =>
        button
          .setButtonText("Export")
          .setCta()
          .onClick(() => this.export()),
      );

    this.scope.register([], "Enter", (evt) => {
      if (evt.isComposing) return;
      evt.preventDefault();
      this.export();
      return false;
    });
  }

  private export(): void {
    this.close();
    this.onExport(this.style, { ...this.choices, watermark: this.choices.watermark.trim() });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/**
 * Opens the export dialog for a script, starting in the style its `Style:`
 * title-page key names, or else the one chosen last time.
 */
export async function exportScript(
  app: App,
  library: Library,
  file: TFile,
  source: string,
  remembered: ExportChoices,
  remember: (choices: ExportChoices) => void,
): Promise<void> {
  const styles = await loadStyles(library);
  const script = parseFountain(source);
  const { style: initial, named, key } = houseStyle(styles, script, remembered.style);
  const note = named
    ? "This script's Style key names this style."
    : key
      ? `This script's Style key names "${key}", but there's no style called that.`
      : undefined;

  const appendable = appendableNotes(app, file, source);
  new ExportModal(app, file.basename, styles, initial, remembered, note, appendable, (style, choices) => {
    remember(choices);
    const options = { watermark: choices.watermark, notes: choices.notes, synopses: choices.synopses };
    void (async () => {
      const appendix = choices.appendix && appendable !== 0 ? await buildAppendix(app, await notesToAppend(app, file, source)) : undefined;
      await writePdf(app, library, file, script, style, { ...options, appendix });
    })().catch((error: unknown) => {
      console.error("[fountain-stage] couldn't read the linked notes", error);
      new Notice(`Couldn't read the linked notes: ${error instanceof Error ? error.message : String(error)}`);
    });
  }).open();
}

/** The styles, with a notice about any style files left out for having problems. */
export async function loadStyles(library: Library): Promise<readonly PlayStyle[]> {
  const { styles, problems } = await library.loadStyles();
  if (problems.length > 0) {
    const files = problems.length === 1 ? `${problems[0].path} has problems` : `${problems.length} style files have problems`;
    new Notice(`${files}, so ${problems.length === 1 ? "it's" : "they're"} left out. See Fountain Stage's settings for details.`);
  }
  return styles;
}

/** A script's house style: the one its `Style:` key names, or else the one chosen last time, or else the first. */
export function houseStyle(styles: readonly PlayStyle[], script: ParsedScript, remembered: string): { style: PlayStyle; named: boolean; key: string } {
  const key = (script.titleValues.style ?? []).join(" ").trim();
  const named = key ? findStyle(styles, key) : undefined;
  return { style: named ?? findStyle(styles, remembered) ?? styles[0], named: !!named, key };
}

/**
 * Saves a note made from a script, such as its report, as a PDF beside it
 * (`name`.pdf, replacing one there) in the script's house style, and shows it.
 * The note's first `#` heading is its title.
 */
export async function exportNotePdf(
  app: App,
  library: Library,
  file: TFile,
  source: string,
  rememberedStyle: string,
  name: string,
  markdown: string,
  charts: Record<string, ChartMaker> = {},
): Promise<void> {
  try {
    const script = parseFountain(source);
    const { style } = houseStyle(await loadStyles(library), script, rememberedStyle);
    const { choice, notice } = await library.fontsFor(style);
    if (notice) new Notice(notice);
    const values = script.titleValues;
    const playTitle = (values.title ?? []).join(" ").trim() || file.basename;
    const note = titledNote(parseMarkdown(markdown), name);
    const { bytes, layout } = await drawPdf(choice, (fonts) => layoutNote(note, style, fonts, playTitle, (values.author ?? []).join(" ").trim(), charts));
    const pdf = await savePdf(app, file, name, bytes);
    new Notice(`Exported ${pdf.name} (${style.name}, ${layout.pages.length} ${layout.pages.length === 1 ? "page" : "pages"})`);
  } catch (error) {
    console.error("[fountain-stage] PDF export failed", error);
    new Notice(`Couldn't export ${name}.pdf: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Saves text beside a script as `fileName`, replacing a file there. */
export async function saveTextBeside(app: App, script: TFile, fileName: string, text: string): Promise<TFile> {
  const folder = script.parent && !script.parent.isRoot() ? `${script.parent.path}/` : "";
  const path = normalizePath(`${folder}${fileName}`);
  const existing = app.vault.getAbstractFileByPath(path);
  if (existing instanceof TFile) {
    await app.vault.process(existing, () => text);
    return existing;
  }
  if (existing) throw new Error(`${path} is a folder`);
  return app.vault.create(path, text);
}

/** Saves a PDF beside a script, as `name`.pdf, replacing one there, and shows it. */
export async function savePdf(app: App, script: TFile, name: string, bytes: Uint8Array): Promise<TFile> {
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const folder = script.parent && !script.parent.isRoot() ? `${script.parent.path}/` : "";
  const path = normalizePath(`${folder}${name}.pdf`);
  const existing = app.vault.getAbstractFileByPath(path);
  let pdf: TFile;
  if (existing instanceof TFile) {
    await app.vault.modifyBinary(existing, data);
    pdf = existing;
  } else if (existing) {
    throw new Error(`${path} is a folder`);
  } else {
    pdf = await app.vault.createBinary(path, data);
  }
  // Show the PDF: where it's already open, or in a new tab.
  const open = app.workspace.getLeavesOfType("pdf").find((leaf) => leaf.view instanceof FileView && leaf.view.file?.path === path);
  if (open) await app.workspace.revealLeaf(open);
  else await app.workspace.getLeaf("tab").openFile(pdf);
  return pdf;
}

async function writePdf(app: App, library: Library, file: TFile, script: ParsedScript, style: PlayStyle, options: LayoutOptions): Promise<void> {
  try {
    const { choice, notice } = await library.fontsFor(style);
    if (notice) new Notice(notice);
    const { bytes, layout } = await buildPdf(script, style, choice, options);
    const pdf = await savePdf(app, file, file.basename, bytes);
    new Notice(`Exported ${pdf.name} (${style.name}, ${layout.pages.length} pages)`);
  } catch (error) {
    console.error("[fountain-stage] PDF export failed", error);
    new Notice(`Couldn't export ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
