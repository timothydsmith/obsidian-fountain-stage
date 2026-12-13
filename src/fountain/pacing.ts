/**
 * Pacing: how the play's time is spent. Each scene's runtime is split
 * between dialogue and stage directions, and each character's time on stage
 * is placed along the play, from the entrances and exits (./stage).
 *
 * The split goes by the words: dialogue and sung lyrics at the speaking rate,
 * stage directions at half of it with the pauses they ask for, as the
 * runtime by words counts them. With a runtime by pages, the scene's length
 * comes from the pages and only the proportions from the words.
 */

import type { ParsedScript } from "./parser";
import type { PauseWord } from "./pauses";
import type { SceneRange } from "./report";
import { elementSeconds, isPreface, type Timeline } from "./runtime";
import type { StagePlot } from "./stage";

export interface ScenePace {
  /** Seconds into the play the scene starts. */
  start: number;
  seconds: number;
  /** The share of its time that's dialogue, from 0 to 1, or undefined for a scene with nothing in it to time. */
  dialogue?: number;
}

/** A stretch of time one character is on stage. */
export interface PresenceSpan {
  /** Seconds into the play. */
  start: number;
  end: number;
  /** The scene it's in, as an index into the scenes. */
  scene: number;
}

export interface Presence {
  name: string;
  spans: PresenceSpan[];
  /** Seconds on stage in all. */
  seconds: number;
}

export interface Pacing {
  /** Seconds the play runs. */
  total: number;
  /** One for each of the report's scenes. */
  scenes: ScenePace[];
  /** The share of the whole play's time that's dialogue, from 0 to 1, or undefined if there's nothing to time. */
  dialogue?: number;
  /** Each character ever on stage, in the order asked for. */
  presence: Presence[];
}

export interface PacingOptions {
  timeline: Timeline;
  wordsPerMinute: number;
  pauses: readonly PauseWord[];
  /** Who's on stage when. */
  plot: StagePlot;
  /** Characters in the order to list them; others on stage follow, in order of their first entrance. */
  order: string[];
}

/** The pacing of a script, scene by scene. */
export function buildPacing(script: ParsedScript, scenes: SceneRange[], options: PacingOptions): Pacing {
  const { timeline, wordsPerMinute, pauses, plot } = options;
  const at = (line: number | undefined) => (line === undefined ? timeline.total : timeline.at(line));

  // Seconds of dialogue and of directions in each scene, going by words.
  const said = scenes.map(() => 0);
  const done = scenes.map(() => 0);
  let s = 0;
  for (const el of script.elements) {
    if (isPreface(el) || scenes.length === 0) continue;
    while (s + 1 < scenes.length && el.line >= scenes[s + 1].line) s++;
    const seconds = elementSeconds(el, wordsPerMinute, pauses);
    if (seconds === 0) continue;
    // Sung lyrics are delivered, as dialogue is.
    if (el.type === "dialogue" || (el.type === "action" && el.italic)) said[s] += seconds;
    else done[s] += seconds;
  }

  const paces: ScenePace[] = scenes.map((scene, i) => {
    const start = at(scene.line);
    const timed = said[i] + done[i];
    return { start, seconds: Math.max(at(scene.endLine) - start, 0), dialogue: timed > 0 ? said[i] / timed : undefined };
  });
  const allSaid = said.reduce((a, b) => a + b, 0);
  const allTimed = allSaid + done.reduce((a, b) => a + b, 0);

  const byName = new Map<string, Presence>();
  for (const span of plot.spans) {
    const start = at(span.from);
    const end = Math.max(at(span.to), start);
    if (end <= start) continue;
    let p = byName.get(span.name);
    if (!p) byName.set(span.name, (p = { name: span.name, spans: [], seconds: 0 }));
    p.spans.push({ start, end, scene: span.scene });
    p.seconds += end - start;
  }
  const rank = new Map(options.order.map((name, i) => [name, i]));
  const presence = [...byName.values()];
  presence.forEach((p) => p.spans.sort((a, b) => a.start - b.start));
  presence.sort((a, b) => (rank.get(a.name) ?? Infinity) - (rank.get(b.name) ?? Infinity) || a.spans[0].start - b.spans[0].start);

  return { total: timeline.total, scenes: paces, dialogue: allTimed > 0 ? allSaid / allTimed : undefined, presence };
}
