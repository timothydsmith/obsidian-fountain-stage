/**
 * Reads the text of a PDF with the PDF.js that Obsidian ships (loadPdfJs),
 * as runs of positioned text. The font of each run says whether it's
 * italic or bold, from its name ("Palatino-Italic") or flags.
 */

import type { PdfPage, PdfRun } from "./model";

/** The parts of PDF.js used here. PDF.js has no types in Obsidian's API. */
interface PdfJs {
  getDocument(source: { data: Uint8Array; disableFontFace?: boolean; isEvalSupported?: boolean; verbosity?: number }): { promise: Promise<PdfDocument> };
}

interface PdfDocument {
  numPages: number;
  getPage(n: number): Promise<PdfJsPage>;
  destroy(): Promise<void>;
}

interface PdfJsPage {
  /** The page's box: left, bottom, right, top. */
  view: number[];
  getTextContent(): Promise<{ items: unknown[] }>;
  getOperatorList(): Promise<unknown>;
  commonObjs: { has(id: string): boolean; get(id: string): unknown };
}

interface TextItem {
  str: string;
  transform: number[];
  width: number;
  fontName: string;
}

interface FontInfo {
  name?: string;
  bold?: boolean;
  italic?: boolean;
}

function isTextItem(item: unknown): item is TextItem {
  return typeof item === "object" && item !== null && typeof (item as TextItem).str === "string" && Array.isArray((item as TextItem).transform);
}

/** Whether a font is italic or bold, from its flags or its name. */
function fontFace(page: PdfJsPage, id: string): { italic: boolean; bold: boolean } {
  const font = (page.commonObjs.has(id) ? page.commonObjs.get(id) : undefined) as FontInfo | undefined;
  // An embedded font's name has a tag first: "ABCDEF+Palatino-BoldItalic".
  const name = (font?.name ?? "").replace(/^[A-Z]{6}\+/, "");
  return {
    italic: font?.italic === true || /italic|oblique/i.test(name),
    bold: font?.bold === true || /bold|black|heavy|semibold|demi/i.test(name),
  };
}

/** The runs of text on each page of a PDF, in the PDF's own order. */
export async function readPdfText(pdfjs: PdfJs, data: ArrayBuffer): Promise<PdfPage[]> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data), disableFontFace: true, isEvalSupported: false, verbosity: 0 }).promise;
  try {
    const pages: PdfPage[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const [left, bottom, right, top] = page.view;
      const content = await page.getTextContent();
      // Fonts are only loaded, with their names, once the page's drawing is read.
      await page.getOperatorList();
      const faces = new Map<string, { italic: boolean; bold: boolean }>();
      const runs: PdfRun[] = [];
      for (const item of content.items) {
        if (!isTextItem(item) || !item.str.trim()) continue;
        const [a, b, c, d, e, f] = item.transform;
        const size = Math.hypot(c, d);
        // Rotated text, such as a watermark, isn't part of the script.
        if (size <= 0 || Math.abs(b) > 0.01 * size || Math.abs(c) > 0.01 * size || a <= 0) continue;
        let face = faces.get(item.fontName);
        if (!face) {
          face = fontFace(page, item.fontName);
          faces.set(item.fontName, face);
        }
        runs.push({ x: e - left, y: f - bottom, width: item.width, text: item.str, size, ...face });
      }
      pages.push({ width: right - left, height: top - bottom, runs });
    }
    return pages;
  } finally {
    await doc.destroy();
  }
}
