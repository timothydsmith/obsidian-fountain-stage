/**
 * A character's journey through the play: the scenes they're in, their share
 * of the dialogue act by act (or scene by scene in a play without acts), and
 * every line they speak, in order. The writer's version of sides.
 */

import { cueName } from "./characters";
import type { ParsedScript } from "./parser";
import type { ScriptReport } from "./report";
import { formatCount, formatShare } from "./reportMarkdown";
import { countWords, isPreface } from "./runtime";

/** One speech: the cue and what follows it, until the next cue or direction. */
export interface JourneySpeech {
  /** The cue's line. */
  line: number;
  /** The scene it's in, as an index into the report's scenes. */
  scene: number;
  /** Parentheticals and dialogue in order, as written. */
  parts: { text: string; parenthetical: boolean }[];
  words: number;
}

/** A stretch of the play (an act, or a scene) and the character's share of its dialogue. */
export interface JourneyPart {
  /** For an axis: "1", "2", or the act's number or name, short. */
  label: string;
  /** In full: "Act One", "4. The Chatroom". */
  title: string;
  /** Where it starts. */
  line: number;
  /** Words spoken in it by everyone, and by the character. */
  words: number;
  theirs: number;
  /** Whether the character is in it at all, speaking or not. */
  present: boolean;
}

export interface Journey {
  name: string;
  /** Scenes they're in, as indexes into the report's scenes. */
  scenes: number[];
  speeches: JourneySpeech[];
  /** By act when the play has acts, else by scene. */
  by: "act" | "scene";
  parts: JourneyPart[];
}

/** The scene each line is in, as the report has them. */
function sceneFinder(report: ScriptReport): (line: number) => number {
  const { scenes } = report;
  return (line) => {
    let found = -1;
    for (let i = 0; i < scenes.length; i++) if (scenes[i].line <= line) found = i;
    return Math.max(found, 0);
  };
}

/** The speaker of the speech a line is in, if it's in a speech. */
export function speakerAt(script: ParsedScript, line: number): string | undefined {
  let speaker: string | undefined;
  for (const el of script.elements) {
    if (el.line > line) break;
    if (el.type === "character") speaker = cueName(el.text).toUpperCase();
    else if (el.type !== "dialogue" && el.type !== "parenthetical") speaker = undefined;
  }
  return speaker;
}

/** `name`'s journey through a script, with the report on it. */
export function buildJourney(script: ParsedScript, report: ScriptReport, name: string): Journey {
  const sceneOf = sceneFinder(report);
  const speeches: JourneySpeech[] = [];
  /** The words they speak in each scene. */
  const theirsIn = report.scenes.map(() => 0);
  let speech: JourneySpeech | undefined;
  for (const el of script.elements) {
    if (isPreface(el)) continue;
    if (el.type === "character") {
      speech = undefined;
      if (cueName(el.text).toUpperCase() !== name) continue;
      speech = { line: el.line, scene: sceneOf(el.line), parts: [], words: 0 };
      speeches.push(speech);
      continue;
    }
    if (!speech) continue;
    if (el.type === "dialogue" || el.type === "parenthetical") {
      speech.parts.push({ text: el.text, parenthetical: el.type === "parenthetical" });
      if (el.type === "dialogue") {
        const words = countWords(el.text);
        speech.words += words;
        theirsIn[speech.scene] += words;
      }
      continue;
    }
    speech = undefined;
  }

  const character = report.characters.find((c) => c.name === name);
  const scenes = character?.scenes ?? [];
  const byAct = report.totals.acts > 0;
  const parts: JourneyPart[] = [];
  report.scenes.forEach((scene, i) => {
    const present = scenes.includes(i);
    if (!byAct) {
      parts.push({ label: String(scene.number), title: `${scene.number}. ${scene.title}`, line: scene.line, words: scene.words, theirs: theirsIn[i], present });
      return;
    }
    const title = scene.act ?? "Before the first act";
    const last = parts[parts.length - 1];
    if (last && last.title === title) {
      last.words += scene.words;
      last.theirs += theirsIn[i];
      last.present ||= present;
      return;
    }
    parts.push({ label: actLabel(title, parts.length + 1), title, line: scene.line, words: scene.words, theirs: theirsIn[i], present });
  });
  return { name, scenes, speeches, by: byAct ? "act" : "scene", parts };
}

/** "ALEX speaks 187 times, 2,777 words (20% of the dialogue), in 15 of 19 scenes, from 1. Alex's Apartment to 19. A Bookshop." */
export function journeySummary(journey: Journey, report: ScriptReport): string {
  const { name, scenes, speeches } = journey;
  const all = report.scenes.length;
  const label = (i: number) => `${report.scenes[i].number}. ${report.scenes[i].title}`;
  const inScenes =
    scenes.length === 0
      ? "in no scene"
      : scenes.length === 1
        ? `in 1 scene${all > 1 ? ` of ${all}` : ""}, ${label(scenes[0])}`
        : `in ${scenes.length} of ${all} scenes, from ${label(scenes[0])} to ${label(scenes[scenes.length - 1])}`;
  if (speeches.length === 0) return `${name} never speaks, and is ${inScenes}.`;
  const words = speeches.reduce((n, s) => n + s.words, 0);
  const share = report.totals.words > 0 ? words / report.totals.words : 0;
  const times = speeches.length === 1 ? "once" : `${formatCount(speeches.length)} times`;
  return `${name} speaks ${times}, ${formatCount(words)} ${words === 1 ? "word" : "words"} (${formatShare(share)} of the dialogue), ${inScenes}.`;
}

/** An act's short label: its number ("Act Two" is "2"), or the order it comes in. */
function actLabel(title: string, order: number): string {
  const words = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const m = /\bact\s+(\S+)/i.exec(title);
  if (m) {
    const n = words.indexOf(m[1].toLowerCase().replace(/[^a-z0-9]/g, ""));
    if (n >= 0) return String(n + 1);
    if (/^[0-9]+$|^[ivxlc]+$/i.test(m[1])) return m[1].toUpperCase();
  }
  return String(order);
}
