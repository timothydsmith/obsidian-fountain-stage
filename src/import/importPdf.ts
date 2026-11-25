/**
 * Import PDF as script: makes a Fountain script of a play's PDF, beside the
 * PDF with the same name, and opens it. The PDF is left as it was. A PDF in
 * the drafts folder is imported where new notes go, since a script in the
 * drafts folder would be a frozen draft.
 */

import { type App, FuzzySuggestModal, loadPdfJs, Notice, type TFile } from "obsidian";
import { freeScriptPath } from "../files";
import { fountainFromPdf } from "./fromPdf";
import { readPdfText } from "./pdfText";

/** Whether a file is in the drafts folder. */
type InDrafts = (file: TFile) => boolean;

/** Imports the PDF that's open, or asks which PDF in the vault to import. */
export function chooseAndImportPdf(app: App, inDrafts: InDrafts): void {
  const active = app.workspace.getActiveFile();
  if (active?.extension === "pdf") {
    void importPdf(app, active, inDrafts);
    return;
  }
  const pdfs = app.vault.getFiles().filter((file) => file.extension === "pdf");
  if (pdfs.length === 0) {
    new Notice("There are no PDFs in this vault to import. Add the PDF to the vault first.");
    return;
  }
  new PdfModal(app, pdfs, (file) => void importPdf(app, file, inDrafts)).open();
}

export async function importPdf(app: App, pdf: TFile, inDrafts: InDrafts): Promise<void> {
  const working = new Notice(`Importing ${pdf.name}…`, 0);
  try {
    const pdfjs = (await loadPdfJs()) as Parameters<typeof readPdfText>[0];
    const pages = await readPdfText(pdfjs, await app.vault.readBinary(pdf));
    const { fountain, guesses } = fountainFromPdf(pages);
    if (!fountain.trim()) {
      new Notice(`${pdf.name} has no text to import. It may be a scan, which would need text recognition first.`);
      return;
    }
    const folder = inDrafts(pdf) ? app.fileManager.getNewFileParent(pdf.path).path : (pdf.parent?.path ?? "");
    const path = freeScriptPath(folder, pdf.basename, (p) => app.vault.getAbstractFileByPath(p) !== null);
    const file = await app.vault.create(path, fountain);
    await app.workspace.getLeaf(false).openFile(file);
    const checked = guesses === 0 ? "" : ` ${guesses === 1 ? "One part was" : `${guesses} parts were`} a guess, so check the script against the PDF.`;
    new Notice(`Imported ${pdf.name} as ${file.name}.${checked}`, guesses === 0 ? 5000 : 10000);
  } catch (error) {
    const password = error instanceof Error && error.name === "PasswordException";
    new Notice(password ? `${pdf.name} is protected by a password, so it can't be imported.` : `Couldn't import ${pdf.name}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    working.hide();
  }
}

class PdfModal extends FuzzySuggestModal<TFile> {
  constructor(
    app: App,
    private readonly pdfs: TFile[],
    private readonly choose: (file: TFile) => void,
  ) {
    super(app);
    this.setPlaceholder("Choose a PDF to import as a script");
  }

  getItems(): TFile[] {
    return this.pdfs;
  }

  getItemText(file: TFile): string {
    return file.path;
  }

  onChooseItem(file: TFile): void {
    this.choose(file);
  }
}
