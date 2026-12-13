/** A script's report as a Markdown note: a snapshot with tables, to keep, share or print. */

import { type CastPlan, castFits } from "./cast";
import { type DraftHistory, MEASURES, type Measure } from "./draftHistory";
import type { IntervalBreak } from "./interval";
import type { Pacing } from "./pacing";
import type { Relationships } from "./relationships";
import type { CharacterReport, SceneReport, ScriptReport } from "./report";
import type { SetsReport } from "./sets";
import { formatDuration } from "./runtime";

/** "1,234". */
export function formatCount(n: number): string {
  return Math.round(n).toLocaleString("en");
}

/** "2.5", or "–" before the script is laid out. */
export function formatPages(pages: number | undefined): string {
  if (pages === undefined) return "–";
  return pages >= 10 ? String(Math.round(pages)) : String(Math.round(pages * 10) / 10);
}

/** "12%", "<1%" for a little, "–" for none. */
export function formatShare(share: number): string {
  if (share === 0) return "–";
  const percent = Math.round(share * 100);
  return percent === 0 ? "<1%" : `${percent}%`;
}

export function formatRuntime(seconds: number | undefined): string {
  return seconds === undefined ? "–" : formatDuration(seconds);
}

/** "3. Scene Two" for a character's first or last scene. */
export function sceneLabel(scene: SceneReport | undefined): string {
  return scene ? `${scene.number}. ${scene.title}` : "–";
}

/** The scenes a character is first and last in. */
export function firstAndLast(c: CharacterReport, scenes: SceneReport[]): [SceneReport | undefined, SceneReport | undefined] {
  return [scenes[c.scenes[0]], scenes[c.scenes[c.scenes.length - 1]]];
}

/** Seconds of silence, "–" for none. */
export function formatSilence(seconds: number): string {
  return seconds > 0 ? formatDuration(seconds) : "–";
}

/** The totals, as label and value. */
export function totalsRows({ totals, cast }: ScriptReport): [string, string][] {
  return [
    ["Pages", totals.pages === undefined ? "–" : formatCount(totals.pages)],
    ["Runtime", formatRuntime(totals.seconds)],
    ["Silence", formatSilence(totals.silence)],
    ["Words spoken", formatCount(totals.words)],
    ["Speeches", formatCount(totals.speeches)],
    ["Acts", formatCount(totals.acts)],
    ["Scenes", formatCount(totals.scenes)],
    ["Characters", formatCount(totals.characters)],
    ["Smallest cast", cast.size > 0 ? formatCount(cast.size) : "–"],
  ];
}

/** What the smallest cast is, and why. */
export function castSummary(plan: CastPlan): string {
  const actors = (n: number) => `${n} ${n === 1 ? "actor" : "actors"}`;
  if (!plan.exact) {
    return `The smallest cast found is ${actors(plan.size)}. There may be a smaller one: there are too many ways to share out the parts to try them all.`;
  }
  if (plan.size === plan.largestScene) {
    return `The play needs at least ${actors(plan.size)}, as many as there are characters in its biggest scene.`;
  }
  return `The play needs at least ${actors(plan.size)}. No scene has more than ${plan.largestScene} characters, but the way they share scenes needs ${plan.size}.`;
}

/** Whether a cast of a given size can play every part, and if not, why not. */
export function fitSummary(plan: CastPlan, scenes: SceneReport[], actors: number): string {
  const { fits, crowded } = castFits(plan, scenes, actors);
  if (fits) return `A cast of ${actors} can play every part.`;
  if (crowded.length > 0) {
    const list = crowded.map((s) => `${s.number}. ${s.title} (${s.characters.length})`).join(", ");
    return `A cast of ${actors} can't play every part. ${crowded.length === 1 ? "One scene has" : `${crowded.length} scenes have`} more than ${actors} characters: ${list}.`;
  }
  if (!plan.exact) return `No way was found for a cast of ${actors} to play every part, though no scene has more than ${actors} characters.`;
  return `A cast of ${actors} can't play every part. No scene has more than ${actors} characters, but the way they share scenes needs ${plan.size}.`;
}

