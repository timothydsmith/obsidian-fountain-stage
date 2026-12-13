---
title: "Outline and report"
description: "The script outline in the sidebar, and the script report."
---

## Script outline

Fountain Stage has a script outline of its own in the sidebar, since Obsidian's outline only reads notes. It shows the script **by act** (acts, then scenes, then action beats) or **by beat** (story beats, then scenes, then action beats), with any synopsis (`= …`) under its heading and how long each runs. Click one to go there, or drag a scene or beat to move it. On a phone, or anywhere, right-click a scene or press and hold it for **Move scene up** and **Move scene down**. The part you're in is highlighted, and the outline updates as you type. It opens in the right sidebar the first time you open a script in the vault (on a phone, it's added to the right sidebar without opening it). If you close it, bring it back with **Show script outline**. See [Story outline](../story-outline/) for planning a play in it.

## Script report

**Show script report** opens a report on the script in a tab beside it. It follows the script you're in and updates as you write. Click a character or scene to go there.

- **Totals:** pages, runtime, silence (the pauses the script asks for, added up), words spoken, speeches, acts, scenes, characters and the smallest cast.
- **Characters:** each one's speeches, words, share of the dialogue, time speaking, number of scenes, and first and last scene.
- **Scenes:** each one's act, pages, runtime, silence, speeches, words and characters. Scenes are scene headings, and acts with no scenes in them. Sections never make a scene. Text before the first scene is a scene of its own.
- **Interval:** where an interval would split the play most evenly. It names the scene break nearest halfway by runtime, and compares the two halves it makes: runtime, scenes, words spoken and characters, and who's in only one half. In a play with acts, it gives the act break nearest halfway too, when that's a different break, since that's where an interval usually goes.
- **Settings:** each setting, with its scenes and runtime, and the number of set changes. When the play goes back to a setting, it also lists each stretch in one setting before a change. A setting comes from the scene heading: after the scene's number, as in `SCENE TWO - THE GARDEN`, or in an `INT.` or `EXT.` heading without its time of day (`INT. KITCHEN - NIGHT` is the kitchen). A scene whose heading names no setting is taken to be where the scene before it was, since a play often names a setting only when it changes. Settings written two ways, `The Garden` and `THE GARDEN`, are the same.
- **Pacing:** how the play's time is spent. A chart has a column for each scene, as wide as it runs, split into the share that's dialogue (below) and the share that's stage directions (above), and under it a row for each character, marked where they're on stage, going by the entrances and exits (see [Cast](../cast/#whos-on-stage)). Hover over a column or a mark to see what it is, and click to go there. Tables below give the same figures: each scene's split, and each character's time on stage. The split goes by the words, with stage directions taking half the time of dialogue and the pauses they ask for, as the runtime by words does; with a runtime by pages, each scene's length comes from the pages.
- **Who's in each scene:** a chart of characters against scenes. A character is in a scene if they speak there or are named in a stage direction or parenthetical.
- **Doubling:** characters who never share a scene, so one actor could play both.
- **Smallest cast:** the fewest actors who can play every part, and one way to share the parts out. Type a cast size to see whether it can play the script, and which scenes have too many characters for it.

The buttons at the top of the report save it beside the script, replacing earlier copies:

- **Save as a note** (**Save script report as note**): a Markdown note, `Script - Report.md`.
- **Export to CSV** (**Export script report to CSV**): its tables as spreadsheet files, one per table. `Script - Scenes.csv` has a row for each scene, with its setting and its split between dialogue and stage directions; `Script - Characters.csv` a row for each character, with their time on stage; and `Script - Doubling.csv` each character's actor in the smallest cast and who else they could play. Runtimes are written as hours, minutes and seconds (`0:03:07`), which spreadsheets read as durations. Obsidian doesn't list CSV files unless **Detect all file extensions** is on in its Files and links settings.
- **Export to PDF** (**Export script report to PDF**): `Script - Report.pdf`, in the script's house style: the style its `Style:` key names, or else the one you last exported in. The report is set in the style's font, with its page numbers and running header. Charts are drawn as they are in the tab, in the style's font and print colours. Wide tables are set smaller, and a table too wide even so is split, each part starting with its first column.
