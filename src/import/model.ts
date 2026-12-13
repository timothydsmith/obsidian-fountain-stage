/**
 * Text read from a PDF, as runs of positioned text: what PDF import works
 * from. Reading the PDF (pdfText.ts) is apart from making a script of it
 * (fromPdf.ts), so the conversion can be tested without a PDF.
 * Coordinates are PDF points with the origin at the bottom left of the page.
 */

export interface PdfRun {
  /** Left end of the baseline. */
  x: number;
  y: number;
  width: number;
  text: string;
  /** Font size in points. */
  size: number;
  italic: boolean;
  bold: boolean;
}

export interface PdfPage {
  width: number;
  height: number;
  runs: PdfRun[];
}
