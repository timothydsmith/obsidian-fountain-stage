/**
 * A Markdown note laid out on its own in a script's house style, for the
 * report, the casting breakdown and the synopsis: set as the linked-notes
 * appendix is, under the note's title, with every page numbered and the
 * play's title in the running header if the style has one.
 */

import { type AppendixNote, appendixStory } from "./appendix";
import type { ChartMaker } from "./chartBlock";
import { flow, FRAME_PADDING } from "./flow";
import type { FontSet } from "./fonts";
import { furnishPage, textFrame } from "./layout";
import type { MdBlock } from "./markdown";
import type { LayoutDocument } from "./model";
import type { PlayStyle } from "./style";

/** A note's blocks with its first `#` heading taken off as its title, or `fallback` if it starts with none. */
export function titledNote(blocks: MdBlock[], fallback: string): AppendixNote {
  const [first, ...rest] = blocks;
  if (first?.kind === "heading" && first.level === 1) return { title: first.spans.map((s) => s.text).join(""), blocks: rest };
  return { title: fallback, blocks };
}

/** `charts` are drawn where the note has a chart fence naming one (see ./appendix). */
export function layoutNote(note: AppendixNote, style: PlayStyle, fonts: FontSet, playTitle: string, author = "", charts: Record<string, ChartMaker> = {}): LayoutDocument {
  const { width, height } = style.page;
  const frame = textFrame(style);
  const inner = (n: number) => n - 2 * FRAME_PADDING;
  const story = appendixStory({ notes: [note], images: {}, charts }, style, fonts, inner(frame.width), inner(frame.height) * 0.9);
  const result = flow(story, frame);
  const pageNumbers = result.pages.map((page, i) => {
    const number = String(i + 1);
    furnishPage(page, style, fonts, number, { title: playTitle.toUpperCase(), scene: "" });
    return number;
  });
  return { width, height, title: note.title, author, pages: result.pages, placements: result.placements, pageNumbers };
}