/** Scene numbers, with runs of them joined: "1–3, 5". */
export function sceneNumbers(indexes: number[], scenes: SceneReport[]): string {
  const numbers = indexes.map((i) => scenes[i].number).sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < numbers.length; ) {
    let j = i;
    while (j + 1 < numbers.length && numbers[j + 1] === numbers[j] + 1) j++;
    runs.push(j === i ? String(numbers[i]) : `${numbers[i]}–${numbers[j]}`);
    i = j + 1;
  }
  return runs.join(", ");
}

/** "1 setting", "3 settings", "no set changes". */
const plural = (n: number, one: string, many: string) => (n === 0 ? `no ${many}` : `${formatCount(n)} ${n === 1 ? one : many}`);

/** Where a break falls: "after 3. Scene Two, between Act One and Act Two". */
function breakPlace(b: IntervalBreak, scenes: SceneReport[]): string {
  const before = scenes[b.after];
  const next = scenes[b.after + 1];
  const acts = before.act && next?.act && before.act !== next.act ? `, between ${before.act} and ${next.act}` : "";
  return `after ${sceneLabel(before)}${acts}`;
}

/** Where the interval would go, as sentences: the nearest break, and the nearest act break if it's another. */
export function intervalSummary({ interval, scenes }: ScriptReport): string[] {
  if (!interval) return [];
  const at = (b: IntervalBreak) => {
    const total = b.first.seconds + b.second.seconds;
    return `at ${formatDuration(b.first.seconds)} of ${formatDuration(total)} (${Math.round((b.first.seconds / total) * 100)}%)`;
  };
  const lines = [`The scene break nearest halfway is ${breakPlace(interval.nearest, scenes)}, ${at(interval.nearest)}.`];
  if (interval.act) lines.push(`The act break nearest halfway is ${breakPlace(interval.act, scenes)}, ${at(interval.act)}.`);
  return lines;
}

/** The two halves a break makes, side by side: label, first half, second half. */
export function halvesRows(b: IntervalBreak): string[][] {
  return [
    ["Runtime", formatDuration(b.first.seconds), formatDuration(b.second.seconds)],
    ["Scenes", formatCount(b.first.scenes), formatCount(b.second.scenes)],
    ["Words spoken", formatCount(b.first.words), formatCount(b.second.words)],
    ["Characters", formatCount(b.first.characters.length), formatCount(b.second.characters.length)],
  ];
}

/** Who's in only one half. */
export function oneHalfOnly(b: IntervalBreak): string {
  if (b.onlyFirst.length === 0 && b.onlySecond.length === 0) return "Every character is in both halves.";
  const parts: string[] = [];
  if (b.onlyFirst.length > 0) parts.push(`Only in the first half: ${b.onlyFirst.join(", ")}.`);
  if (b.onlySecond.length > 0) parts.push(`Only in the second half: ${b.onlySecond.join(", ")}.`);
  return parts.join(" ");
}

/** How many settings and set changes, or how to name settings when no heading does. */
export function setsSummary(sets: SetsReport, scenes: SceneReport[]): string {
  if (sets.settings.length === 0) {
    return "No scene heading names a setting. Name one after the scene's number, as in SCENE TWO - THE GARDEN, or in an INT. or EXT. heading, to see the settings here.";
  }
  const summary = `${plural(sets.settings.length, "setting", "settings")}, with ${plural(sets.changes, "set change", "set changes")}.`;
  if (sets.unplaced.length === 0) return summary;
  const which = sets.unplaced.length === 1 ? `Scene ${sceneNumbers(sets.unplaced, scenes)} comes` : `Scenes ${sceneNumbers(sets.unplaced, scenes)} come`;
  return `${summary} ${which} before any heading names a setting.`;
}

