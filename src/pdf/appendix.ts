/**
 * Linked notes appended after the script: each note under its title, its
 * Markdown laid out in the script's font. The style's `appendix` group sets
 * the titles and whether each note starts a page.
 */

import { targetName } from "../fountain/links";
import { KeepWithNext, PAGE_BREAK, Spacer, TableRow, type Block, type Cell, type StoryItem } from "./blocks";
import { ChartBlock, type ChartMaker } from "./chartBlock";
import type { FontSet } from "./fonts";
import type { MdAlign, MdBlock, MdSpan } from "./markdown";
import type { ImageData, LayoutPage } from "./model";
import { Paragraph, paraStyle, type ParaStyle, type Span } from "./paragraph";
import type { PlayStyle, Rgb } from "./style";

/** A note to append: its title and its Markdown, embeds already filled in and pictures found. */
export interface AppendixNote {
  title: string;
  blocks: MdBlock[];
}

export interface Appendix {
  notes: AppendixNote[];
  /** Pictures by the `src` their image blocks have. */
  images: Record<string, ImageData>;
  /** Charts by name, drawn where a note has a `fountain-stage-chart` fence naming one. Only notes Fountain Stage writes, such as the report, have them. */
  charts?: Record<string, ChartMaker>;
}

/** The info string of a fenced block that stands for a chart. */
export const CHART_FENCE = "fountain-stage-chart";

const LINK_COLOR: Rgb = [0, 0, 1];
const MUTED: Rgb = [0.35, 0.35, 0.35];
const RULE_COLOR: Rgb = [0.6, 0.6, 0.6];
/** How far each level of a list or quote is indented. */
const INDENT = 18;
/** Heading sizes over the body size, for `#` to `######`. */
const HEADING_STEPS = [4, 3, 2, 1, 0, 0];
/** Space either side of a table cell's text, at the body size. */
const CELL_PADDING = 6;
/** How small a wide table's type may get, over the body size, and in points. */
const MIN_TABLE_SCALE = 0.75;
const MIN_TABLE_SIZE = 7;
/** How much of a squeezed table's width its longest words may take, so the columns that wrap have room to. */
const TIGHT_TABLE = 0.8;
/** Points added to a column's longest word, so measuring and wrapping never disagree over a hair. */
const WORD_SLACK = 1;
/** Points per pixel, taking pictures as 96 pixels to the inch. */
const POINTS_PER_PIXEL = 0.75;

/** A line across the text, for a Markdown rule or under a table's header. */
class RuleBlock implements Block {
  spaceBefore: number;
  spaceAfter: number;
  private width = 0;

  constructor(
    private readonly indent: number,
    private readonly height: number,
    space: number,
    /** How long the line is, if not across the text: under a table's header, the table's width. */
    private readonly length?: number,
  ) {
    this.spaceBefore = space;
    this.spaceAfter = space;
  }

  wrap(availWidth: number): number {
    this.width = Math.min(this.length ?? Infinity, availWidth - this.indent);
    return this.height;
  }

  split(): Block[] {
    return [];
  }

  draw(page: LayoutPage, x: number, y: number): void {
    page.rules.push({ x1: x + this.indent, x2: x + this.indent + this.width, y: y + this.height / 2, width: 0.5, color: RULE_COLOR });
  }
}

/** A picture, as wide as it asks to be (or its own size) but no wider than the text or taller than `maxHeight`. */
class ImageBlock implements Block {
  spaceBefore = 6;
  spaceAfter = 6;
  private w = 0;
  private h = 0;

  constructor(
    private readonly src: string,
    private readonly image: ImageData,
    private readonly indent: number,
    private readonly maxHeight: number,
    private readonly requested?: number,
  ) {}

  wrap(availWidth: number): number {
    const natural = (this.requested ?? this.image.width) * POINTS_PER_PIXEL;
    this.w = Math.max(1, Math.min(natural, availWidth - this.indent));
    this.h = (this.w * this.image.height) / this.image.width;
    if (this.h > this.maxHeight) {
      this.w *= this.maxHeight / this.h;
      this.h = this.maxHeight;
    }
    return this.h;
  }

  split(): Block[] {
    return [];
  }

  draw(page: LayoutPage, x: number, y: number): void {
    (page.images ??= []).push({ x: x + this.indent, y, width: this.w, height: this.h, src: this.src });
  }
}

const plainText = (spans: MdSpan[]) => spans.map((s) => s.text).join("");

/** Blocks to keep on the same page as the block after them. */
const keepers = new WeakSet<Block>();

/** Joins each block marked to keep with the next to it, so a heading never ends a page. */
function keepTogether(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (let i = blocks.length - 1; i >= 0; i--) {
    const block = blocks[i];
    if (keepers.has(block) && out.length > 0) out[0] = new KeepWithNext(block, out[0]);
    else out.unshift(block);
  }
  return out;
}
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

/** A table's columns measured at one size: each as wide as its widest cell, and as narrow as its longest word, padding included. */
interface ColumnWidths {
  size: number;
  natural: number[];
  least: number[];
}

