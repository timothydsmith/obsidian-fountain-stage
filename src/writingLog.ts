/**
 * Keeps the writing log: counts the words added to each script and the time
 * spent typing in it, and adds them to the log note beside the script (and
 * the daily note's line, if wanted) about once a minute, as the app goes
 * into the background, and as the plugin unloads.
 */

import { type App, moment, normalizePath, TFile } from "obsidian";
import type { FountainView } from "./editor/FountainView";
import { dailyNotesSettings } from "./obsidianConfig";
import { isoDate, plainTitle } from "./fountain/titlePage";
import { byDay } from "./fountain/writingStats";
import { TYPING_GAP_MS, type WritingDay, addToLog, dailyLine, parseWritingLog, setDailyLine, writingLogName } from "./fountain/writingLog";

/** What's been written in a script on a day and not yet added to its log. */
interface Pending {
  /** The script's path. */
  path: string;
  /** The log note's path, beside the script, and the play's title for a new one. */
  logPath: string;
  logName: string;
  play: string;
  date: string;
  words: number;
  /** Typing time not yet logged, in milliseconds; whole minutes go to the log. */
  typed: number;
}

export interface WritingLogHost {
  /** Whether a script counts: not a frozen draft, cuts file or line bank. */
  counts(file: TFile): boolean;
  /** Whether to keep a line for the script in the daily note. */
  dailyNoteLine(): boolean;
}

/** How often the counts so far go to the logs. */
export const WRITING_LOG_FLUSH_MS = 60_000;

/** Today in a moment.js format, as the Daily notes plugin names its notes. Obsidian's typings import moment as a namespace, which TypeScript won't call. */
const formatToday = (format: string): string => (moment as unknown as () => { format(f: string): string })().format(format);

