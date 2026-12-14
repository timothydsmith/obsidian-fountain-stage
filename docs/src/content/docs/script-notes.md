---
title: "Script notes"
description: "Every note in the script, by scene, ticked off as you resolve them."
---

Notes are Fountain's double brackets, `[[like this]]`, anywhere in the script: on a line of their own, in a stage direction or in dialogue. They never print, unless you export with **Include notes** (see [Exporting](../export/)), and reading view hides them.

**Show script notes**, from the command palette or a script's **More options** menu, opens a tab beside the script listing every note in it, under the scene it's in. It follows the script you're in and updates as you write. Click a note, or a scene, to go to it.

Links to notes (`[[>…]]`), runtime targets (`[[target: 2 min]]`) and alternate lines (`[[alt: …]]`) aren't listed, since they do other jobs. Nor are notes in the boneyard.

## Prefixes

A word and a colon at the start of a note is its prefix: `[[TODO: tighten this]]`, `[[Q: who's at the door?]]`, `[[CUT: the whole speech?]]`. Use whichever words suit you. The tab shows each note's prefix beside it, and **Show** picks which notes to list: all of them, those with one prefix, or those without a prefix.

## Ticking notes off

Tick a note when it's resolved. The tab writes it into the script, so the note stays plain Fountain and other apps can read it:

| The note | Ticked off |
| --- | --- |
| `[[TODO: tighten this]]` | `[[DONE: tighten this]]` |
| `[[Q: who's at the door?]]` | `[[DONE Q: who's at the door?]]` |
| `[[a note with no prefix]]` | `[[DONE: a note with no prefix]]` |

Unticking puts DONE back to TODO, or takes it off another prefix, so `[[DONE Q: …]]` is `[[Q: …]]` again. A note that's DONE on its own is listed under TODO. You can also write DONE yourself; the tab reads it the same way.

Done notes are hidden until you turn on **Show done**, when they're struck through. A note you tick stays in the list, struck through, until you change what's shown, so the list doesn't move under the pointer. Each tick is one step to undo in the script, and isn't counted as writing in the [writing log](../writing-log/). A frozen draft's notes can't be ticked until you unfreeze it.
