/**
 * The submission pack laid out: the script's title page, the pack's own
 * parts (each a note on pages of its own, numbered i, ii, iii…), the sample
 * pages as the script prints them, and the bio last. What the parts say is
 * ../fountain/pack.
 */

import type { ParsedScript } from "../fountain/parser";
import { type AppendixNote, appendixStory } from "./appendix";
import { flow, FRAME_PADDING } from "./flow";
import type { FontSet } from "./fonts";
import { furnishPage, layoutScript, textFrame, toRoman } from "./layout";
import type { ImageData, LayoutDocument, LayoutPage } from "./model";
import type { PlayStyle } from "./style";

export interface PackContents {
  /** Print the script's title page first, if it has one. */
  titlePage: boolean;
  /** The parts before the sample pages, in order. */
  before: AppendixNote[];
  /** How many sample pages, or 0 for none. */
  samplePages: number;
  /** The parts after the sample pages: the bio. */
  after: AppendixNote[];
  /** Pictures in the parts, such as in the bio. */
  images: Record<string, ImageData>;
}

/** Elements that come before the body of a script. */
const PREFACE = new Set(["preface", "preface_list_item", "section", "page_break"]);

/** The page the script's body starts on, counting from 0: where its first scene heading, speech or direction is. */
export function bodyStartPage(script: ParsedScript, layout: LayoutDocument): number | undefined {
  const first = script.elements.find((el) => !PREFACE.has(el.type));
  if (!first) return undefined;
  return layout.placements.find((p) => p.line >= first.line)?.page;
}

/** Notes laid out one after another, each starting a page, without page furniture yet. */
function notePages(notes: AppendixNote[], images: Record<string, ImageData>, style: PlayStyle, fonts: FontSet): LayoutPage[] {
  if (notes.length === 0) return [];
  const frame = textFrame(style);
  const inner = (n: number) => n - 2 * FRAME_PADDING;
  const own = { ...style, appendix: { ...style.appendix, pagePerNote: true } };
  return flow(appendixStory({ notes, images }, own, fonts, inner(frame.width), inner(frame.height) * 0.9), frame).pages;
}

export interface PackLayout {
  layout: LayoutDocument;
  /** How many sample pages it has, which may be fewer than asked for in a short script. */
  samples: number;
  /** Whether it has the script's title page. */
  titlePage: boolean;
}

export function layoutPack(script: ParsedScript, contents: PackContents, style: PlayStyle, fonts: FontSet): PackLayout {
  const { width, height } = style.page;
  const scriptLayout = layoutScript(script, style, fonts);
  const hasTitlePage = contents.titlePage && script.titlePage.length > 0 && scriptLayout.pages.length > 0;

  const start = bodyStartPage(script, scriptLayout);
  const samples = contents.samplePages > 0 && start !== undefined ? scriptLayout.pages.slice(start, start + contents.samplePages) : [];
  const sampleNumbers = start === undefined ? [] : scriptLayout.pageNumbers.slice(start, start + samples.length);

  const before = notePages(contents.before, contents.images, style, fonts);
  const after = notePages(contents.after, contents.images, style, fonts);
  const values = script.titleValues;
  const playTitle = (values.title ?? []).join(" ").trim();
  const strap = { title: playTitle.toUpperCase(), scene: "" };
  // The pack's own pages are numbered apart from the sample pages, which keep the script's numbers.
  let own = 0;
  const furnish = (page: LayoutPage) => {
    const number = toRoman(++own);
    furnishPage(page, style, fonts, number, strap);
    return number;
  };

  const pages: LayoutPage[] = [];
  const pageNumbers: (string | undefined)[] = [];
  if (hasTitlePage) {
    pages.push(scriptLayout.pages[0]);
    pageNumbers.push(undefined);
  }
  for (const page of before) {
    pages.push(page);
    pageNumbers.push(furnish(page));
  }
  pages.push(...samples);
  pageNumbers.push(...sampleNumbers);
  for (const page of after) {
    pages.push(page);
    pageNumbers.push(furnish(page));
  }

  const layout: LayoutDocument = {
    width,
    height,
    title: playTitle ? `${playTitle}: submission pack` : "Submission pack",
    author: (values.author ?? []).join(" ").trim(),
    pages,
    placements: [],
    pageNumbers,
    ...(Object.keys(contents.images).length > 0 ? { images: contents.images } : {}),
  };
  return { layout, samples: samples.length, titlePage: hasTitlePage };
}