export class WritingLog {
  private readonly pending = new Map<string, Pending>();
  /** When each script was last typed in. */
  private readonly lastTyped = new Map<string, number>();
  private flushing: Promise<void> = Promise.resolve();
  /** What each log note says for a day, by the note's path, as last read or written. */
  private readonly logged = new Map<string, WritingDay>();
  /** Log notes being read. */
  private readonly reading = new Set<string>();
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly app: App,
    private readonly host: WritingLogHost,
  ) {}

  /** Calls `listener` when a log note has been read or changed, so today's count may differ. Returns a function that stops it. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The script's log note: its path and name, and the play's title. */
  private logOf(view: FountainView, file: TFile): { logPath: string; logName: string; play: string } {
    const play = plainTitle(view.script()) || file.basename;
    const logName = writingLogName(play);
    const folder = file.parent && !file.parent.isRoot() ? `${file.parent.path}/` : "";
    return { logPath: normalizePath(`${folder}${logName}.md`), logName, play };
  }

  /**
   * Words and minutes written in the script today: what its log says, and
   * what's not yet in it. Undefined for a script that doesn't count. Until
   * the log has been read, only what's not yet in it.
   */
  today(view: FountainView): { words: number; minutes: number } | undefined {
    const file = view.file;
    if (!file || !this.host.counts(file)) return undefined;
    const date = isoDate(new Date());
    const { logPath } = this.logOf(view, file);
    const logged = this.logged.get(logPath);
    if (!logged) this.readLog(logPath);
    const fromLog = logged?.date === date ? logged : { words: 0, minutes: 0 };
    const pending = this.pending.get(`${file.path}\n${date}`);
    return { words: fromLog.words + (pending?.words ?? 0), minutes: fromLog.minutes + Math.floor((pending?.typed ?? 0) / 60_000) };
  }

  /**
   * Every day in the script's log, one row a day in date order, with what's
   * not yet in it added. Undefined for a script that doesn't count.
   */
  async days(view: FountainView): Promise<WritingDay[] | undefined> {
    const file = view.file;
    if (!file || !this.host.counts(file)) return undefined;
    const { logPath } = this.logOf(view, file);
    const log = this.app.vault.getAbstractFileByPath(logPath);
    const days = log instanceof TFile ? parseWritingLog(await this.app.vault.cachedRead(log)) : [];
    for (const entry of this.pending.values()) {
      if (entry.path !== file.path) continue;
      days.push({ date: entry.date, words: entry.words, minutes: Math.floor(entry.typed / 60_000) });
    }
    return byDay(days);
  }

  /** A note changed: if it's a log note, today's figures are read from it again. */
  fileChanged(file: TFile): void {
    if (this.logged.has(file.path)) this.readLog(file.path);
  }

  /** Reads today's row of a log note, then tells the listeners. */
  private readLog(logPath: string): void {
    if (this.reading.has(logPath)) return;
    this.reading.add(logPath);
    const date = isoDate(new Date());
    const file = this.app.vault.getAbstractFileByPath(logPath);
    const text = file instanceof TFile ? this.app.vault.cachedRead(file) : Promise.resolve("");
    void text
      .then((t) => {
        this.logged.set(logPath, parseWritingLog(t).find((d) => d.date === date) ?? { date, words: 0, minutes: 0 });
        for (const listener of this.listeners) listener();
      })
      .catch((error) => console.error("[fountain-stage] couldn't read the writing log", error))
      .finally(() => this.reading.delete(logPath));
  }

  /** An edit in a script added or took away words; `typing` if it was typed. */
  wrote(view: FountainView, words: number, typing: boolean): void {
    const file = view.file;
    if (!file || !this.host.counts(file)) return;
    const now = Date.now();
    const date = isoDate(new Date(now));
    const key = `${file.path}\n${date}`;
    let entry = this.pending.get(key);
    if (!entry) {
      entry = { path: file.path, ...this.logOf(view, file), date, words: 0, typed: 0 };
      this.pending.set(key, entry);
    }
    entry.words += words;
    if (!typing) return;
    const last = this.lastTyped.get(file.path);
    if (last !== undefined && now - last <= TYPING_GAP_MS) entry.typed += now - last;
    this.lastTyped.set(file.path, now);
  }

  /** Adds what's been written to the logs, one flush at a time. */
  flush(): Promise<void> {
    this.flushing = this.flushing.then(() => this.flushNow());
    return this.flushing;
  }

  private async flushNow(): Promise<void> {
    for (const [key, entry] of [...this.pending]) {
      const minutes = Math.floor(entry.typed / 60_000);
      if (entry.words === 0 && minutes === 0) {
        // Nothing to log yet; a day that's over has nothing more coming.
        if (entry.date !== isoDate(new Date())) this.pending.delete(key);
        continue;
      }
      const add: WritingDay = { date: entry.date, words: entry.words, minutes };
      // Taken off before writing, so typing meanwhile isn't lost or counted twice.
      entry.words = 0;
      entry.typed -= minutes * 60_000;
      try {
        const day = await this.addToLog(entry, add);
        this.logged.set(entry.logPath, day);
        if (this.host.dailyNoteLine() && entry.date === isoDate(new Date())) await this.updateDailyNote(entry, day);
      } catch (error) {
        console.error("[fountain-stage] couldn't update the writing log", error);
        entry.words += add.words;
        entry.typed += add.minutes * 60_000;
      }
    }
  }

  /** Adds to the day's row in the log note, made if it isn't there, and gives the day's totals. */
  private async addToLog(entry: Pending, add: WritingDay): Promise<WritingDay> {
    const existing = this.app.vault.getAbstractFileByPath(entry.logPath);
    if (existing instanceof TFile) {
      let day = add;
      await this.app.vault.process(existing, (text) => {
        const result = addToLog(text, entry.play, add);
        day = result.day;
        return result.text;
      });
      return day;
    }
    const result = addToLog("", entry.play, add);
    await this.app.vault.create(entry.logPath, result.text);
    return result.day;
  }

  /** Puts the script's line in today's daily note, if there is one. */
  private async updateDailyNote(entry: Pending, day: WritingDay): Promise<void> {
    const daily = dailyNotesSettings(this.app);
    if (!daily) return;
    const name = formatToday(daily.format);
    const file = this.app.vault.getAbstractFileByPath(normalizePath(daily.folder ? `${daily.folder}/${name}.md` : `${name}.md`));
    if (!(file instanceof TFile)) return;
    const line = dailyLine(entry.logName, entry.play, day);
    await this.app.vault.process(file, (text) => setDailyLine(text, entry.logName, line));
  }
}