class AppendixBuilder {
  private readonly size: number;
  private readonly leading: number;

  constructor(
    private readonly style: PlayStyle,
    private readonly fonts: FontSet,
    private readonly images: Record<string, ImageData>,
    /** The width blocks are laid out at. */
    private readonly width: number,
    private readonly maxHeight: number,
    private readonly charts: Record<string, ChartMaker>,
  ) {
    this.size = style.text.size;
    this.leading = style.text.leading;
  }

  private body(extra: Partial<ParaStyle> = {}): ParaStyle {
    return paraStyle({ face: "regular", size: this.size, leading: this.leading, ...extra });
  }

  private spans(md: MdSpan[], extra: Partial<Span> = {}): Span[] {
    return md.map((s) => {
      const span: Span = { text: s.text, bold: s.bold || extra.bold, italic: s.italic || extra.italic, color: extra.color };
      if (s.link) {
        span.link = s.link;
        span.color = LINK_COLOR;
        span.underline = true;
      }
      return span;
    });
  }

  title(text: string): Block {
    const { titleSize, titleBold, titleAlignment } = this.style.appendix;
    const style = paraStyle({
      face: titleBold ? "bold" : "regular",
      size: titleSize,
      leading: Math.max(this.leading, titleSize * 1.2),
      alignment: titleAlignment,
      spaceAfter: 12,
    });
    const block: Block = Paragraph.of([{ text }], style, this.fonts);
    // The running header shows no scene over the notes.
    block.marks = { scene: "" };
    return block;
  }

  /** Blocks for Markdown, `indent` in from the left. `color` tints the text, for quotes. */
  blocks(md: MdBlock[], indent: number, color?: Rgb, bullet?: { marker: string; at: number }): Block[] {
    const out: Block[] = [];
    md.forEach((block, i) => {
      // A list item's marker goes on its first paragraph.
      const marker = i === 0 ? bullet : undefined;
      // Headings, and a paragraph introducing a table or chart, stay with what follows.
      const start = out.length;
      const next = md[i + 1];
      const introduces = next?.kind === "table" || (next?.kind === "code" && next.lang === CHART_FENCE && this.charts[next.lines.join("").trim()] !== undefined);
      const keep = block.kind === "heading" || (block.kind === "paragraph" && introduces);
      switch (block.kind) {
        case "heading": {
          const size = this.size + HEADING_STEPS[block.level - 1];
          const style = this.body({ face: "bold", size, leading: Math.max(this.leading, size * 1.2), leftIndent: indent, spaceBefore: 12, spaceAfter: 6, color: color ?? [0, 0, 0] });
          out.push(Paragraph.of(this.spans(block.spans), style, this.fonts));
          break;
        }
        case "paragraph":
          block.lines.forEach((line, n) => {
            const last = n === block.lines.length - 1;
            const style = this.body({
              leftIndent: indent,
              color: color ?? [0, 0, 0],
              spaceAfter: last ? (bullet ? 2 : 6) : 0,
              bulletIndent: marker && n === 0 ? marker.at : 0,
            });
            out.push(Paragraph.of(this.spans(line), style, this.fonts, marker && n === 0 ? marker.marker : undefined));
          });
          break;
        case "list":
          for (const item of block.items) out.push(...this.blocks(item.blocks, indent + INDENT, color, { marker: item.marker, at: indent }));
          out.push(new Spacer(4, true));
          break;
        case "quote":
          if (block.title) out.push(Paragraph.of(this.spans(block.title, { bold: true }), this.body({ leftIndent: indent + INDENT, spaceAfter: 2, color: MUTED }), this.fonts));
          out.push(...this.blocks(block.blocks, indent + INDENT, MUTED));
          break;
        case "rule":
          out.push(new RuleBlock(indent, this.leading, 4));
          break;
        case "code": {
          const chart = block.lang === CHART_FENCE ? this.charts[block.lines.join("").trim()] : undefined;
          if (chart) {
            out.push(new ChartBlock(chart, this.fonts, this.size, indent));
            break;
          }
          block.lines.forEach((line, n) => {
            if (line.trim() === "") {
              out.push(new Spacer(this.leading));
              return;
            }
            const lead = /^\s*/.exec(line)![0].replace(/\t/g, "    ").length * this.fonts.width(" ", "regular", this.size);
            const style = this.body({ leftIndent: indent + INDENT / 2 + lead, color: MUTED, spaceAfter: n === block.lines.length - 1 ? 6 : 0 });
            out.push(Paragraph.of([{ text: line.trim() }], style, this.fonts));
          });
          break;
        }
        case "table":
          out.push(...this.table(block.align, block.header, block.rows, indent));
          break;
        case "image": {
          const image = block.src ? this.images[block.src] : undefined;
          if (image && block.src) out.push(new ImageBlock(block.src, image, indent, this.maxHeight, block.width));
          else out.push(this.missing(block.alt || targetName(block.target), indent));
          break;
        }
        case "embed":
          out.push(this.missing(targetName(block.target), indent));
          break;
      }
      if (keep && out.length > start) keepers.add(out[out.length - 1]);
    });
    return keepTogether(out);
  }

