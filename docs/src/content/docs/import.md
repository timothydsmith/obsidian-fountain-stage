---
title: "Importing a PDF"
description: "Making a Fountain script of a play's PDF, from Word, Final Draft or another plugin."
---

**Import PDF as script** makes a Fountain script of a play's PDF, so a play written elsewhere can be rewritten here. Put the PDF in your vault, then run the command from the command palette: it imports the PDF that's open, or asks which PDF in the vault to import. A PDF's right-click menu in the file explorer has it too, as **Import as script**.

The script goes beside the PDF, with the same name (`The Garden.pdf` becomes `The Garden.fountain`), and opens. If there's a script of that name already, the new one is numbered (`The Garden 1.fountain`), so nothing is overwritten. The PDF is left as it was. A PDF in the [drafts folder](../drafts/) is the exception: its script goes where Obsidian puts new notes, since a script in the drafts folder would be a frozen draft.

## What it reads

A PDF says only where each line is printed, not what it is, so Fountain Stage works out the script's layout from the script itself. It finds where character names go, and what's a speech and what's a stage direction, in the usual ways plays are printed:

- names centred over their speeches, as in Modern Play Format and the Samuel French style;
- names at the margin with the speech beside them, as in the APT style (`ANNA:` or `ANNA` in a column of names);
- names run in with the speech, `ANNA. I planted these when you were born.`;
- names over speeches in screenplay style, with `(MORE)` and `(CONT'D)` where a speech goes over a page.

From there, it reads:

- **The title page**, when the first page looks like one: the title, the credit and author ("by Jane Doe"), contact details at the bottom left and a date or draft at the bottom right. Other lines go in the title page's notes.
- **A cast list, setting and time, and scene breakdown**, under headings such as `CHARACTERS`, `CAST OF CHARACTERS`, `SETTING` or `SCENE BREAKDOWN` before the play starts. These become the title page's `Characters:`, `Setting:`, `Time:` and `Scene Breakdown:` entries, which print on pages of their own.
- **Act and scene titles** ("ACT ONE", "Scene 2", "Prologue") as scene headings, and screenplay headings (`INT. KITCHEN - DAY`) as they are.
- **Speeches**, with parentheticals such as `(quietly)` on lines of their own. Character extensions such as `(V.O.)` stay with the name.
- **Centred text**, transitions such as `LIGHTS SHIFT TO:`, and everything else as action.

It leaves out page numbers, running headers and footers, `(MORE)` and `(CONTINUED)`, watermarks, and revision asterisks in the margin.

Lines that were wrapped to fit the page are joined back up, so each paragraph and speech is one line in the script. Lines broken on purpose, such as verse or a song, stay broken.

Italics, bold and underlining aren't brought over, so add emphasis back where you want it.

## Checking the result

Some of a layout is a guess: a name in capitals that's said only once might be a character's, or a stage direction in capitals. When it guessed anything, the notice says how many parts were a guess, so read the script against the PDF. The [script outline](../outline-and-report/) and the [checks](../checks/) help: a name written two ways often points to a line read wrongly.

A PDF made from scanned pages has no text in it, only pictures of pages, so there's nothing to import. Run it through text recognition (OCR) first. A PDF protected by a password can't be imported either.
