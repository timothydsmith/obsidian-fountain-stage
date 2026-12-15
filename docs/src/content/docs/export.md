---
title: "Exporting to PDF"
description: "Exporting a script to PDF: the export dialog, house styles, the Style key, and sides and cue scripts for actors."
---

Run **Export to PDF** from the command palette, a script's file menu, or the button at the top of an open script. A dialog asks for:

- **Style:** the house style. Page size and margins are part of the style: Modern Play Format and Samuel French are US Letter, APT is A4. For another size, make a style of your own (below) with `"page": { "size": "A4" }`.
- **Watermark:** text printed faintly and diagonally across every page, such as DRAFT or a theatre's name. Leave it blank for none.
- **Include notes:** prints `[[notes]]` in grey italics in square brackets, where they're written. A note on a line of its own prints as a line of its own. A link to a note prints as its display text (or the note's name), without brackets.
- **Include synopses:** prints `= synopsis` lines in grey italics, where they're written.
- **Append linked notes:** adds the notes the script links to after it. Shown only for a script with links. See [Linked notes](../linked-notes/).

The dialog remembers your choices for next time. The PDF is saved next to the script with the same name, replacing any earlier export, and opens in a new tab.

To give a script a style, add a `Style:` line to its title page. It's never printed. Nor is a `Framework:` line, which names the framework the beat map marks.

```
Title: The Last Rehearsal
Author: Tim
Style: apt
```

The dialog then starts in that style. Without one, it starts in the style you used last.

To change a style, or make one of your own, see [Styles of your own](../styles/). To print in your own fonts, see [Fonts](../fonts/).

## Sides

**Export sides to PDF**, from the command palette with a script open, makes an actor's copy of the script, in one of two forms: a **side** or a **cue script**. Tick the characters they play: more than one for an actor who doubles. What you picked is picked again next time, while Obsidian is open.

A side is the whole script, laid out as Export to PDF lays it out in the script's house style, with a light grey band behind every line of their speeches, like a highlighter that still shows when photocopied, and their character cues in bold. The band is drawn behind the text, so the pages, and the page numbers, match everyone else's copy. It's saved next to the script as `Still - Sides - Alex.pdf` (`Still - Sides - Alex and Sam.pdf` for two characters), replacing an earlier one, and opens in a new tab.

A style of your own can change the band's shade with `sides.band`.

A cue script is only their speeches, as they're written, each after its cue: the last few words of whatever comes before it, with who says them (`SAM: …in the bag.`), or of a stage direction. **Cue words** sets how many words, four to start with. A speech that follows straight on from one of theirs, such as one character of an actor who doubles answering another, has no cue. The act and scene headings of the acts and scenes they speak in stay, so they know where they are, and the rest of the script is left out. It's laid out in the script's house style and saved as `Still - Cue script - Alex.pdf`.
