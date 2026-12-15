import { describe, expect, it } from "vitest";
import { actMatcher } from "../src/fountain/acts";
import { cueScriptSource, lastWords } from "../src/fountain/cueScript";
import { parseFountain } from "../src/fountain/parser";

const isAct = actMatcher();

const script = `Title: Still
Author: T. David Wright

.ACT ONE

INT. KITCHEN - NIGHT

ALEX enters with a bag and drops it by the door.

ALEX
(quietly)
Where's the *toothpaste*?

SAM (V.O.)
In the bag by the front door.

ALEX
Which one?

SAM
The blue one.

INT. GARDEN - DAY

SAM waters the plants.

SAM
They're dying.

.ACT TWO

INT. KITCHEN - LATER

SAM
Still looking?

ALEX ^
Still looking.
`;

describe("lastWords", () => {
  it("keeps the last words, with an ellipsis when there were more", () => {
    expect(lastWords("In the bag by the front door.", 4)).toBe("…by the front door.");
    expect(lastWords("The blue one.", 4)).toBe("The blue one.");
    expect(lastWords("Where's the *toothpaste*?", 2)).toBe("…the toothpaste?");
  });
});

describe("cueScriptSource", () => {
  const alex = cueScriptSource(script, ["ALEX"], 4, isAct);

  it("keeps the title page, and each of their speeches as written", () => {
    expect(alex.startsWith("Title: Still\nAuthor: T. David Wright\n\n")).toBe(true);
    expect(alex).toContain("ALEX\n(quietly)\nWhere's the *toothpaste*?");
    expect(alex).toContain("ALEX\nWhich one?");
  });

  it("puts the cue before each speech: who says it and their last words, or a stage direction's", () => {
    expect(alex).toContain("!…it by the door.\n\nALEX\n(quietly)");
    expect(alex).toContain("!SAM: …by the front door.\n\nALEX\nWhich one?");
    expect(alex).toContain("!SAM: Still looking?\n\nALEX\nStill looking.");
  });

  it("keeps the headings of the acts and scenes they speak in, and leaves out the rest", () => {
    expect(alex).toContain(".ACT ONE\n\nINT. KITCHEN - NIGHT\n\n!");
    expect(alex).not.toContain("GARDEN");
    expect(alex).toContain(".ACT TWO\n\nINT. KITCHEN - LATER\n\n!SAM");
  });

  it("prints one half of a dual dialogue pair on its own", () => {
    expect(alex).not.toContain("^");
  });

  it("leaves out other characters' lines and the stage directions", () => {
    expect(alex).not.toContain("The blue one.");
    expect(alex).not.toContain("waters the plants");
  });

  it("parses back into the same speeches, with each cue as a direction", () => {
    const types = parseFountain(alex).elements.map((e) => e.type);
    expect(types.filter((t) => t === "character")).toHaveLength(3);
    expect(types.filter((t) => t === "action")).toHaveLength(3);
    expect(types.filter((t) => t === "dialogue")).toHaveLength(3);
  });

  it("gives no cue between two of an actor's characters, for one who doubles", () => {
    const both = cueScriptSource(script, ["ALEX", "SAM"], 4, isAct);
    expect(both).toContain("ALEX\nWhich one?\n\nSAM\nThe blue one.");
    expect(both).toContain("!SAM waters the plants.\n\nSAM\nThey're dying.");
  });

  it("starts a scene's first speech with no cue when nothing comes before it", () => {
    const sam = cueScriptSource(script, ["SAM"], 4, isAct);
    expect(sam).toContain("INT. KITCHEN - LATER\n\nSAM\nStill looking?");
  });
});
