/**
 * Documents made from a script that can be saved more than one way: as a
 * PDF in the script's house style, as CSV files or as a note. Each has one
 * Export command, whose dialog asks how and remembers the answer for that
 * document.
 */

export type DocumentKind = "report" | "casting" | "synopsis";
export type DocumentFormat = "pdf" | "csv" | "note";

/** Each document's name, as its command and dialog give it, and the formats it comes in, the first being the default. */
export const DOCUMENTS: Record<DocumentKind, { name: string; formats: readonly DocumentFormat[] }> = {
  report: { name: "script report", formats: ["pdf", "csv", "note"] },
  casting: { name: "casting breakdown", formats: ["pdf", "note"] },
  synopsis: { name: "synopsis", formats: ["pdf", "note"] },
};

/** How the dialog names each format, and what it says about it. */
export const FORMATS: Record<DocumentFormat, { name: string; desc: string }> = {
  pdf: { name: "PDF", desc: "In the script's house style, saved beside it." },
  csv: { name: "CSV", desc: "A file for each of its tables, saved beside the script, for a spreadsheet." },
  note: { name: "Note", desc: "A note beside the script, to edit, add to and link to." },
};

/** The format each document was last exported in. */
export type DocumentFormats = Record<DocumentKind, DocumentFormat>;

export const DEFAULT_DOCUMENT_FORMATS: DocumentFormats = { report: "pdf", casting: "pdf", synopsis: "pdf" };

/** Formats as saved, with the default for any that's missing or one its document doesn't come in. */
export function readDocumentFormats(saved: unknown): DocumentFormats {
  const s = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  const formats = { ...DEFAULT_DOCUMENT_FORMATS };
  for (const kind of Object.keys(DOCUMENTS) as DocumentKind[]) {
    const format = s[kind];
    if (DOCUMENTS[kind].formats.some((f) => f === format)) formats[kind] = format as DocumentFormat;
  }
  return formats;
}
