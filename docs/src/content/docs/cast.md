---
title: "Cast"
description: "Renaming and merging characters, who's on stage, the smallest cast, the cast list and scene breakdown, and the casting breakdown."
---

## Renaming a character

**Rename character**, from the command palette or a script's **More options** menu, renames a character throughout the script: its cues, its Characters list entry, and its name in stage directions, headings, notes and dialogue. Each is written in the case the old name was, so MARGARET becomes JANE and Margaret's becomes Jane's. A name all in lower case is left alone, so renaming WILL doesn't touch "will". The character is the one at the cursor, or one you choose. Before anything changes you see how many places of each kind will change, and where, and can leave any kind out. It's one step to undo.

## Who's on stage

Fountain Stage works out who's on stage from the stage directions, and shows it in the status bar for the cursor's line ("On stage: ANNA, TOM"). On a phone, which has no status bar, **Show who's on stage** says who's on at the cursor and who comes on or leaves next.

- **Entrances** are phrases such as "ANNA enters", "Enter TOM", "MRS PIKE comes in", "He returns", "She appears in the doorway" and "(entering)" in a speech.
- **Exits** are phrases such as "ANNA exits", "Exit TOM", "They both go out", "She leaves the room", "Exeunt" and "(going)" in a speech, which takes them off when the speech ends.
- **"He", "she" and "they"** mean whoever was last the subject of a stage direction or last spoke. Fountain Stage learns which characters are "he" and which "she" from the stage directions ("ALEX picks up his bag"), where the script makes it clear. "They" is the characters last named together, or everyone on stage, as "Exeunt" is.
- Whoever the scene's **opening stage direction** names is on from the start ("ANNA is at the table").
- Someone who **speaks without coming on** is taken to have been on from the start of the scene, since most scripts don't write every entrance. Speaking off, with (O.S.), (V.O.), (OFF) or (offstage) after the name, doesn't put them on.
- Each scene starts with the stage empty.

It reads "ANNA leaves the letter", "TOM turns to leave" and "She doesn't go out" as no exit at all. Where it gets one wrong, the Entrances and exits check will usually point there, and you can dismiss the finding.

## Merging characters

**Merge characters**, from the command palette or a script's **More options** menu, folds one character into another: choose the one to merge (the one at the cursor, if there is one), then the one to merge it into. It's a rename to the other character's name, with the same choice of places to change, and it first tells you the scenes they're both in, since those need rewriting by hand. It's one step to undo.

## The smallest cast

The report's **Smallest cast** finds the fewest actors who can play every part, where no actor plays two characters who are ever in a scene together (as the report's Doubling has it). It's often more than the biggest scene's cast, when characters share scenes in a ring. It also gives one way to share the parts out, with the small parts doubled before the big ones. Type a cast size in the box to see whether that many actors can play it, and if not, which scenes have more characters than actors. Fountain Stage remembers the size, and a saved report includes it.

## Cast list and scene breakdown

**Write cast list and scene breakdown**, from the command palette or a script's **More options** menu, writes both from the script:

- **Characters:** whoever speaks but isn't in the list is added at the end of it. Entries already there keep their descriptions, and notes in the list (such as who doubles whom) stay. Names in the list the script never uses are left in, and you're told which.
- **Scene Breakdown:** every scene heading, numbered, under its act. An entry that starts with the scene's title keeps what follows it ("3. The Kitchen, the next morning"), and an entry that names no scene keeps your own words for the scene with its number. Notes in the section stay.

Each goes where the script already has it, as a title-page key or a section such as `***Characters***`. A script with neither gets sections just before the play starts. Run it again whenever the script changes; it only changes what's out of date, and it's one step to undo.

## Casting breakdown

**Save casting breakdown as note**, from the command palette or a script's **More options** menu, writes a casting breakdown to send to a director or casting agent, as a note beside the script (`Script - Casting breakdown.md`), replacing an earlier one. **Export casting breakdown to PDF** saves it as `Script - Casting breakdown.pdf` instead, in the script's house style, as the report's PDF is.

It gives each character in the Characters list's order, then anyone else who speaks or is named in a stage direction, with:

- their description from the Characters list, or a note that they aren't in it;
- the size of the part: speeches, words, share of the dialogue and time speaking;
- their scenes, by number, with a table of the scenes' names at the end;
- who they could double with, and which actor plays them in the smallest cast.

Lines in the Characters list that aren't characters, such as "KARIM and DR ABEL are played by the same actor.", come first, under Notes. Characters can be listed one to a line or all on one (`Characters: ANNA, TOM, MRS PIKE`).

## Character journey

**Show character journey**, from the command palette or a script's **More options** menu, opens a tab beside the script that follows one character through it: the writer's version of sides. Run it with the cursor in a speech to follow whoever is speaking; otherwise pick a character from the list at the top of the tab, which remembers your pick for each script. The tab follows the script you're in and updates as you write.

- **A summary:** how often they speak, how many words, their share of the dialogue, and the scenes they're in, first to last.
- **Act by act** (or **Scene by scene** in a play without acts): a column for each act or scene, as tall as their share of the words spoken in it, with a mark under each one they're in, so a scene where they're on but silent shows. Hover for the figures, and click to go there.
- **Scenes:** each scene they're in, with their speeches and words there. Click a scene to go to it.
- **Lines:** every speech they have, in order, under the scene it's in, with its parentheticals. Click a speech to go to it in the script.