/** Each setting: name, scenes, runtime. */
export function settingsRows(sets: SetsReport, scenes: SceneReport[]): string[][] {
  return sets.settings.map((s) => [s.name, sceneNumbers(s.scenes, scenes), formatRuntime(s.seconds)]);
}

/** Whether the stretches say more than the settings do: only when the play goes back to a setting. */
export function showStretches(sets: SetsReport): boolean {
  return sets.stretches.length > sets.settings.length;
}

/** Each stretch in one setting before a set change: number, setting, scenes, runtime. */
export function stretchRows(sets: SetsReport, scenes: SceneReport[]): string[][] {
  return sets.stretches.map((s, i) => [String(i + 1), s.setting, sceneNumbers(s.scenes, scenes), formatRuntime(s.seconds)]);
}

/** How the runtime divides between dialogue and stage directions. */
export function pacingSummary(pacing: Pacing): string {
  if (pacing.dialogue === undefined) return "There's nothing yet to time.";
  return `Dialogue is ${Math.round(pacing.dialogue * 100)}% of the runtime, and stage directions ${100 - Math.round(pacing.dialogue * 100)}%.`;
}

/** Each scene's runtime and its split, as #, scene, runtime, dialogue and stage directions. */
export function pacingRows(pacing: Pacing, scenes: SceneReport[]): string[][] {
  return pacing.scenes.map((pace, i) => {
    const d = pace.dialogue;
    const said = d === undefined ? "–" : `${Math.round(d * 100)}%`;
    const done = d === undefined ? "–" : `${100 - Math.round(d * 100)}%`;
    return [String(scenes[i]?.number ?? i + 1), scenes[i]?.title ?? "", formatDuration(pace.seconds), said, done];
  });
}

/** Each character's time on stage, as character, time and share of the runtime. */
export function presenceRows(pacing: Pacing): string[][] {
  return pacing.presence.map((p) => [p.name, formatDuration(p.seconds), formatShare(pacing.total > 0 ? p.seconds / pacing.total : 0)]);
}

const scenesCount = (n: number) => (n === 1 ? "1 scene" : `${formatCount(n)} scenes`);

/** How many pairs of characters share a scene, and which share the most. */
export function relationshipsSummary(relationships: Relationships): string {
  const n = relationships.names.length;
  const all = (n * (n - 1)) / 2;
  const { pairs } = relationships;
  const top = pairs[0];
  if (!top) return "No two characters share a scene.";
  if (all === 1) return `The two characters share ${scenesCount(top.scenes.length)}.`;
  if (pairs.length === 1) return `Of the ${formatCount(all)} pairs of characters, only ${top.a} and ${top.b} share a scene.`;
  const first = pairs.length === all ? `All ${formatCount(all)} pairs of characters share a scene.` : `Of the ${formatCount(all)} pairs of characters, ${formatCount(pairs.length)} share a scene.`;
  const most = top.scenes.length;
  const tied = pairs.filter((p) => p.scenes.length === most).length;
  return tied === 1 ? `${first} ${top.a} and ${top.b} share the most: ${scenesCount(most)}.` : `${first} ${formatCount(tied)} pairs share the most, ${scenesCount(most)} each.`;
}

/** Each pair who share a scene, as characters, scenes together and replies both ways. */
export function relationshipRows(relationships: Relationships): string[][] {
  return relationships.pairs.map((p) => [`${p.a} and ${p.b}`, String(p.scenes.length), String(p.aThenB + p.bThenA)]);
}

/** What the replies column counts. */
export const REPLIES_NOTE = "Replies count each time one of the pair speaks straight after the other, in the same scene.";

/** A draft's measure as it reads: "2 h 13 min", "105", "11", "13,791", or "–" if it's unknown. */
export function formatMeasure(key: Measure, value: number | undefined): string {
  if (value === undefined) return "–";
  if (key === "seconds") return formatDuration(value);
  if (key === "pages") return formatPages(value);
  return formatCount(value);
}

