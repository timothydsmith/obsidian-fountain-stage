import type { App, EventRef, Hotkey } from "obsidian";

/**
 * Obsidian's own editor settings (Settings → Editor) and link updating, which live in the
 * vault config, the hotkeys of Obsidian's own commands, and the Daily notes
 * core plugin's settings. `getConfig`, the `config-changed` event, the hotkey
 * manager, the core plugins (Daily notes, and whether Bases is on) and property types aren't in Obsidian's
 * public typings, so all access goes through this file. Obsidian's
 * markdown editor reads and listens to them the same way.
 */
interface VaultConfig {
  getConfig(key: string): unknown;
  on(name: "config-changed", callback: (key: string) => unknown): EventRef;
}

interface HotkeyManager {
  getHotkeys?(commandId: string): Hotkey[] | undefined;
  getDefaultHotkeys?(commandId: string): Hotkey[] | undefined;
}

function vaultConfig(app: App): VaultConfig {
  return app.vault as unknown as VaultConfig;
}

/** Obsidian's "Show line number" setting. Off unless turned on. */
export function showLineNumbers(app: App): boolean {
  return vaultConfig(app).getConfig("showLineNumber") === true;
}

/** Obsidian's "Readable line length" setting. On unless turned off. */
export function readableLineLength(app: App): boolean {
  return vaultConfig(app).getConfig("readableLineLength") !== false;
}

/** Obsidian's "Default view for new tabs" setting: editing ("source") unless set to reading. */
export function defaultViewMode(app: App): "source" | "preview" {
  return vaultConfig(app).getConfig("defaultViewMode") === "preview" ? "preview" : "source";
}

/** Obsidian's "Default editing mode" setting: Live Preview unless set to source mode. */
export function livePreview(app: App): boolean {
  return vaultConfig(app).getConfig("livePreview") !== false;
}

/** Calls `callback` with the key of each Obsidian setting that changes. */
export function onConfigChanged(app: App, callback: (key: string) => void): EventRef {
  return vaultConfig(app).on("config-changed", callback);
}

/** The hotkeys of one of Obsidian's commands, as you've set them or by default. */
export function hotkeysOf(app: App, commandId: string): Hotkey[] {
  const manager = (app as unknown as { hotkeyManager?: HotkeyManager }).hotkeyManager;
  return manager?.getHotkeys?.(commandId) ?? manager?.getDefaultHotkeys?.(commandId) ?? [];
}

/** Obsidian's "Automatically update internal links" setting (Settings → Files and links). Off, Obsidian asks first. */
export function alwaysUpdateLinks(app: App): boolean {
  return vaultConfig(app).getConfig("alwaysUpdateLinks") === true;
}

interface DailyNotesOptions {
  folder?: string;
  format?: string;
}

interface InternalPlugins {
  getEnabledPluginById?(id: string): { options?: DailyNotesOptions } | null | undefined;
}

/**
 * The Daily notes core plugin's folder and date format, or undefined if it's
 * off. Its format is a moment.js format, "YYYY-MM-DD" when it's left blank.
 */
export function dailyNotesSettings(app: App): { folder: string; format: string } | undefined {
  const plugins = (app as unknown as { internalPlugins?: InternalPlugins }).internalPlugins;
  const daily = plugins?.getEnabledPluginById?.("daily-notes");
  if (!daily) return undefined;
  const options = daily.options ?? {};
  return { folder: (options.folder ?? "").trim(), format: (options.format ?? "").trim() || "YYYY-MM-DD" };
}

/** Whether the Bases core plugin is on, which records open in. */
export function basesEnabled(app: App): boolean {
  const plugins = (app as unknown as { internalPlugins?: InternalPlugins }).internalPlugins;
  return !!plugins?.getEnabledPluginById?.("bases");
}

interface MetadataTypeManager {
  /** The type the vault has given a property, if it's given one. */
  getAssignedWidget?(name: string): string | null | undefined;
  setType?(name: string, type: string): unknown;
}

/**
 * Gives properties the Date type, so a blank one shows a date picker,
 * unless the vault has given them a type already. Obsidian keeps these in
 * the vault's property types, which aren't in its public typings.
 */
export async function assignDateProperties(app: App, names: readonly string[]): Promise<void> {
  const manager = (app as unknown as { metadataTypeManager?: MetadataTypeManager }).metadataTypeManager;
  if (!manager?.setType || !manager.getAssignedWidget) return;
  for (const name of names) if (!manager.getAssignedWidget(name)) await manager.setType(name, "date");
}
