/**
 * Export submission pack: the dialog that picks its parts, the number of
 * sample pages and the bio note, and saving the PDF beside the script.
 */

import { AbstractInputSuggest, type App, Modal, Notice, Setting, type TFile } from "obsidian";
import { houseStyle, loadStyles, savePdf } from "./export";
import { DEFAULT_PACK, glanceMarkdown, hasGlance, historyMarkdown, type HistoryEntry, MAX_SAMPLE_PAGES, PACK_PARTS, type PackChoices, packCharacters, packSynopsis } from "./fountain/pack";
import { parseFountain } from "./fountain/parser";
import type { ScriptReport } from "./fountain/report";
import type { Library } from "./library";
import { buildAppendix } from "./linkedNotes";
import type { AppendixNote } from "./pdf/appendix";
import { parseMarkdown } from "./pdf/markdown";
import { titledNote } from "./pdf/note";
import { layoutPack } from "./pdf/pack";
import { drawPdf } from "./pdf/render";

/** What the pack is made from, worked out by the plugin for the script in front. */
export interface PackSources {
  report: ScriptReport;
  /** The synopsis as Save synopsis as note gathers it, or undefined if the script has no synopses. */
  synopsis?: string;
  /** The casting breakdown as Save casting breakdown as note writes it. */
  characters: string;
  history: HistoryEntry[];
}

/** Offers the vault's notes as you type, for the bio. */
class NoteSuggest extends AbstractInputSuggest<TFile> {
  protected getSuggestions(query: string): TFile[] {
    const q = query.toLowerCase();
    return this.app.vault
      .getMarkdownFiles()
      .filter((file) => file.path.toLowerCase().includes(q))
      .sort((a, b) => a.path.localeCompare(b.path))
      .slice(0, 50);
  }

  renderSuggestion(file: TFile, el: HTMLElement): void {
    el.setText(file.path);
  }
}

class PackModal extends Modal {
  private readonly choices: PackChoices;

  constructor(
    app: App,
    private readonly fileName: string,
    remembered: PackChoices,
    private readonly onExport: (choices: PackChoices) => void,
  ) {
    super(app);
    this.choices = { ...remembered, parts: { ...remembered.parts } };
  }

  onOpen(): void {
    const { contentEl } = this;
    this.setTitle(`Export submission pack of ${this.fileName}`);
    contentEl.createEl("p", { text: "One PDF of what theatres and competitions ask for, in this order. Parts with nothing to show are left out." });

    for (const part of PACK_PARTS) {
      new Setting(contentEl)
        .setName(part.name)
        .setDesc(part.desc)
        .addToggle((toggle) => toggle.setValue(this.choices.parts[part.id]).onChange((on) => (this.choices.parts[part.id] = on)));
      if (part.id === "samples") {
        new Setting(contentEl)
          .setName("Number of sample pages")
          .setClass("fountain-stage-pack-detail")
          .addText((text) => {
            text.inputEl.type = "number";
            text.inputEl.min = "1";
            text.inputEl.max = String(MAX_SAMPLE_PAGES);
            text.setValue(String(this.choices.samplePages)).onChange((value) => {
              const n = Number(value);
              if (Number.isInteger(n) && n >= 1) this.choices.samplePages = Math.min(n, MAX_SAMPLE_PAGES);
            });
          });
      }
      if (part.id === "bio") {
        new Setting(contentEl)
          .setName("Bio note")
          .setClass("fountain-stage-pack-detail")
          .addText((text) => {
            text.setPlaceholder("Type to find a note").setValue(this.choices.bio);
            text.onChange((value) => (this.choices.bio = value.trim()));
            const suggest = new NoteSuggest(this.app, text.inputEl).onSelect((file) => {
              text.setValue(file.path);
              this.choices.bio = file.path;
              suggest.close();
            });
          });
      }
    }

    new Setting(contentEl)
      .addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((button) =>
        button
          .setButtonText("Export")
          .setCta()
          .onClick(() => {
            this.close();
            this.onExport(this.choices);
          }),
      );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

const listed = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/**
 * Asks what goes in the submission pack, then lays it out in the script's
 * house style and saves it beside the script as `… - Submission pack.pdf`.
 */
export function exportPack(
  app: App,
  library: Library,
  file: TFile,
  source: string,
  rememberedStyle: string,
  remembered: PackChoices,
  remember: (choices: PackChoices) => void,
  sources: () => PackSources,
): void {
  new PackModal(app, file.basename, remembered ?? DEFAULT_PACK, (choices) => {
    remember(choices);
    const name = `${file.basename} - Submission pack`;
    void (async () => {
      try {
        const { parts } = choices;
        const made = sources();
        const missing: string[] = [];
        const before: AppendixNote[] = [];
        const note = (markdown: string) => titledNote(parseMarkdown(markdown), "");
        if (parts.glance) {
          if (hasGlance(made.report)) before.push(note(glanceMarkdown(made.report)));
          else missing.push("At a glance (nothing is known yet)");
        }
        if (parts.synopsis) {
          if (made.synopsis) before.push(note(packSynopsis(made.synopsis)));
          else missing.push("Synopsis (the script has no synopses)");
        }
        if (parts.characters) before.push(note(packCharacters(made.characters)));
        if (parts.history) {
          const history = historyMarkdown(made.history);
          if (history) before.push(note(history));
          else missing.push("Development history (the records have no events)");
        }

        let images = {};
        const after: AppendixNote[] = [];
        if (parts.bio) {
          const bio = choices.bio ? app.vault.getFileByPath(choices.bio) : null;
          if (bio) {
            const appendix = await buildAppendix(app, [{ title: "Biography", text: await app.vault.cachedRead(bio), sourcePath: bio.path }]);
            after.push(titledNote(appendix.notes[0].blocks, "Biography"));
            images = appendix.images;
          } else {
            missing.push(choices.bio ? `Bio (there's no note at ${choices.bio})` : "Bio (no note picked)");
          }
        }

        const script = parseFountain(source);
        const { style } = houseStyle(await loadStyles(library), script, rememberedStyle);
        const { choice, notice } = await library.fontsFor(style);
        if (notice) new Notice(notice);
        let laid: ReturnType<typeof layoutPack> | undefined;
        const contents = { titlePage: parts.titlePage, before, samplePages: parts.samples ? choices.samplePages : 0, after, images };
        const { bytes } = await drawPdf(choice, (fonts) => (laid = layoutPack(script, contents, style, fonts)).layout);
        if (laid && parts.titlePage && !laid.titlePage) missing.unshift("Title page (the script has none)");
        if (laid && parts.samples && laid.samples === 0) missing.push("Sample pages (the script has no pages)");
        if (!laid || laid.layout.pages.length === 0) {
          new Notice("There's nothing to put in the pack. Tick more of its parts.");
          return;
        }
        const pdf = await savePdf(app, file, name, bytes);
        const pages = laid.layout.pages.length;
        new Notice(`Exported ${pdf.name} (${style.name}, ${pages} ${pages === 1 ? "page" : "pages"})`);
        if (missing.length > 0) new Notice(`Left out, with nothing to show: ${listed(missing)}.`, 10000);
      } catch (error) {
        console.error("[fountain-stage] submission pack export failed", error);
        new Notice(`Couldn't export ${name}.pdf: ${error instanceof Error ? error.message : String(error)}`);
      }
    })();
  }).open();
}
