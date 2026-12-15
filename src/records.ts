/**
 * Records of the play in the vault: the records folder, `Records.base`,
 * and adding a record's note. What goes in them is ./fountain/records.
 */

import { type App, Notice, TFile, TFolder, type WorkspaceLeaf } from "obsidian";
import { FOUNTAIN_EXTENSION } from "./files";
import { draftLabel, draftTitle, type FrozenDraft } from "./changes";
import type { HistoryEntry } from "./fountain/pack";
import { BASE_NAME, DATE_PROPERTIES, type DraftChoice, historyEntry, linkTarget, linkTo, PACK_LINK_TEXT, type RecordKind, recordFolder, recordsBase, recordsFolder } from "./fountain/records";
import { compareFrozenDrafts, parseFrozenDraftName } from "./fountain/titlePage";
import { assignDateProperties, basesEnabled } from "./obsidianConfig";
import { foldersToMake } from "./setupPlan";

export class Records {
  constructor(
    private readonly app: App,
    private readonly folderSetting: () => string,
    private readonly draftsFolder: () => string,
  ) {}

  /** The records folder: the setting, or "Records" when it's blank. */
  folder(): string {
    return recordsFolder(this.folderSetting());
  }

  /** Makes `Records.base` if it isn't there, and the folders it's in. Leaves one that's there alone. */
  async ensureBase(): Promise<TFile> {
    const folder = this.folder();
    const path = `${folder}/${BASE_NAME}`;
    const there = this.app.vault.getAbstractFileByPath(path);
    if (there instanceof TFile) return there;
    await this.makeFolders(folder);
    return this.app.vault.create(path, recordsBase(folder));
  }

  /** Opens `Records.base`, making it first if need be. */
  async open(): Promise<void> {
    if (!this.basesOn()) return;
    const base = await this.ensureBase();
    await this.openFile(base);
  }

  /**
   * Makes a record's note in its kind's folder, named `name` (with a number
   * after it if that's taken), and the base if it isn't there yet, then
   * opens the note. Its date properties are given the Date type first,
   * unless the vault has given them one.
   */
  async add(kind: RecordKind, name: string, text: string): Promise<TFile> {
    const folder = recordFolder(this.folder(), kind);
    await this.makeFolders(folder);
    // So a date left blank shows a date picker, here and in the base.
    await assignDateProperties(this.app, DATE_PROPERTIES[kind]);
    let path = `${folder}/${name}.md`;
    for (let n = 2; this.app.vault.getAbstractFileByPath(path); n++) path = `${folder}/${name} ${n}.md`;
    const file = await this.app.vault.create(path, text);
    await this.ensureBase();
    await this.openFile(file);
    return file;
  }

  /**
   * Frozen drafts, newest first, for a record's Draft: those of the play
   * given, or every one in the drafts folder. Where drafts of more than one
   * title are listed, each label starts with its title.
   */
  frozenDrafts(of?: FrozenDraft[]): DraftChoice[] {
    const drafts = of ?? this.allFrozenDrafts();
    const titles = new Set(drafts.map((d) => d.name.title));
    return [...drafts]
      .sort((a, b) => compareFrozenDrafts(b.name, a.name) || a.name.title.localeCompare(b.name.title))
      .map((d) => {
        const pdf = this.app.vault.getAbstractFileByPath(`${d.file.path.slice(0, -d.file.extension.length)}pdf`);
        const label = titles.size > 1 ? `${d.name.title}, ${draftLabel(d)}` : draftLabel(d);
        return { label, title: draftTitle(d.name), path: d.file.path, pdf: pdf instanceof TFile ? pdf.path : undefined };
      });
  }

  private allFrozenDrafts(): FrozenDraft[] {
    const folder = this.app.vault.getAbstractFileByPath(this.draftsFolder());
    if (!(folder instanceof TFolder)) return [];
    const drafts: FrozenDraft[] = [];
    for (const child of folder.children) {
      if (!(child instanceof TFile) || child.extension !== FOUNTAIN_EXTENSION) continue;
      const name = parseFrozenDraftName(child.basename);
      if (name) drafts.push({ file: child, name });
    }
    return drafts;
  }

  /** Says to turn Bases on, if it's off. True if it's on. */
  /** Whether a file is a submission's record: a note in the Submissions folder of the records. */
  isSubmission(file: TFile | null): file is TFile {
    return !!file && file.extension === "md" && file.path.startsWith(`${recordFolder(this.folder(), "submission")}/`);
  }

  /** The script a submission's Draft links to, or null if it links to none, or to something that isn't a script. */
  draftOf(record: TFile): TFile | null {
    const target = linkTarget(this.app.metadataCache.getFileCache(record)?.frontmatter?.draft);
    if (!target) return null;
    const file = this.app.metadataCache.getFirstLinkpathDest(target, record.path);
    return file?.extension === FOUNTAIN_EXTENSION ? file : null;
  }

  /** Links a submission pack in a submission's record, and the draft it was made from, if the record names none yet. */
  async linkPack(record: TFile, pack: TFile, draft?: DraftChoice): Promise<void> {
    await this.app.fileManager.processFrontMatter(record, (properties: Record<string, unknown>) => {
      properties.pack = linkTo(pack.path, PACK_LINK_TEXT);
      if (draft && !linkTarget(properties.draft)) {
        properties.draft = linkTo(draft.path, draft.label);
        if (draft.pdf && !linkTarget(properties.pdf)) properties.pdf = linkTo(draft.pdf, `${draft.label} (PDF)`);
      }
    });
  }

  /** The development events in the records, as their properties have them. Events without a date are left out. */
  history(): HistoryEntry[] {
    const folder = `${recordFolder(this.folder(), "event")}/`;
    const entries: HistoryEntry[] = [];
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!file.path.startsWith(folder)) continue;
      const entry = historyEntry(this.app.metadataCache.getFileCache(file)?.frontmatter);
      if (entry) entries.push(entry);
    }
    return entries;
  }

  private basesOn(): boolean {
    if (basesEnabled(this.app)) return true;
    new Notice("Records show in a base. Turn on Bases in Settings → Core plugins, then try again.");
    return false;
  }

  private async makeFolders(path: string): Promise<void> {
    for (const folder of foldersToMake([path], (p) => this.app.vault.getAbstractFileByPath(p) !== null)) await this.app.vault.createFolder(folder);
  }

  /** Brings a file forward where it's open already, or opens it in a new tab. */
  private async openFile(file: TFile): Promise<void> {
    let open: WorkspaceLeaf | undefined;
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!open && (leaf.view as { file?: TFile | null }).file === file) open = leaf;
    });
    if (open) {
      await this.app.workspace.revealLeaf(open);
      this.app.workspace.setActiveLeaf(open, { focus: true });
      return;
    }
    await this.app.workspace.getLeaf("tab").openFile(file);
  }
}