/** How the script has changed from its first frozen draft to the last draft shown. */
export function historySummary({ drafts }: DraftHistory): string {
  const first = drafts[0];
  const last = drafts[drafts.length - 1];
  const now = last.title === "Working draft";
  const clauses: string[] = [];
  for (const { key, title } of MEASURES) {
    const from = first[key];
    const to = last[key];
    if (from === undefined || to === undefined) continue;
    const name = title.charAt(0).toLowerCase() + title.slice(1);
    const a = formatMeasure(key, from);
    const b = formatMeasure(key, to);
    const has = key === "pages" || key === "words" ? "have" : "has";
    clauses.push(a === b ? `the ${name} ${now ? `${has} stayed` : "stayed"} at ${a}` : `the ${name} ${now ? `${has} gone` : "went"} from ${a} to ${b}`);
  }
  const since = now ? `Since ${first.title} (${first.date})` : `From ${first.title} (${first.date}) to ${last.title} (${last.date})`;
  if (clauses.length === 0) return `${since}, there's nothing to compare.`;
  const list = clauses.length === 1 ? clauses[0] : `${clauses.slice(0, -1).join(", ")} and ${clauses[clauses.length - 1]}`;
  return `${since}, ${list}.`;
}

/** Each draft as draft, date, and its measures. */
export function historyRows({ drafts }: DraftHistory): string[][] {
  return drafts.map((d) => [d.title, d.date, ...MEASURES.map(({ key }) => formatMeasure(key, d[key]))]);
}

export const HISTORY_HEADER = ["Draft", "Date", ...MEASURES.map((m) => m.title)];

/** The fenced block that stands for a chart in a report laid out as a PDF. */
export const chartFence = (name: string) => ["```fountain-stage-chart", name, "```"].join("\n");

const cell = (text: string) =>text.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

function table(header: string[], rows: string[][], align?: ("left" | "right" | "center")[]): string {
  const rule = header.map((_, i) => (align?.[i] === "right" ? "---:" : align?.[i] === "center" ? ":---:" : "---"));
  return [header, rule, ...rows].map((row, i) => `| ${(i === 1 ? row : row.map(cell)).join(" | ")} |`).join("\n");
}

export interface ReportNoteOptions {
  /** The script's name. */
  title: string;
  /** When the report was made, as it should read. */
  date: string;
  /** How the runtime is estimated, as it should read: "the words spoken". */
  method: string;
  /** The cast size to check the play against, if any. */
  castSize?: number;
  /** Charts, as fenced blocks for the PDF to draw (`chartFence`), rather than tables alone. */
  charts?: boolean;
}

