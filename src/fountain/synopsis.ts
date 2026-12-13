/**
 * The synopsis: a script's `=` synopses gathered into a scene-by-scene
 * outline, following the story outline by act or by beat. Each scene is
 * numbered as the report numbers it, with its action beats under it.
 */

import type { OutlineItem } from "./outline";
import type { SceneReport } from "./report";
import { formatCount } from "./reportMarkdown";
import type { OutlineBy } from "./storyOutline";

export interface SynopsisOptions {
  /** The script's name. */
  title: string;
  /** When it was made, as it should read. */
  date: string;
  /** Whether the outline is by act or by story beat. */
  by: OutlineBy;
}

const heading = (level: number, text: string) => `${"#".repeat(Math.min(level, 6))} ${text}`;

export function synopsisMarkdown(outline: OutlineItem[], scenes: SceneReport[], options: SynopsisOptions): string {
  const numberAt = new Map(scenes.map((s) => [s.line, s.number]));
  const out: string[] = [];
  let sceneCount = 0;
  let withSynopsis = 0;

  const beats = (items: OutlineItem[]) => {
    for (const beat of items) out.push(beat.synopsis ? `- **${beat.text}:** ${beat.synopsis}` : `- **${beat.text}**`);
    if (items.length > 0) out.push("");
  };

  const walk = (items: OutlineItem[], level: number) => {
    // Action beats before any scene, under an act or beat, are listed where they come.
    let pending: OutlineItem[] = [];
    const flush = () => {
      beats(pending);
      pending = [];
    };
    for (const item of items) {
      if (item.kind === "action") {
        pending.push(item);
        continue;
      }
      flush();
      if (item.kind === "scene") {
        sceneCount++;
        if (item.synopsis) withSynopsis++;
        const number = numberAt.get(item.line);
        out.push(heading(level, number === undefined ? item.text : `${number}. ${item.text}`), "");
        out.push(item.synopsis ?? "*No synopsis yet.*", "");
        beats(item.children);
      } else if (item.kind === "act" && options.by === "beat") {
        // By beat, an act only marks where it falls.
        out.push(`*${item.text}*`, "");
      } else {
        out.push(heading(level, item.text), "");
        if (item.synopsis) out.push(item.synopsis, "");
        walk(item.children, level + 1);
      }
    }
    flush();
  };
  walk(outline, 2);

  const head = [`# ${options.title}: synopsis`, ""];
  const arranged = options.by === "beat" ? ", by story beat" : outline.some((item) => item.kind === "act") ? ", by act" : "";
  const summary =
    sceneCount === 0
      ? "There are no scene headings yet."
      : `${formatCount(sceneCount)} ${sceneCount === 1 ? "scene" : "scenes"}, ${withSynopsis === sceneCount ? (sceneCount === 1 ? "with a synopsis" : "each with a synopsis") :`${formatCount(withSynopsis)} with a synopsis`}${arranged}.`;
  head.push(`Made ${options.date}. ${summary}`, "");
  return [...head, ...out].join("\n").replace(/\n+$/, "\n");
}
