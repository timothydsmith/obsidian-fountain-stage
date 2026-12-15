import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT_FORMATS, DOCUMENTS, readDocumentFormats } from "../src/fountain/documents";

describe("document formats", () => {
  it("start as PDF for every document", () => {
    expect(readDocumentFormats(undefined)).toEqual({ report: "pdf", casting: "pdf", synopsis: "pdf" });
  });

  it("keep the format each document was last exported in", () => {
    expect(readDocumentFormats({ report: "csv", casting: "note", synopsis: "note" })).toEqual({ report: "csv", casting: "note", synopsis: "note" });
  });

  it("fall back to PDF for a format the document doesn't come in, or isn't one", () => {
    expect(readDocumentFormats({ report: "docx", casting: "csv", synopsis: 3 })).toEqual(DEFAULT_DOCUMENT_FORMATS);
  });

  it("give each document its default format first", () => {
    for (const { formats } of Object.values(DOCUMENTS)) expect(formats[0]).toBe("pdf");
    expect(DOCUMENTS.report.formats).toContain("csv");
    expect(DOCUMENTS.casting.formats).not.toContain("csv");
  });

  it("keep the rest when one is missing", () => {
    expect(readDocumentFormats({ synopsis: "note" })).toEqual({ report: "pdf", casting: "pdf", synopsis: "note" });
  });
});