  /** A stand-in for a picture or note that couldn't be included. */
  private missing(name: string, indent: number): Paragraph {
    return Paragraph.of([{ text: `[${name}]`, italic: true }], this.body({ leftIndent: indent, color: MUTED, spaceAfter: 6 }), this.fonts);
  }

  private measure(columns: MdSpan[][][], size: number): ColumnWidths {
    const padding = 2 * CELL_PADDING * (size / this.size) + WORD_SLACK;
    const widths = (column: MdSpan[][], part: (text: string) => string[]) =>
      Math.max(0, ...column.flatMap((cell, n) => part(this.fonts.clean(plainText(cell))).map((t) => this.fonts.width(t, n === 0 ? "bold" : "regular", size)))) + padding;
    return {
      size,
      natural: columns.map((column) => widths(column, (text) => [text])),
      least: columns.map((column) => widths(column, (text) => text.split(/\s+/))),
    };
  }

  /**
   * A table, its columns as wide as their widest cell, or squeezed toward
   * their longest word if that's too wide. A table too wide even so is set
   * smaller, down to a floor, and then split into tables of the columns
   * that fit, each starting with the first column.
   */
  private table(align: MdAlign[], header: MdSpan[][], rows: MdSpan[][][], indent: number): Block[] {
    const room = this.width - indent;
    const columns = align.map((_, c) => [header[c] ?? [], ...rows.map((r) => r[c] ?? [])]);
    const floor = Math.max(MIN_TABLE_SIZE, this.size * MIN_TABLE_SCALE);
    const tooWide = ({ natural, least }: ColumnWidths) => sum(least) > room || (sum(natural) > room && sum(least) > room * TIGHT_TABLE);
    let fit = this.measure(columns, this.size);
    while (tooWide(fit) && fit.size > floor) fit = this.measure(columns, Math.max(floor, fit.size - 0.5));

    const groups: number[][] = [[]];
    columns.forEach((_, c) => {
      const group = groups[groups.length - 1];
      if (c > 0 && group.length > 1 && sum([...group, c].map((i) => fit.least[i])) > room) groups.push([0, c]);
      else group.push(c);
    });
    return groups.flatMap((group) => this.tableOf(group, fit, align, header, rows, indent));
  }

  private tableOf(columns: number[], fit: ColumnWidths, align: MdAlign[], header: MdSpan[][], rows: MdSpan[][][], indent: number): Block[] {
    const room = this.width - indent;
    const natural = columns.map((c) => fit.natural[c]);
    const least = columns.map((c) => fit.least[c]);
    const spare = room - sum(least);
    const widths =
      sum(natural) <= room
        ? natural
        : spare <= 0
          ? least.map((w) => (w * room) / sum(least))
          : least.map((w, i) => w + ((natural[i] - w) * spare) / (sum(natural) - sum(least)));
    const { size } = fit;
    const padding = CELL_PADDING * (size / this.size);
    const leading = this.leading * (size / this.size);
    const row = (cells: MdSpan[][], bold: boolean) => {
      const content: Cell[] = indent > 0 ? [{ content: Paragraph.of([], this.body(), this.fonts), width: indent, paddingLeft: 0 }] : [];
      columns.forEach((c, i) => {
        const style = this.body({ size, leading, alignment: align[c], rightIndent: padding });
        content.push({ content: Paragraph.of(this.spans(cells[c] ?? [], { bold }), style, this.fonts), width: widths[i], paddingLeft: padding });
      });
      return new TableRow(content, 4 * (size / this.size));
    };
    const out: Block[] = [row(header, true), new RuleBlock(indent, 4, 0, sum(widths))];
    // The header stays with the first row.
    keepers.add(out[0]);
    keepers.add(out[1]);
    for (const r of rows) out.push(row(r, false));
    out[out.length - 1].spaceAfter = 8;
    out[0].spaceBefore = 6;
    return out;
  }
}

/**
 * The appendix as blocks to flow after the script: each note under its
 * title, on a page of its own if the style says so. `width` is the text
 * frame's width, and pictures are kept below `maxHeight`.
 */
export function appendixStory(appendix: Appendix, style: PlayStyle, fonts: FontSet, width: number, maxHeight: number): StoryItem[] {
  const builder = new AppendixBuilder(style, fonts, appendix.images, width, maxHeight, appendix.charts ?? {});
  const story: StoryItem[] = [];
  appendix.notes.forEach((note, i) => {
    if (i > 0) {
      if (style.appendix.pagePerNote) story.push(PAGE_BREAK);
      else story.push(new Spacer(2 * style.text.leading, true));
    }
    const [first, ...rest] = builder.blocks(note.blocks, 0);
    const title = builder.title(note.title);
    story.push(...(first ? [new KeepWithNext(title, first), ...rest] : [title]));
  });
  return story;
}
