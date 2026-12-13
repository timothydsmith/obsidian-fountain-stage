import { describe, expect, it } from "vitest";
import { buildOutline } from "../src/fountain/outline";
import { parseFountain } from "../src/fountain/parser";
import { buildReport } from "../src/fountain/report";
import { buildStoryOutline, type OutlineBy } from "../src/fountain/storyOutline";
import { synopsisMarkdown } from "../src/fountain/synopsis";

const source = [
  "Title: A Play",
  "",
  "# Setup",
  "= Anna's world before the letter.",
  "",
  ".ACT ONE",
  "= The letter arrives.",
  "",
  ".SCENE ONE - THE KITCHEN",
  "= Anna finds the letter.",
  "",
  "## Opening",
  "= Tom comes in late.",
  "",
  "ANNA",
  "Hello.",
  "",
  "## The letter",
  "",
  "ANNA",
  "What's this?",
  "",
  ".SCENE TWO - THE GARDEN",
  "",
  "TOM",
  "Nothing.",
  "",
  "# Fallout",
  "",
  ".ACT TWO",
  "",
  ".SCENE ONE - THE HALL",
  "= Anna leaves.",
  "",
  "ANNA",
  "Goodbye.",
].join("\n");

const synopsis = (by: OutlineBy) => {
  const script = parseFountain(source);
  const scenes = buildReport(script, buildOutline(source), { wordsPerMinute: 60 }).scenes;
  return synopsisMarkdown(buildStoryOutline(source, by), scenes, { title: "A Play", date: "13 December 2026", by });
};

describe("synopsisMarkdown", () => {
  it("gathers the synopses by act, scene by scene, with action beats under each scene", () => {
    expect(synopsis("act")).toBe(
      [
        "# A Play: synopsis",
        "",
        "Made 13 December 2026. 3 scenes, 2 with a synopsis, by act.",
        "",
        "## ACT ONE",
        "",
        "The letter arrives.",
        "",
        "### 1. SCENE ONE - THE KITCHEN",
        "",
        "Anna finds the letter.",
        "",
        "- **Opening:** Tom comes in late.",
        "- **The letter**",
        "",
        "### 2. SCENE TWO - THE GARDEN",
        "",
        "*No synopsis yet.*",
        "",
        "## ACT TWO",
        "",
        "### 3. SCENE ONE - THE HALL",
        "",
        "Anna leaves.",
        "",
      ].join("\n"),
    );
  });

  it("gathers them by story beat, marking where each act falls", () => {
    const md = synopsis("beat");
    expect(md).toContain("Made 13 December 2026. 3 scenes, 2 with a synopsis, by story beat.");
    expect(md).toContain("## Setup\n\nAnna's world before the letter.\n\n*ACT ONE*\n\n### 1. SCENE ONE - THE KITCHEN");
    expect(md).toContain("## Fallout\n\n*ACT TWO*\n\n### 3. SCENE ONE - THE HALL");
  });

  it("says when there are no scenes yet", () => {
    const md = synopsisMarkdown([], [], { title: "X", date: "today", by: "act" });
    expect(md).toBe("# X: synopsis\n\nMade today. There are no scene headings yet.\n");
  });
});