export function reportMarkdown(report: ScriptReport, options: ReportNoteOptions): string {
  const { characters, scenes } = report;
  const out: string[] = [];
  out.push(`# ${options.title}: report`, "", `Made ${options.date}. Runtimes are estimated from ${options.method}.`, "");

  out.push("## Totals", "");
  for (const [label, value] of totalsRows(report)) out.push(`- ${label}: ${value}`);
  out.push("");

  out.push("## Characters", "");
  out.push(
    table(
      ["Character", "Speeches", "Words", "Share", "Speaking", "Scenes", "First scene", "Last scene"],
      characters.map((c) => {
        const [first, last] = firstAndLast(c, scenes);
        return [
          c.name,
          formatCount(c.speeches),
          formatCount(c.words),
          formatShare(c.share),
          c.words > 0 ? formatDuration(c.seconds) : "–",
          formatCount(c.scenes.length),
          sceneLabel(first),
          sceneLabel(last),
        ];
      }),
      ["left", "right", "right", "right", "right", "right", "left", "left"],
    ),
    "",
  );

  out.push("## Scenes", "");
  out.push(
    table(
      ["#", "Scene", "Act", "Pages", "Runtime", "Silence", "Speeches", "Words", "Characters"],
      scenes.map((s) => [
        String(s.number),
        s.title,
        s.act ?? "",
        formatPages(s.pages),
        formatRuntime(s.seconds),
        formatSilence(s.silence),
        formatCount(s.speeches),
        formatCount(s.words),
        s.characters.join(", "),
      ]),
      ["right", "left", "left", "right", "right", "right", "right", "right", "left"],
    ),
    "",
  );

  if (report.interval) {
    out.push("## Interval", "", ...intervalSummary(report).flatMap((line) => [line, ""]));
    for (const b of [report.interval.nearest, report.interval.act]) {
      if (!b) continue;
      if (report.interval.act) out.push(`Halves with the break ${breakPlace(b, scenes)}:`, "");
      out.push(table(["", "First half", "Second half"], halvesRows(b), ["left", "right", "right"]), "", oneHalfOnly(b), "");
    }
  }

  if (scenes.length > 0) {
    out.push("## Settings", "", setsSummary(report.sets, scenes), "");
    if (report.sets.settings.length > 0) {
      out.push(table(["Setting", "Scenes", "Runtime"], settingsRows(report.sets, scenes), ["left", "left", "right"]), "");
    }
    if (showStretches(report.sets)) {
      out.push("Each stretch in one setting, up to a set change:", "");
      out.push(table(["#", "Setting", "Scenes", "Runtime"], stretchRows(report.sets, scenes), ["right", "left", "left", "right"]), "");
    }
  }

  if (report.pacing) {
    const { pacing } = report;
    out.push("## Pacing", "", pacingSummary(pacing), "");
    if (options.charts) out.push(chartFence("pacing"), "");
    out.push(table(["#", "Scene", "Runtime", "Dialogue", "Stage directions"], pacingRows(pacing, scenes), ["right", "left", "right", "right", "right"]), "");
    if (pacing.presence.length > 0) {
      out.push("Time on stage, from the entrances and exits:", "");
      out.push(table(["Character", "On stage", "Of the runtime"], presenceRows(pacing), ["left", "right", "right"]), "");
    }
  }

  const cast = characters.filter((c) => c.scenes.length > 0);
  if (cast.length > 0 && scenes.length > 0) {
    out.push("## Who's in each scene", "", "Scenes are numbered as in the table above.", "");
    out.push(
      table(
        ["Character", ...scenes.map((s) => String(s.number))],
        cast.map((c) => [c.name, ...scenes.map((_, i) => (c.scenes.includes(i) ? "●" : ""))]),
        ["left", ...scenes.map(() => "center" as const)],
      ),
      "",
    );
  }

  if (report.relationships) {
    const { relationships } = report;
    out.push("## Relationships", "", relationshipsSummary(relationships), "");
    if (options.charts) out.push(chartFence("relationships"), "");
    if (relationships.pairs.length > 0) {
      out.push(table(["Characters", "Scenes together", "Replies"], relationshipRows(relationships), ["left", "right", "right"]), "", REPLIES_NOTE, "");
    }
  }

  const doubles = cast.filter((c) => c.couldDouble.length > 0);
  out.push("## Doubling", "");
  if (doubles.length === 0) {
    out.push("Every character shares a scene with every other, so no one actor can play two of them.", "");
  } else {
    out.push("Characters who never share a scene, so one actor could play both:", "");
    for (const c of doubles) out.push(`- **${c.name}** with ${c.couldDouble.join(", ")}`);
    out.push("");
  }

  if (report.cast.size > 0) {
    out.push("## Smallest cast", "", castSummary(report.cast), "");
    if (options.castSize) out.push(fitSummary(report.cast, scenes, options.castSize), "");
    if (report.cast.actors.some((parts) => parts.length > 1)) {
      out.push("One way to share out the parts, an actor to a line:", "");
      report.cast.actors.forEach((parts, i) => out.push(`${i + 1}. ${parts.join(", ")}`));
      out.push("");
    }
  }

  if (report.history) {
    const { history } = report;
    out.push("## Draft history", "", historySummary(history), "");
    if (options.charts) out.push(chartFence("history"), "");
    out.push(table(HISTORY_HEADER, historyRows(history), ["left", "left", "right", "right", "right", "right"]), "");
  }
  return out.join("\n");
}
