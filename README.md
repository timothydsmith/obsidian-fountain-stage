# Fountain Stage

An [Obsidian](https://obsidian.md) plugin for writing scripts in [Fountain](https://fountain.io/syntax/), with formatting as you type, line numbers, and export to stage-play PDFs in a choice of house styles.

It's in Obsidian's [community plugin directory](https://community.obsidian.md/plugins/fountain-stage): see [Install](#install).

The full documentation is at **[timothydsmith.github.io/obsidian-fountain-stage](https://timothydsmith.github.io/obsidian-fountain-stage/)**.

Line numbers and line width follow Obsidian's own **Settings → Editor → Show line number** and **Readable line length**, so scripts and notes match.

## Features

- **Set up play** makes the folders Fountain Stage uses and, in a vault with no scripts, a first script. See [Setting up](#setting-up).
- **New script**, from the command palette or the ribbon, makes an untitled script where Obsidian puts new notes, and opens it.
- **Import PDF as script** makes a Fountain script of a play's PDF. See [Importing a PDF](#importing-a-pdf).
- Formatting as you type, following the Fountain spec.
- Line numbers for every line of the file, shown in the editor when Obsidian's **Show line number** setting is on.
- Live Preview, source mode and reading view, as for notes. Scripts open in the mode set by Obsidian's **Default view for new tabs** and **Default editing mode** settings. Switch with the button at the top of a script, its **More options** menu, the same hotkeys as notes (Ctrl/Cmd+E for reading view), or **Toggle reading view** and **Toggle source mode** in the command palette.
  - **Live Preview** formats the script as you type, with the markup shown faintly.
  - **Source mode** is the plain text, unformatted.
  - **Reading view** shows the formatted script without its markup, sections, notes, synopses or boneyard, and can't be edited. Links to notes show as links.
- Acts, scenes and sections follow the Fountain spec:
  - **Acts** are scene headings such as `.ACT ONE`. Which headings count as acts is set by the style (`act.pattern`; by default, those starting with "Act"), and so is whether each act starts a new page.
  - **Scenes** are scene headings: `INT.` and `EXT.` headings, or any line forced with a full stop, such as `.SCENE TWO` or `.A STUDENT SUPPORT OFFICE`.
  - **Sections** (`#`, `##` and deeper) are structure only. They never print, reading view hides them, and the editor shows them faintly. Use them to group scenes in the outline, for example by story beat.
  - Other printed titles come from centred text (`> INTERVAL <`) and `===` page breaks.
- Character names complete as you type. Type two capital letters in a row anywhere in a line, in a cue or a stage direction, and Fountain Stage offers the names that start that way: from the script's cues (most lines first) and its Characters list. Enter or Tab picks one; Escape closes the list. Names of several words work too (`MRS SM` offers MRS SMITH).
- Tab sets what a line is:
  - On an empty line after a blank line, where you'd start a stage direction, Tab lists the script's character names. Type to narrow the list, then Tab or Enter to pick a name.
  - On a line of text, Tab changes it from action to character to scene heading to transition and back to action, and Shift+Tab goes the other way. The line is changed from how it was before your first Tab, so going round gives it back, and a forcing mark (`!`, `@`, `.`, `>`) is only added where the text needs it.
  - In a speech, Tab switches a line between dialogue and parenthetical, and on an empty line under a cue or dialogue, starts a parenthetical.
  - **Change to next line type** and **Change to previous line type** do the same, for the mobile toolbar.
- **Rename character**, from the command palette or a script's **More options** menu, renames a character throughout the script: its cues, its Characters list entry, and its name in stage directions, headings, notes and dialogue. Each is written in the case the old name was, so MARGARET becomes JANE and Margaret's becomes Jane's. A name all in lower case is left alone, so renaming WILL doesn't touch "will". The character is the one at the cursor, or one you choose. Before anything changes you see how many places of each kind will change, and where, and can leave any kind out. It's one step to undo.
- **Merge characters** folds one character into another, as a rename to the other's name, and first lists the scenes they're both in, which need rewriting by hand. See [Cast](#cast).
- **Insert cast list and scene breakdown** writes the Characters list and Scene Breakdown from the script, keeping what's already written in them. See [Cast](#cast).
- **Export casting breakdown** gives each character's description from the Characters list, the size of their part, their scenes and who they could double with, as a PDF or a note. See [Cast](#cast).
- **Show character journey** follows one character through the script in a tab: their share of the dialogue act by act or scene by scene, the scenes they're in, and every line they speak, each linked to its place. See [Cast](#character-journey).
- The status bar shows what the line you're on is: Character, Dialogue, Stage direction, Scene heading and so on, as Fountain Stage reads it. A cue with no dialogue under it yet reads as a stage direction. Beside it is who's on stage at the cursor, going by the entrances and exits. See [Cast](#cast).
- A script outline in the sidebar, since Obsidian's own outline only reads notes. It shows the script **by act** (acts, then scenes, then action beats) or **by beat** (story beats, then scenes, then action beats), with any synopsis (`= …`) under its heading and how long each runs. Click one to go there, or drag a scene or beat to move it. On a phone, or anywhere, right-click a scene or press and hold it for **Move scene up** and **Move scene down**. The part you're in is highlighted, and the outline updates as you type. It opens in the right sidebar the first time you open a script in the vault (on a phone, it's added to the right sidebar without opening it). If you close it, bring it back with **Show script outline**. See [Story outline](#story-outline) for planning a play in it.
- **Export synopsis** gathers the script's synopses, scene by scene, as a PDF or a note. See [Story outline](#story-outline).
- **Export sides to PDF** makes an actor's copy of the script: a side, with their speeches marked with a grey band, or a cue script of only their speeches and cues. See [Sides](#sides).
- **Export submission pack to PDF** makes one PDF of what theatres and competitions ask for: the title page, the play at a glance, the synopsis, the character breakdown, the development history, sample pages and a bio, each ticked or not. See [Submission pack](#submission-pack).
- Page breaks: a rule across the script where each page of its PDF starts, labelled with the page's number, in Live Preview and reading view, while the **Show page breaks** setting is on (as it is to start with). Pages break as they would in the style the script's `Style:` key names (otherwise the **Style for page breaks** setting), with the same fonts. They catch up a moment after you stop typing. A page that starts partway through a long paragraph gets its rule after the paragraph, saying so. The status bar shows the page you're on and the page count.
- A runtime estimate, in the status bar for the whole script and in the outline for each act and scene. It goes by one of two methods, set by **Estimate runtime from** in Fountain Stage's settings:
  - **Words spoken** (the default): dialogue at 150 words a minute (**Words per minute**), stage directions at half that, and the pauses the script asks for. A pause word (beat, moment, pause, silence) counts in any parenthetical, and in a stage direction where it stands on its own, as in "Beat.", "A long silence." or "After a pause, she sits", but not "A moment later". Each pause word has its own time, a short time (after short, shorter, brief, slight, tiny, little or quick) and a long time (after long, longer, lengthy, extended, endless or interminable). A number multiplies it, so "two beats" is twice a beat, and plurals count too. Change the times, or add words and phrases of your own (such as "lights fade"), under **Pause words** in Fountain Stage's settings.

    | Word | Seconds | Short | Long |
    |---|---|---|---|
    | beat | 1 | 0.5 | 2 |
    | moment | 2 | 1 | 4 |
    | pause | 2 | 1 | 4 |
    | silence | 5 | 2.5 | 7 |

    The times for pause and silence follow the Author's Note to Annie Baker's *Circle Mirror Transformation*. Baker calls a beat less than a pause, and doesn't time a moment or a short silence, so a beat is 1 second, a moment is taken as a pause, and a short silence is half a silence.
  - **Pages**: a minute a page of the PDF (**Minutes per page**).

  Set a runtime target for the play, an act or a scene, and the outline and status bar show how far over or under it runs. Time a read-through to bring the estimate into line with how the play really reads. See [Runtime targets and read-throughs](#runtime-targets-and-read-throughs).
- A script report, opened with **Show script report** in a tab beside the script. It follows the script you're in and updates as you write. Click a character or scene to go there.
  - **Totals:** pages, runtime, silence (the pauses the script asks for, added up), words spoken, speeches, acts, scenes, characters and the smallest cast.
  - **Characters:** each one's speeches, words, share of the dialogue, time speaking, number of scenes, and first and last scene.
  - **Scenes:** each one's act, pages, runtime, silence, speeches, words and characters. Scenes are scene headings, and acts with no scenes in them. Sections never make a scene. Text before the first scene is a scene of its own.
  - **Interval:** the scene break nearest halfway by runtime, with the two halves compared, and in a play with acts the act break nearest halfway too.
  - **Settings:** each setting named in the scene headings, with its scenes and runtime, and the set changes. A setting is named after the scene's number (`SCENE TWO - THE GARDEN`) or in an `INT.`/`EXT.` heading; a scene that names none is where the scene before was.
  - **Pacing:** a chart of each scene's runtime split into dialogue and stage directions, and of who's on stage when, from the entrances and exits, with tables of the same figures.
  - **Relationships:** a grid of every pair of characters, shaded by the scenes they share, with who speaks straight after whom, and a table of the pairs.
  - **Who's in each scene:** a chart of characters against scenes. A character is in a scene if they speak there or are named in a stage direction or parenthetical.
  - **Doubling:** characters who never share a scene, so one actor could play both.
  - **Smallest cast:** the fewest actors who can play every part, and one way to share the parts out. Type a cast size to see whether it can play the script, and which scenes have too many characters for it.
  - **Draft history:** small line charts of the runtime, pages, cast and words spoken through every frozen draft and the script now, with a table of the drafts.

  **Export script report**, from the button at the top of the report, the command palette or a script's **More options** menu, saves it beside the script, replacing earlier copies: as a PDF in the script's house style, as CSV files for a spreadsheet, one per table, or as a Markdown note (`Script - Report.md`), picked in its dialog.
- Each script reopens where you left it.
- Find and replace in a script, with the same hotkeys as notes (Ctrl/Cmd+F to find, Ctrl/Cmd+H to replace) or **Find in script**. A bar at the top of the script finds text, with options to match case, use a regular expression or match whole words. Enter or F3 goes to the next match, Shift+Enter or Shift+F3 to the one before, and Escape closes the bar. In reading view, and so in frozen drafts, it only finds.
- **Search scripts** finds text in every script in the vault, since Obsidian's own search doesn't look inside .fountain files. It opens in the left sidebar and lists each line that matches, grouped by script, and catches up as scripts change. Click a line to go there, with the match selected (Ctrl/Cmd-click opens it in a new tab). Frozen drafts are left out unless you tick **Include drafts**. Text you've selected on one line of a script becomes the search.
- Frozen drafts. **Freeze draft**, from the command palette or a script's **More options** menu, saves a copy of the script as it is now in your drafts folder (`Drafts` unless you change it in Fountain Stage's settings), and moves the script on to the next draft. **Cut from this draft** moves text you take out into the draft's cuts file, and **Restore cut** puts it back. See [Drafts](#drafts) and [Cuts](#cuts).
- Scene commands: move a scene up or down (or drag it in the outline), split a scene at the cursor, merge one with the scene before, renumber scenes, and go to the next or previous scene, or the next or previous speech by the character you're in. See [Scenes](#scenes).
- A line bank beside each script, for lines you haven't found a place for yet. See [Line bank](#line-bank).
- Comparing drafts: a Changes tab of what's changed since a frozen draft, a tint on changed lines, and a frozen draft side by side with the script, scrolling with it. See [Changes since a draft](#changes-since-a-draft).
- Alternate lines: keep other versions of a speech in notes under it, and switch which is live. See [Alternate lines](#alternate-lines).
- Pass checklists: name a rewrite pass and tick scenes off in the outline, or let the scenes you change tick themselves. See [Passes](#passes).
- **Show script notes** lists every note in the script by scene, filtered by prefix (`[[TODO: …]]`, `[[Q: …]]`), and ticks them off as resolved, writing DONE into the note. See [Script notes](#script-notes).
- Checks on the draft: names written two ways, stage directions an actor can't play, overlap slashes with no one to come in, repeated phrases, scenes thick with pauses, entrances and exits that don't add up, each character's voice, filler words and a map of speech lengths, in a Checks tab and, if you like, underlined in the script. See [Checks](#checks).
- Table read: the script read aloud, a voice for each character, leaving the parts you read to you. See [Table read](#table-read).
- Typewriter mode, which keeps the line you're writing in the middle of the screen and fades the rest, and timed writing sprints with a word count. See [Focus](#focus).
- A writing log, kept as you go: the words you add and the time you spend typing, day by day, in a note beside the script and, if you like, in the daily note, with a daily word goal, the pace to a runtime target by a date, and a Writing progress tab with a calendar of writing days. See [Writing log and goals](#writing-log-and-goals).
- A story outline: story beats and action beats as sections, planned in the outline, from a framework such as Save the Cat if you like, and a beat map of the play as a timeline. See [Story outline](#story-outline).
- Links to notes in your vault, `[[>Note]]`, which open the note, show its preview, follow it when it's renamed, and can add it to the end of the PDF. See [Linked notes](#linked-notes).
- Records of the play, as notes shown in a base: submissions and their deadlines (**Add submission**), readers and their feedback (**Add reader**), and development history (**Add development event**). See [Records of the play](#records-of-the-play).
- Rehearsal pages: lock a draft's page numbers for rehearsal, then issue only the pages that change, numbered to fit around the others (23A, 23B) and marked in the margin. See [Rehearsal pages](#rehearsal-pages).
- PDF export in stage-play house styles, ported from fountain2pdf:
  - **modern:** Dramatists Guild Modern Play Format
  - **apt:** Australian Plays Transform submission format
  - **samuel_french:** Samuel French / SFI submission format
- Your own styles, as JSON files in your vault that extend another style and change only what differs.
- Your own fonts, from font files in your vault.
- An export dialog to pick the style, add a watermark (such as DRAFT) across every page, include notes and synopses, and append linked notes. A `Style:` key on a script's title page picks its style to start with.
- Every command is in the command palette. A script's **More options** menu has the ones you'll want most, in sections: drafts, rehearsal, cast, panels (the outline, report, checks and beat map), documents (every export) and focus.
- Works on desktop and mobile.

## Setting up

**Set up play**, from the command palette or the top of Fountain Stage's settings, makes the folders it uses, as named in its settings: the drafts folder (`Drafts`), the records folder (`Records`), the beat notes folder (`Notes`), and the frameworks, styles and fonts folders under `Fountain Stage/`. It lists each folder first, with whether it's there already, and leaves the ones that are alone. Change a folder in settings before setting up to use another.

In a vault with no scripts, it also offers a first script: type a title, and an author if you like, and the script opens with a title page. It goes where Obsidian puts new notes.

The first time Fountain Stage loads in a vault with no scripts, a notice offers to set up a play. It only asks once.

## Importing a PDF

**Import PDF as script**, from the command palette or a PDF's file menu (**Import as script**), makes a Fountain script of a play's PDF in your vault, beside the PDF with the same name, and opens it. Nothing is overwritten, and the PDF is left as it was.

It works out the layout from the script itself: names centred over their speeches, at the margin beside them, or run in ("ANNA. Hello."). It reads the title page, a cast list, setting and scene breakdown, act and scene titles, speeches and parentheticals, and leaves out page numbers, running headers and footers, and (MORE) and (CONTINUED). Wrapped lines are joined; verse stays broken. Emphasis isn't brought over. When some of the layout was a guess, the notice says so, so check the script against the PDF. A scanned PDF has no text to import until it's been through text recognition.

## Drafts

A script's draft number is its title page's `Draft:` key. A script with no `Draft:` key is draft 1.

**Freeze draft** asks what the draft is for (you can leave it blank) and whether to export a PDF of it. Then, for draft 3 of a play called *Play*, frozen on 21 November 2026:

- A copy of the script goes in the drafts folder as `Play - Draft 03 - 2026-11-21.fountain`. Its title page says `Draft: 3` and `Draft date: 21 November 2026`, and what the draft is for goes in a `Draft notes:` key, which never prints.
- The script itself becomes `Draft: 4 (working)`, without a draft date. Undo puts it back.
- If the script links to notes, a copy of them goes beside the frozen draft as `Play - Draft 03 - 2026-11-21 - Linked notes.md`, so the draft's PDF can append them as they were. See [Linked notes](#linked-notes).

A script with no title page gets one, with its file name as the title. Scripts in the drafts folder open read-only, in reading view. To change one, choose **Unfreeze draft** from its **More options** menu or the command palette. It stays editable until you close its tab.

The draft and its date print in the bottom right corner of the title page, so a PDF of the working script says "Draft 4 (working)". A style can put them bottom left or leave them off with `titlePage.draft`; APT leaves them off.

## Cuts

**Cut from this draft**, from the command palette or a script's **More options** menu, takes the selected text out of the script and keeps it in a cuts file for the current draft, in the drafts folder: `Play - Draft 04 - Cuts.fountain` for draft 4. It cuts exactly what's selected, so you can cut a phrase from a speech as well as whole scenes.

Each cut goes under a heading saying where it came from and when, such as `# 7. INT. KITCHEN, line 3 · 22 November 2026` for a cut that started three lines into the seventh scene heading. Cuts are kept in the order of where they came from in the play, not when you cut them, so a cut from the first scene comes before one from the last. You can add a label to the end of a heading, and notes of your own before the first cut. The headings are sections, so they never print, and the cuts file's outline lists its cuts.

Undo in the script puts the text back and takes the cut out of the cuts file again; redo cuts it again.

To put a cut back, open the cuts file, put the cursor in the cut, and run **Restore cut** (also in the cuts file's **More options** menu). It goes in at the cursor in the script, which needs to be open. Restoring takes the cut out of the cuts file, and undo in the script puts it back there.

A draft's cuts file can be edited until the draft is frozen. After that it's frozen with it: it opens read-only, and **Restore cut** copies cuts from it rather than taking them out. Reading view of a cuts file shows the cut headings, unlike other scripts, where sections are hidden.

A cut restored partway along a line goes in as it is, such as a phrase back in a speech. On a blank line, or at the start of a line of text, it goes in as a paragraph of its own, with blank lines around it.

## Scenes

A scene runs from its scene heading to the next scene heading or section. Acts are scene headings too (see the Features list), so a scene ends where the next act starts. Each of these is a command, and each is one step to undo.

- **Move scene up** and **Move scene down** move the scene the cursor is in past the scene, act or section next to it, with all its text. A scene at the top of an act moves up into the act before. In the outline, drag a scene and drop it above or below another heading to move it there, or right-click a scene (press and hold, on a phone) to move it up or down.
- **Split scene** starts a new scene at the cursor's line. It asks for the new scene's heading, suggesting the current one with its number one on (`.SCENE 3` in scene 2). A heading that doesn't start like `INT.` or `EXT.` gets a full stop to force it.
- **Merge with previous scene** takes out the heading of the scene the cursor is in, joining it to the scene before. A synopsis under the heading moves up to join the earlier scene's.
- **Renumber scenes** rewrites the numbers in scene headings so they count in order: `SCENE 3`, or `SCENE THREE` in words (kept in the case it was written), and any `#3#` scene number. Choose whether to count from 1 in each act or straight through the play; Fountain Stage remembers which. Acts aren't counted, and headings without a number count but aren't changed. You see every heading that will change before anything does.
- **Go to next scene** and **Go to previous scene** move the cursor to the next or previous scene heading, acts included.
- **Go to this character's next speech** and **Go to this character's previous speech**, with the cursor in a speech, go to the next or previous speech by the same character.

A frozen draft's scenes can't be moved, split, merged or renumbered.

## Line bank

The line bank keeps lines you want to use but haven't placed yet. It's a file beside the script, named after the play's title (or the script's file name, if it has no title): `Play - Line bank.fountain`. It's made the first time you add to it.

- **Add to line bank** asks for the line, starting from any text selected in the script, and adds it to the end of the bank. The script isn't changed. Ctrl/Cmd+Enter adds it. An entry can be several lines, such as a cue and its speech.
- **Insert line from line bank** lists the bank's entries. Type to narrow them, and pick one to put it in at the cursor. It's taken out of the bank, and undo in the script puts it back. It goes in the way a restored cut does: as it is partway along a line, or as a paragraph of its own on a blank line. Like restoring a cut, it needs the script in editing view, so you can see where the cursor is.

The bank is an ordinary script, so you can also open it and edit it, or add lines on your phone. Entries are separated by blank lines.

## Changes since a draft

These compare a script with one of its frozen drafts: the latest, unless you choose another. A play's frozen drafts are the scripts in the drafts folder named for it, such as `Play - Draft 03 - 2026-11-21.fountain`. A frozen draft is compared with the drafts before it.

- **Show changes since a draft**, also in a script's **More options** menu, opens the Changes tab beside the script. It follows the script you're in and updates as you write. Choose the draft to compare with at the top, or compare two frozen drafts with each other.
  - **Totals:** the change in runtime and words spoken, and how many scenes were added, cut, moved and changed.
  - **Scenes:** every scene, in the script's order, with any cut scene where it used to be: whether it's the same, changed, added, cut or moved, the lines added and taken out, and the change in its runtime and words. Click a scene to go there, in the script or, for a cut scene, in the draft.
  - **Characters:** each one's words then and now, and the change in their speeches.
- **Toggle change tint** (**Change tint** in a script's **More options** menu) tints lines that are new or changed since the draft, in Live Preview and reading view. It's off to start with, and stays as you leave it.
- **Show side by side with a draft**, also in a script's **More options** menu and at the top of the Changes tab, opens the draft in a pane to the left of the script. The two scroll together, keeping lines that match level. Open another frozen draft in that pane to compare with it instead. Closing either pane stops them scrolling together. Not on phones, which have no room for two panes.

Scenes are matched by their text, not their headings, so a scene keeps its match when it's renumbered or retitled, and a scene that's moved shows as moved. Title pages, blank lines and alternate lines aren't compared.

## Alternate lines

Keep other versions of a speech or a stage direction without cutting either. Each version is a note straight under the live one, which is the version that prints:

```
ANNA
Not before coffee. Never before coffee.
[[alt: I never read the news before coffee.]]
```

Notes never print, so the file stays ordinary Fountain, and a PDF shows only the live version, even with notes included. With the cursor in a speech (its cue or any of its lines), an action paragraph, or one of its alternates:

- **Keep as alternate** saves a copy of the live version as an alternate, so you can rewrite the live one.
- **Switch to next alternate** makes the next alternate live, and the live version becomes the last alternate, so switching again and again goes round every version.
- **Choose alternate** lists the alternates, to make one live.

An alternate is of the whole speech, so its notes go after the speech's last line: a note between a speech's lines would end the speech there. A speech with a note inside it can't be kept as an alternate.

## Passes

A pass is a run through the play with one thing in mind, such as a dialogue pass. **Start pass** asks for its name, and adds a checklist of every scene to a Markdown note beside the script, `Play - Passes.md`, made the first time. Each pass is a heading in the note, and the last one is the current pass.

The script outline shows the current pass at the top, with how many scenes are done, and a tick box beside each scene. Tick scenes there or in the note. A scene you change during the pass, so that it differs from the latest frozen draft, ticks itself. Scenes that already differed when the pass started don't, and neither does a scene you've unticked. A scene written since the pass started is added to its list when it's ticked. **Open passes note** opens the note.

## Script notes

Notes are Fountain's double brackets, `[[like this]]`, anywhere in the script: on a line of their own, in a stage direction or in dialogue. They never print, unless you export with **Include notes** (see [Exporting to PDF](#exporting-to-pdf)), and reading view hides them.

**Show script notes**, from the command palette, opens a tab beside the script listing every note in it, under the scene it's in. It follows the script you're in and updates as you write. Click a note, or a scene, to go to it.

Links to notes (`[[>…]]`), runtime targets (`[[target: 2 min]]`) and alternate lines (`[[alt: …]]`) aren't listed, since they do other jobs. Nor are notes in the boneyard.

### Prefixes

A word and a colon at the start of a note is its prefix: `[[TODO: tighten this]]`, `[[Q: who's at the door?]]`, `[[CUT: the whole speech?]]`. Use whichever words suit you. The tab shows each note's prefix beside it, and **Show** picks which notes to list: all of them, those with one prefix, or those without a prefix.

### Ticking notes off

Tick a note when it's resolved. The tab writes it into the script, so the note stays plain Fountain and other apps can read it:

| The note | Ticked off |
| --- | --- |
| `[[TODO: tighten this]]` | `[[DONE: tighten this]]` |
| `[[Q: who's at the door?]]` | `[[DONE Q: who's at the door?]]` |
| `[[a note with no prefix]]` | `[[DONE: a note with no prefix]]` |

Unticking puts DONE back to TODO, or takes it off another prefix, so `[[DONE Q: …]]` is `[[Q: …]]` again. A note that's DONE on its own is listed under TODO. You can also write DONE yourself; the tab reads it the same way.

Done notes are hidden until you turn on **Show done**, when they're struck through. A note you tick stays in the list, struck through, until you change what's shown, so the list doesn't move under the pointer. Each tick is one step to undo in the script, and isn't counted as writing in the [writing log](#writing-log-and-goals). A frozen draft's notes can't be ticked until you unfreeze it.

## Checks

**Show checks**, also in a script's **More options** menu, opens the Checks tab beside the script. It follows the script you're in and updates as you write. Each finding links to its line. The checks point at things to look at, not mistakes, so dismiss any you're happy with: the button beside it hides it until the text it's about changes. **Show dismissed** at the top shows them again, faintly, to bring one back.

- **Names:** two cue names that may be one character, because they're written two ways (`DR. JONES` and `DR JONES`), spelt nearly the same (`CAROLINE` and `CAROLYNE`), one is part of the other (`MRS PIKE` and `PIKE`), or one is a short form of the other (`MAGGIE` and `MARGARET`). With a Characters list on the title page or a cast list section, also characters in the list who never speak, and speakers missing from it. A one-line list such as `Characters: ANNA, TOM and MRS PIKE` counts each name.
- **Stage directions:** what an actor can't play ("realises", "remembers", "wonders"), screen language ("we see", "camera", "cut to"), your own phrases from settings, and stage directions of more than 60 words.
- **Overlaps:** a speech with an overlap slash (`/`, where the next speaker comes in) that no speech follows. Overlap slashes in dialogue always show in the accent colour.
- **Repeated phrases:** phrases of three words or more that come three times or more, in dialogue and stage directions, with each place they come.
- **Pauses:** scenes with at least four pauses, and twice the play's rate of them or more. Pauses are the pause words in settings.
- **Entrances and exits:** a character who speaks after leaving, or before coming on; comes on when they're already on, or leaves when they've already gone; or stays on stage for five minutes or so without a word or being named. See [Cast](#cast) for how entrances and exits are found.
- **Voices:** for each character with five speeches or more, how long they typically speak and their longest speech, words only they use, phrases they come back to, and the character whose words are most like theirs.
- **Filler words:** how often the dialogue says just, really, actually, honestly, you know and the like, and who says each most.
- **Speech lengths:** a bar for every speech, through the play from left to right by running time, with a dashed line at 150 words (about a minute). Monologues that reach it stand out. Hover a bar for whose speech it is, and click it to go there. A table lists the ten longest.

**Mark in editor** at the top of the tab, **Toggle check marks** in the command palette, or **Mark findings in the editor** in Fountain Stage's settings underlines what the checks find in the script, such as a phrase in a stage direction. Hover a mark to see why. It's off to start with. In settings, **Phrases to check in stage directions** takes your own phrases, one a line, and **Dismissed findings** brings back every dismissed finding at once.

## Cast

### Who's on stage

Fountain Stage works out who's on stage from the stage directions, and shows it in the status bar for the cursor's line ("On stage: ANNA, TOM"). On a phone, which has no status bar, **Show who's on stage** says who's on at the cursor and who comes on or leaves next.

- **Entrances** are phrases such as "ANNA enters", "Enter TOM", "MRS PIKE comes in", "He returns", "She appears in the doorway" and "(entering)" in a speech.
- **Exits** are phrases such as "ANNA exits", "Exit TOM", "They both go out", "She leaves the room", "Exeunt" and "(going)" in a speech, which takes them off when the speech ends.
- **"He", "she" and "they"** mean whoever was last the subject of a stage direction or last spoke. Fountain Stage learns which characters are "he" and which "she" from the stage directions ("ALEX picks up his bag"), where the script makes it clear. "They" is the characters last named together, or everyone on stage, as "Exeunt" is.
- Whoever the scene's **opening stage direction** names is on from the start ("ANNA is at the table").
- Someone who **speaks without coming on** is taken to have been on from the start of the scene, since most scripts don't write every entrance. Speaking off, with (O.S.), (V.O.), (OFF) or (offstage) after the name, doesn't put them on.
- Each scene starts with the stage empty.

It reads "ANNA leaves the letter", "TOM turns to leave" and "She doesn't go out" as no exit at all. Where it gets one wrong, the Entrances and exits check will usually point there, and you can dismiss the finding.

### Merging characters

**Merge characters**, from the command palette or a script's **More options** menu, folds one character into another: choose the one to merge (the one at the cursor, if there is one), then the one to merge it into. It's a rename to the other character's name, with the same choice of places to change, and it first tells you the scenes they're both in, since those need rewriting by hand. It's one step to undo.

### The smallest cast

The report's **Smallest cast** finds the fewest actors who can play every part, where no actor plays two characters who are ever in a scene together (as the report's Doubling has it). It's often more than the biggest scene's cast, when characters share scenes in a ring. It also gives one way to share the parts out, with the small parts doubled before the big ones. Type a cast size in the box to see whether that many actors can play it, and if not, which scenes have more characters than actors. Fountain Stage remembers the size, and an exported report includes it.

### Cast list and scene breakdown

**Insert cast list and scene breakdown**, from the command palette or a script's **More options** menu, writes both from the script:

- **Characters:** whoever speaks but isn't in the list is added at the end of it. Entries already there keep their descriptions, and notes in the list (such as who doubles whom) stay. Names in the list the script never uses are left in, and you're told which.
- **Scene Breakdown:** every scene heading, numbered, under its act. An entry that starts with the scene's title keeps what follows it ("3. The Kitchen, the next morning"), and an entry that names no scene keeps your own words for the scene with its number. Notes in the section stay.

Each goes where the script already has it, as a title-page key or a section such as `***Characters***`. A script with neither gets sections just before the play starts. Run it again whenever the script changes; it only changes what's out of date, and it's one step to undo.

### Casting breakdown

**Export casting breakdown**, from the command palette or a script's **More options** menu, saves a casting breakdown to send to a director or casting agent beside the script, replacing an earlier one, in the format picked in its dialog, which starts with the one you last used: a PDF in the script's house style, as the report's PDF is (`Script - Casting breakdown.pdf`), or a note (`Script - Casting breakdown.md`).

It gives each character in the Characters list's order, then anyone else who speaks or is named in a stage direction, with:

- their description from the Characters list, or a note that they aren't in it;
- the size of the part: speeches, words, share of the dialogue and time speaking;
- their scenes, by number, with a table of the scenes' names at the end;
- who they could double with, and which actor plays them in the smallest cast.

Lines in the Characters list that aren't characters, such as "KARIM and DR ABEL are played by the same actor.", come first, under Notes. Characters can be listed one to a line or all on one (`Characters: ANNA, TOM, MRS PIKE`).

### Character journey

**Show character journey**, from the command palette, opens a tab beside the script that follows one character through it: the writer's version of sides. Run it with the cursor in a speech to follow whoever is speaking; otherwise pick a character from the list at the top of the tab, which remembers your pick for each script. The tab follows the script you're in and updates as you write.

- **A summary:** how often they speak, how many words, their share of the dialogue, and the scenes they're in, first to last.
- **Act by act** (or **Scene by scene** in a play without acts): a column for each act or scene, as tall as their share of the words spoken in it, with a mark under each one they're in, so a scene where they're on but silent shows. Hover for the figures, and click to go there.
- **Scenes:** each scene they're in, with their speeches and words there. Click a scene to go to it.
- **Lines:** every speech they have, in order, under the scene it's in, with its parentheticals. Click a speech to go to it in the script.

## Table read

**Start table read** reads the script aloud from the cursor's line, with the device's built-in speech. It works on desktop and on most phones, with whatever voices the device has. A dialog first asks:

- **Read stage directions:** scene headings, stage directions and parentheticals, in the narrator's voice, or left out.
- **Narrator:** the narrator's voice.
- **Speed.**
- **Parts:** a voice for each character, given out in turn to start with. Parts that share a voice are read at different pitches. The play button beside a voice lets you hear it. Turn a part on to read it yourself.

The lines being read are highlighted and kept in view. When it comes to a part you're reading, it highlights your line and waits: tap **Next** when you've said it. A strip at the top of the script has **Pause**, **Skip** and **Stop**. **Go on in table read**, **Pause or resume table read** and **Stop table read** are commands too, so you can give them hotkeys. The dialog remembers your choices.

## Runtime targets and read-throughs

### Targets

Right-click an act, scene or section in the outline (press and hold, on a phone) and choose **Set runtime target**, or **Set play runtime target**. The commands **Set runtime target here** (for the act, scene or section the cursor is in) and **Set play runtime target** do the same. Write the target as `10 min`, `1 h 30 min`, `45 s`, `12:30` (minutes and seconds) or a number of minutes. Leave it blank to take it off.

The play's target can have a date to reach it by, such as `1 March 2027`, in the dialog's **By** box. The status bar then gives the pace when you hover over the runtime or today's words: the runtime still to write each day, today included, and about how many words (or pages, if runtime comes from pages) that is, such as "3 min a day (about 450 words)". If the play runs over its target, it's what to cut a day instead. The date goes on the title page as `Target date: 1 March 2027`, which never prints. Taking the target off takes the date with it.

The outline shows how far over or under its target each one runs, beside its runtime: "2 min over" in red, "3 min under" or "on target" (within 15 seconds, or 5 % of a long target). With a target for the play, a row at the top of the outline shows the whole play's runtime against it, and so does the status bar.

Targets live in the script, so they move with a scene and survive a renamed heading. The play's is a title-page key, `Target: 1 h 30 min`, with its date in another, `Target date: 1 March 2027`. A heading's is a note on the line under it (after any synopsis), `[[target: 10 min]]`. Neither prints, even with notes included, and neither counts as a change since a draft.

### Read-throughs

**Time read-through** times a reading scene by scene, starting at the scene the cursor is in. A strip at the top of the script shows the scene and how long it's taken. Tap **Next scene** as each scene ends (it brings the next scene's heading to the top), **Pause** for a break, and **Finish** at the end. **Go on to next scene in read-through**, **Pause or resume read-through** and **Finish read-through** are commands too, for hotkeys.

At the end, the times go in a note beside the script, `Play - Readings.md`, one section for each reading: the date, the draft, and each scene's time read against its estimate. Then you can adjust the runtime estimate to match. It scales the estimate by one factor: how much longer or shorter the scenes read than estimated. By words spoken, that changes words per minute and every pause word's times; by pages, minutes per page. Every script's runtime changes with it, and you can change the numbers back in Fountain Stage's settings.

## Focus

- **Typewriter mode**, from the command palette (**Toggle typewriter mode**) or a script's **More options** menu, keeps the cursor's line in the middle of the screen as you type and move with the keys, and fades everything but the paragraph you're in. Clicking doesn't scroll, so the text stays under the pointer. It stays on, in every script, until you turn it off.
- **Start sprint** asks how many minutes to write for, then counts down in a strip at the top of the script, with the words you've added since it started. When the time's up it says how many words you wrote. **Stop sprint** ends it early.

## Writing log and goals

Fountain Stage keeps a writing log as you go, with nothing to start or stop: a note beside the script, `Script - Writing log.md`, with a row for each day you write, giving the words added to the script (less those taken out, as a sprint counts them) and the minutes spent typing in it. A pause of up to 5 minutes between keystrokes counts as writing; a longer one stops the clock. Edits made by commands, such as a rename, count as words but not as time. Only the play counts: not the title page, frozen drafts, cuts files or the line bank.

The note is kept up to date about once a minute while you write, and syncs like any note: a phone and a computer each add their own words and minutes to the day's row. Turn on **Add to the daily note** in settings to keep a line for the script in today's daily note too (`- [[My Play - Writing log|My Play]]: 312 words, 45 min`), updated in place through the day. It uses the Daily notes core plugin's folder and date format, and only writes to a daily note that's already there.

Set a **Daily word goal** in settings and the status bar shows today's words against it ("312 / 500 words today"), as does a sprint's strip. Give the play's [runtime target](#targets) a date to reach it by, and hovering over the runtime or today's words gives the pace: the runtime still to write each day, today included, and about how many words that is ("14 s a day (about 35 words)"), or what to cut a day if the play runs over.

### Writing progress

**Show writing progress**, from the command palette, opens a tab beside the script with your writing from the log. It follows the script you're in, and it's where a phone shows the pace, having no status bar.

- **Totals:** words and typing time today (against the daily goal, if there is one), words in the last seven days, and the days, words and typing time logged.
- **Runtime target:** the runtime against the play's target, and the pace to its date. **Set target** (or **Change target**) sets both.
- **Writing days:** a calendar with a square a day and a column a week, up to a year ending this week, each day shaded by the words added. Grey days had typing but added no words, or cut more than they added. Hover for a day's words and typing time. A table under it gives each month's days, words and typing time.
- **Drafts:** once the play has a frozen draft, the writing that went into each: the days after the draft before it was frozen, up to its own freeze, and the working draft since the last one. The log only has days since it began, so drafts frozen before then show none.

## Rehearsal pages

Once a script goes into rehearsal, everyone's copy needs the same page numbers. Lock a draft, and later changes come out as revised pages to slot into those copies, rather than a new script.

- **Lock rehearsal script**, from the command palette or a script's **More options** menu, makes the latest frozen draft the rehearsal script (freeze one first). Its title page gets `Locked:` and the date, and a `Style:` key if it had none, since its pages are fixed in that style. Neither prints. Locking another draft later moves the lock, and revisions start again at Rev. 1. Run it from a frozen draft's menu to lock that draft.
- While a script is locked, its page breaks in the editor are the locked pages: the working script shows "Page 23A" where new text has run onto extra pages since.
- **Issue revised pages** compares the working script with the rehearsal pages as they stand after any earlier revisions, and lists the pages that changed. Issuing them saves a PDF of just those pages beside the script (`Play - Rev. 1.pdf`), and freezes the script as a draft with `Revision: 1` on its title page, so the next revision compares with this one.
- **Unlock rehearsal script** takes the lock off. Page breaks follow the text again. Revisions already issued stay in their frozen drafts.

How revised pages are numbered:

- A page with changes keeps its number, and is laid out again from its own first line to the next unchanged page's.
- Text that no longer fits runs onto new pages after it: 23A, then 23B. A page added after 23A is 23AA, if 23B is taken.
- A page that loses all its text is joined to the page before, numbered for both: 23–24.
- Every other page keeps its number and its text, so nothing after a change moves.
- Text moved from one part of the play to another counts as new where it lands.

Each revised page has a header, "Rev. 1 · 22 November 2026", and an asterisk in the right margin beside every line of a changed speech or stage direction, and beside the line after a cut. The style's `revision` settings change the header, the mark and where they go (see [Styles of your own](#styles-of-your-own)).

The title page and anything before the first page of the play aren't revised. Locked pages are worked out again from the locked draft each time, so changing the style or fonts it uses moves its page breaks: leave them alone while it's locked. Changes are matched scene by scene, so cutting or merging a scene heading can mark more pages than it might.

## Story outline

Plan a play in its outline, and see its shape on a beat map. The structure lives in the script itself, as sections and scene headings, so the plan can't drift from what's written. Sections never print.

- **Story beats** are `#` sections: the play's structure, such as Setup or Catalyst. Each holds the scenes after it, up to the next beat. Story beats needn't line up with acts.
- **Action beats** are `##` sections inside a scene: units of action, which can start partway through it. They move with their scene.
- Which depth is which is the **Action beats** setting: `##` and deeper by default. Set it to `###` and deeper to use `##` sections as beats inside beats.

**By act and by beat.** The buttons at the top of the outline switch between the two views of the script. By act shows acts, then scenes, then action beats. By beat shows story beats, then scenes, then action beats, with each act as a divider where it starts.

**Planning.** The **+** button at the top of the outline adds a beat (by beat) or a scene (by act) at the end of the script. Right-click a row, or press and hold it on a phone, for more:

- **Add scene to this beat** (or act), **Add beat after**, **Add scene after** and **Add action beat** put a heading, with a synopsis if you give one, into the script in that place. A scene heading that doesn't start like INT. or EXT. is forced with a full stop.
- **Add synopsis** or **Edit synopsis** writes the `= …` line under the heading.
- **Create linked note** makes a note for a beat or scene in the beat notes folder (`Notes` unless you change it in settings), named like `Beat - Catalyst`, and links it under the heading as `[[>Beat - Catalyst]]`. A row with a note has an icon that opens it. **Open linked note** does the same.

Drag a beat to move it with everything it holds, or a scene to move it with its action beats; drop a scene on a beat to move it into that beat. **Add beat**, **Add scene**, **Edit synopsis** and **Create or open linked note** in the command palette work on the beat or scene at the cursor.

**Frameworks.** **Import framework**, in the command palette or at the top of the outline, inserts a framework's beats at the cursor (after the paragraph it's in) as empty beats, each with a short description as its synopsis, and names the framework on the title page with a `Framework:` key, which never prints. Built in: three-act structure, Freytag's pyramid, Story Spine, Story Circle, Kishōtenketsu and Save the Cat. Add your own as notes in the frameworks folder (`Fountain Stage/Frameworks` unless you change it in settings):

```markdown
# My structure
A short description of the framework.

## Opening
Position: 0%
What the opening does.

## Turn
Position: 50%
What happens at the turn.
```

The `#` heading names the framework (otherwise the note does). Each `##` heading is a beat; `Position:` says where it usually falls, as a share of the runtime, and the rest is its description.

**The beat map.** **Show beat map**, in the command palette or at the top of the outline, opens the script as a timeline, left to right, in a tab below it. Scenes are cards as wide as they run, with their synopsis and runtime and their action beats along the bottom. Story beats are bands above the scenes they hold, and acts are marked where they start. A beat with no scenes yet, or a scene with nothing written in it yet, gets a card of its own. Zoom in and out with the buttons, or tick **Equal widths** to make every scene the same width and use the map as a card board. **Mark beats of** marks where a framework's beats usually fall (the script's `Framework:` to start with); hover over a beat band to see where it starts against the framework. Drag cards and bands to move scenes and beats, and click one to go there. Drag and drop don't work on phones and tablets.

**The synopsis.** **Export synopsis**, from the command palette or a script's **More options** menu, gathers the script's synopses beside it, replacing an earlier one, to send to a director or theatre, or to plan from, in the format picked in its dialog, which starts with the one you last used: a PDF in the script's house style (`Script - Synopsis.pdf`) or a note (`Script - Synopsis.md`). It follows the outline: by act, or by story beat when the outline shows beats and the script has some. Each scene is numbered as in the report, with its synopsis under it, or *No synopsis yet*, and its action beats listed below. Acts and beats give their own synopses too.

## Linked notes

Link a script to notes in your vault, such as research, a props list or a character study, with `[[>Note]]`, or `[[>Note|display text]]` to show other words. It's the syntax of the [Fountain plugin](https://github.com/bgrundmann/obsidian-fountain), so scripts move between the two unchanged. The note is found as Obsidian finds a link's: by name or by path (`[[>Research/Ibsen]]`), with or without `.md`. Links can go anywhere: in a stage direction, on a line of their own, or in dialogue.

- **Writing a link:** after `[[>`, Fountain Stage offers the vault's note names. Enter or Tab picks one and closes the link.
- **Opening a note:** in reading view, click a link; while editing, Ctrl-click (Cmd-click on a Mac). Ctrl/Cmd-click opens it in a new tab.
- **Previewing a note:** hover over a link for Obsidian's page preview: in reading view straight away, and while editing with Ctrl or Cmd held. Change this under **Page preview** in Obsidian's core plugin settings.
- **Missing notes:** a link to a note that isn't there looks like Obsidian's own unresolved links.
- **Renaming a note:** Fountain Stage changes every link to it in your scripts, keeping the way each was written: a link by name gets the new name, and a link by path the new path. A script that's open changes as one step to undo. Frozen drafts are left as they were. As for notes, Obsidian's **Automatically update internal links** setting (under **Files and links**) decides: on, links are updated straight away; off, Fountain Stage first asks whether to update the links in your scripts. Obsidian may ask too, about links in your notes.
- **Reading view** shows a link's display text, or the note's name.
- **In the PDF**, links are notes: they print only with **Include notes** on, as their display text or the note's name.

### Appending linked notes to the PDF

With **Append linked notes** on in the export dialog, each note the script links to is added after the script, under its title, on a page of its own. Each note comes once, in the order the script first links to it. Notes are laid out in the script's font:

- headings, paragraphs (each line a line, as in Obsidian), bold and italic, and web links;
- lists, nested, numbered and checklists;
- block quotes and callouts, rules, tables and code blocks;
- PNG and JPEG pictures (`![[plan.png]]`, `![[plan.png|300]]` for 300 pixels wide, or `![alt](plan.png)`), no wider than the page; other pictures print as their name;
- notes embedded on a line of their own (`![[Other note]]`, or `![[Other note#Heading]]` for one section), written in where they're embedded. Notes embedded in an embedded note aren't followed, and print as their name.

A heading never ends a page: it moves on with what follows it. Frontmatter and `%%comments%%` are left out, and links to other notes print as their text. A style's `appendix` settings change the titles and whether each note starts a page.

A frozen draft appends the notes as they were when it was frozen, from the `- Linked notes.md` note beside it, so its PDF can be made again as it was. Each note is under a heading of its own there. A draft frozen before Fountain Stage kept these appends the notes as they are now.

## Records of the play

Fountain Stage keeps the play's records as Markdown notes with properties: one note for each submission, reader or event. Obsidian's Bases core plugin shows them as tables, which you can sort, filter and edit in place, on a phone too.

### Where they're kept

Records go in the **Records folder**, set in Fountain Stage's settings (`Records` by default, and made by [Set up play](#setting-up)). Each kind has a subfolder: `Submissions`, `Readers` and `Development history`. With one play per vault, they're all the play's records. Anything a property doesn't hold, such as what a theatre asked for or how a workshop went, goes in the note itself.

Dates in records are the Date type, so a blank one shows a date picker in the note and the base. Adding a record gives its date properties (`deadline`, `sent`, `feedback` and `date`) that type, unless you've given one of them another type in your vault.

### Submissions

**Add submission**, from the command palette, records the play sent, or to send, to a theatre, company or competition. It asks for:

- **To:** the theatre, company or competition.
- **Status:** Planned, Sent, Longlisted, Shortlisted, Accepted, Declined or Withdrawn. Change it in the base as things move on.
- **Deadline** and **Sent:** dates, either left blank if there isn't one yet.
- **Draft:** the frozen draft sent, the newest to start with. With a script open, it lists that play's drafts. The record links to the draft, and to its PDF if there's one beside it in the drafts folder.

The record is a note in `Submissions`, named for where it went and the year (`Bruntwood Prize - 2027`), with a Notes heading for anything else: what they asked for, who to contact, what came back. It opens once it's made. Submissions still Planned show in the base's Deadlines view until their deadline passes. To send a submission pack with it, run **Export submission pack to PDF** with the record open: the pack is made from the record's draft and linked in its **Pack** property. See [Submission pack](#submission-pack).

### Readers

**Add reader**, from the command palette, records a draft sent to a reader for feedback: who it went to, the frozen draft (the newest to start with), the date it went (today to start with), and the date their feedback came in, blank until it does. A reader who reads two drafts has a record for each.

The record is a note in `Readers`, named for the reader and the draft (`Jane Smith - Draft 3`), with a Feedback heading to write or paste what they say under. It opens once it's made. When the feedback comes in, set **Feedback in** in the base or the note. Their feedback stays in their record, not in the script; [script notes](#script-notes) are your own.

### Development history

**Add development event**, from the command palette, records a reading, workshop, showing or production of the play: the kind, the date (today to start with), the venue, the people involved (type names with commas between them) and the frozen draft used.

The record is a note in `Development history`, named by date, kind and venue (`2026-11-20 - Reading - Soho Theatre`) so they list in order, with a Notes heading for how it went. It opens once it's made. The timings of a [read-through](#runtime-targets-and-read-throughs) are kept apart, in the readings note beside the script. The [submission pack](#submission-pack) lists the events, newest first.

### The records base

**Open records**, from the command palette, opens `Records.base` in the records folder, making it the first time. It has a table for each kind of record:

- **Submissions:** where each went, its status, deadline, the date it was sent, the draft sent and its submission pack, latest deadline first.
- **Deadlines:** submissions still Planned whose deadline is today or later, soonest first.
- **Readers:** who has which draft, when it went, and when their feedback came in.
- **Development history:** readings, workshops, showings and productions, latest first.

The base is yours once it's made: add columns, change the sorts or add views, and Fountain Stage leaves it alone. Delete it to have **Open records** make a fresh one. A base made before 1.5.0 has no Pack column, since it isn't rewritten: add one from the base's Properties menu, or delete the base for a fresh one. If Bases is turned off, **Open records** says to turn it on in **Settings → Core plugins**.

## Exporting to PDF

Run **Export to PDF** from the command palette, the button at the top of an open script, its **More options** menu, or a script's menu in the file explorer. A dialog asks for:

- **Style:** the house style. Page size and margins are part of the style: Modern Play Format and Samuel French are US Letter, APT is A4. For another size, make a style of your own (below) with `"page": { "size": "A4" }`.
- **Watermark:** text printed faintly and diagonally across every page, such as DRAFT or a theatre's name. Leave it blank for none.
- **Include notes:** prints `[[notes]]` in grey italics in square brackets, where they're written. A note on a line of its own prints as a line of its own. A link to a note prints as its display text (or the note's name), without brackets.
- **Include synopses:** prints `= synopsis` lines in grey italics, where they're written.
- **Append linked notes:** adds the notes the script links to after it. Shown only for a script with links. See [Linked notes](#linked-notes).

The dialog remembers your choices for next time. The PDF is saved next to the script with the same name, replacing any earlier export, and opens in a new tab.

To give a script a style, add a `Style:` line to its title page. It's never printed. Nor is a `Framework:` line, which names the framework the beat map marks.

```
Title: My Play
Author: Sam Writer
Style: apt
```

The dialog then starts in that style. Without one, it starts in the style you used last.

### Sides

**Export sides to PDF**, from the command palette or a script's **More options** menu, makes an actor's copy of the script, in one of two forms: a **side** or a **cue script**. Tick the characters they play: more than one for an actor who doubles. What you picked is picked again next time, while Obsidian is open.

A side is the whole script, laid out as Export to PDF lays it out in the script's house style, with a light grey band behind every line of their speeches, like a highlighter that still shows when photocopied, and their character cues in bold. The band is drawn behind the text, so the pages, and the page numbers, match everyone else's copy. It's saved next to the script as `My Play - Sides - Alex.pdf` (`My Play - Sides - Alex and Sam.pdf` for two characters), replacing an earlier one, and opens in a new tab.

A style of your own can change the band's shade with `sides.band`.

A cue script is only their speeches, as they're written, each after its cue: the last few words of whatever comes before it, with who says them (`SAM: …in the bag.`), or of a stage direction. **Cue words** sets how many words, four to start with. A speech that follows straight on from one of theirs, such as one character of an actor who doubles answering another, has no cue. The act and scene headings of the acts and scenes they speak in stay, so they know where they are, and the rest of the script is left out. It's laid out in the script's house style and saved as `My Play - Cue script - Alex.pdf`.

### Submission pack

**Export submission pack to PDF**, from the command palette or a script's **More options** menu, makes one PDF of what theatres and competitions ask for, from the script or submission in front (see below). Tick the parts it has, which are remembered for next time. They print in this order:

- **Title page:** the script's own.
- **At a glance:** the smallest cast, and how many parts they play when actors double; the running time, by the runtime method in settings; and the length in pages, acts and scenes.
- **Synopsis:** the scenes, each with its synopsis, as [Export synopsis](#story-outline) gathers them, without the scenes that have none.
- **Character breakdown:** each character's description, part and scenes, as the [casting breakdown](#casting-breakdown) gives them.
- **Development history:** the readings, workshops, showings and productions in the [records](#development-history), newest first, a line each: the date, kind, venue and draft used. Their notes aren't printed.
- **Sample pages:** the script's first pages, from where the play starts, after the title page and anything before the first scene, such as a list of characters. They're laid out as Export to PDF lays them out, with their own page numbers. **Number of sample pages** sets how many, ten to start with.
- **Bio:** a note about you, picked in **Bio note**, laid out as [linked notes](#linked-notes) are, pictures and all. Its first `#` heading is its title; without one, it's titled Biography.

The pack's own pages are numbered i, ii, iii, so the sample pages keep the script's numbers. A part with nothing to show, such as the synopsis of a script with no synopses, is left out, and a notice says which. The pack is laid out in the script's house style and saved beside it as `My Play - Submission pack.pdf`, replacing an earlier one, and opens in a new tab.

What it's made from depends on what's in front:

- **A submission's record** (see [Submissions](#submissions)): the draft its Draft property links to. The pack is saved beside that draft, as `My Play - Draft 3 - 2026-11-21 - Submission pack.pdf`, and linked in the record's **Pack** property. If the record names no draft yet, the dialog asks which frozen draft, and writes it in the record too.
- **A script:** that script, with any changes not yet saved.
- **Anything else:** the dialog asks which frozen draft, the newest to start with.

### Styles of your own

A style of your own is a `.json` file in your styles folder (`Fountain Stage/Styles` unless you change it in Fountain Stage's settings). It names the style it starts from with `extends`, then changes only what differs:

```json
{
  "extends": "apt",
  "name": "Festival submission",
  "character": { "bold": true },
  "page": { "margins": { "top": "30mm" } },
  "action": { "italic": false, "color": "#000000" }
}
```

- `extends` names a built-in style (`modern`, `apt`, `samuel_french`) or another of your own.
- The style's id, for `Style:` keys, is the file name (`Festival.json` is `Style: Festival`) unless you give an `"id"`. Ids ignore case, spaces, hyphens and underscores. `Style:` also finds a style by its name.
- `name` and `description` are shown in the export dialog.
- Lengths are points, or text with a unit: `"25mm"`, `"2.5cm"`, `"1in"`, `"12pt"`.
- Colours are `"#rrggbb"` or `[red, green, blue]` from 0 to 1.
- Keys starting with `_` are ignored, so `"_note": "…"` works as a comment.

If a file has a problem, such as a misspelt setting or a value of the wrong kind, the style is left out of the export dialog. Fountain Stage's settings list each problem with the setting and the reason. Obsidian can't edit `.json` files itself, so use another text editor. To see them in Obsidian's file list, turn on **Settings → Files and links → Detect all file extensions**.

Every setting:

| Group | Settings |
|---|---|
| `page` | `size` (`"A4"`, `"A5"`, `"letter"`, `"legal"`), `width`, `height`, `margins` (`top`, `right`, `bottom`, `left`) |
| `fonts` | `family`: a font family name, or a list tried in order; `fallback`: `"times"`, `"helvetica"` or `"courier"` |
| `text` | `size`, `leading` (baseline to baseline) |
| `titlePage` | `titleSize`, `bylineSize`, `draft` (where the draft number and date print: `"right"` or `"left"` bottom corner, or `"hide"`) |
| `character` | `size`, `bold`, `ownLine` (name above the speech, or beside its first line), `alignment`, `shortParentheticalInline` ("JOHN (laughing)"), `nameColumnWidth` and `gutter` (when beside) |
| `speech` | `gap` (between speeches), `moreContinued` (mark speeches that break across a page), `moreText`, `continuedText`, `dualLabel` (added to both names of dual dialogue) |
| `parenthetical` | `italic`, `indent` |
| `action` | `size`, `italic`, `alignment`, `leftIndent`, `rightIndent`, `color` |
| `act` | `size`, `bold`, `italic`, `underline`, `alignment`, `pattern` (a regular expression; scene headings it matches, ignoring case, are acts; default `"^ACT\\b"`), `newPage` (start each act on a new page) |
| `scene` | `size`, `bold`, `italic`, `underline`, `alignment` |
| `sceneNumbers` | `position` (`"hide"`, `"before"`, `"after"`), `format` (`{n}` is the number), `inHeader` |
| `header` | `strap` (running "PLAY TITLE \| SCENE" header) |
| `pagination` | `fromBody`, `prefaceRoman`, `face` (`"regular"`, `"bold"`, `"italic"`, `"boldItalic"`), `size`, `format`, `position` (`"top"`, `"bottom"`), `alignment` |
| `prelims` | `headingBold`, `headingUnderline`, `nameUnderline` |
| `notes` | `italic`, `color` (for notes, when an export includes them) |
| `synopses` | `italic`, `color` (for synopses, when an export includes them) |
| `watermark` | `face`, `color`, `opacity` (0 to 1), `angle` (degrees, -90 to 90), `maxSize` (longer text is set smaller to fit the page) |
| `revision` | For revised pages: `format` of the header (`{n}` is the revision number, `{date}` its date; default `"Rev. {n} · {date}"`), `face`, `size`, `position` (`"top"`, `"bottom"`), `alignment`, `mark` (printed in the right margin beside each changed line, and after a cut; default `"*"`), `markGap` (how far into the margin the mark goes) |
| `sides` | For sides: `band`, the colour behind an actor's speeches (default `"#d9d9d9"`, light enough to read through and to show when photocopied) |
| `appendix` | For linked notes appended after the script: `titleSize` (each note's title; its own headings run from the body size plus 4 down to the body size; default 16), `titleBold`, `titleAlignment`, `pagePerNote` (start each note on a new page; default `true`) |

Alignments are `"left"`, `"center"` or `"right"`. The built-in styles in [src/pdf/styles](src/pdf/styles) show every setting in use.

### Fonts

PDFs use Times unless a style names a font family and your fonts folder (`Fountain Stage/Fonts` unless you change it) has it. APT asks for Palatino, or else TeX Gyre Pagella, a free font much like it. Put the font's `.ttf` or `.otf` files in the folder: Fountain Stage reads each file's own family name, weight and style, so file names don't matter. A family name also finds families it starts, so `Palatino` finds Palatino Linotype. If the family is missing, the PDF uses the style's fallback font and a notice says so. Font collections (`.ttc`) can't be used.

## Install

Fountain Stage needs Obsidian 1.13 or later, on desktop or mobile.

1. In Obsidian, open **Settings → Community plugins**, and turn on community plugins if asked.
2. Choose **Browse**, search for **Fountain Stage**, and choose **Install**.
3. Choose **Enable**.
4. Choose **Set up play** in the notice that appears, or run it later from the command palette. See [Setting up](#setting-up).

Or open its page in the [community plugin directory](https://community.obsidian.md/plugins/fountain-stage). Obsidian offers updates in **Settings → Community plugins**.

**By hand:** from the [latest release](https://github.com/timothydsmith/obsidian-fountain-stage/releases/latest), download `main.js`, `manifest.json` and `styles.css`, and put them in a folder called `fountain-stage` inside your vault's plugins folder: `<vault>/.obsidian/plugins/fountain-stage/`. The `.obsidian` folder is hidden on some systems. Restart Obsidian, then turn on **Fountain Stage** in **Settings → Community plugins**.

Only one plugin can open `.fountain` files at a time. If another Fountain plugin, such as **Fountain**, is on in a vault, turn it off there before turning on Fountain Stage.

## Development

Needs Node.js 22.12 or later.

```sh
npm install
npm run dev    # watch build
npm test       # vitest
npm run build  # type-check and production build
```

The documentation site is a [Starlight](https://starlight.astro.build/) project of its own in `docs/`, published to GitHub Pages from `main` by the **Docs** workflow. Its pages are Markdown files in `docs/src/content/docs/`.

```sh
npm --prefix docs install
npm --prefix docs run dev     # preview at http://localhost:4321/obsidian-fountain-stage/
npm --prefix docs run build   # build the site into docs/dist
```

To copy every build straight into a test vault, create a `.env` file in the project folder (it's ignored by git):

```
OBSIDIAN_VAULT=C:\path\to\test vault
```

Each build is then copied to `<vault>/.obsidian/plugins/fountain-stage/`, along with a `.hotreload` marker file. With the [Hot Reload](https://github.com/pjeby/hot-reload) plugin installed in the test vault, Obsidian loads each new build by itself. Without it, turn Fountain Stage off and on again after each build. Hot Reload ignores plugins that don't have the marker, so an old build keeps running until you reload.

Layout:

| Path | Purpose |
|---|---|
| `src/main.ts` | Plugin entry point: registers the views and ribbon button, and holds the command table |
| `src/commands.ts` | Commands described once: registering them in the palette, and the More options menu items and sections they make |
| `src/scriptTabView.ts` | The base of the tabs that follow a script (report, changes, checks, beat map): which script to show, and refreshing as it changes |
| `src/editor/FountainView.ts` | The `.fountain` editor (CodeMirror 6) |
| `src/editor/formatting.ts` | Formatting as you type: re-parses on each change and styles each line |
| `src/editor/positions.ts` | Remembering where you were in each script |
| `src/editor/find.ts`, `src/fountain/textSearch.ts`, `src/searchView.ts` | Find and replace in a script, and Search scripts across the vault |
| `src/fountain/lines.ts`, `src/fountain/sequence.ts`, `src/fountain/wholeWords.ts` | Shared helpers: line offsets and line endings, the longest run in order, and matching whole words |
| `src/fountain/acts.ts` | Which scene headings are acts, by the style's pattern |
| `src/editor/reading.ts`, `src/fountain/reading.ts` | Reading view: what it hides, and hiding it |
| `src/editor/completion.ts`, `src/fountain/characters.ts` | Character name completion, and finding the names |
| `src/editor/cycling.ts`, `src/fountain/lineTypes.ts` | Tab and Shift+Tab: what they do to a line, and the keys |
| `src/outlineView.ts`, `src/fountain/outline.ts` | The script outline sidebar, and building the outline |
| `src/fountain/storyOutline.ts`, `src/fountain/planning.ts`, `src/planningCommands.ts` | The story outline: beats and action beats by act and by beat, the edits that plan them, and the commands and dialogs |
| `src/fountain/synopsis.ts` | The synopsis note: the script's synopses, scene by scene, by act or by beat |
| `src/fountain/frameworks.ts` | Story frameworks: the built-in ones, and reading your own from notes |
| `src/fountain/beatMap.ts`, `src/beatMapView.ts` | The beat map: placing beats against a framework, and the tab |
| `src/pagination.ts`, `src/pdf/pageBreaks.ts`, `src/editor/pageRules.ts` | Page breaks in the editor: laying the script out in its style and fonts, where pages break, and the rules |
| `src/fountain/runtime.ts` | The runtime estimate, from words spoken or pages |
| `src/reportView.ts`, `src/fountain/report.ts`, `src/fountain/reportMarkdown.ts` | The script report: the tab, working out the report, and the Markdown note |
| `src/journeyView.ts`, `src/fountain/journey.ts` | The character journey: the tab, and gathering a character's speeches and share of each act or scene |
| `src/fountain/interval.ts`, `src/fountain/sets.ts` | The report's interval finder, and settings and set changes from scene headings |
| `src/fountain/reportCsv.ts`, `src/pdf/note.ts` | The report as CSV files, and a note laid out on its own in a house style (for the report's PDF) |
| `src/fountain/pacing.ts` | The report's pacing: each scene's time split between dialogue and stage directions, and each character's time on stage |
| `src/fountain/draftHistory.ts` | The report's draft history: each frozen draft's measures, and the script's now |
| `src/fountain/relationships.ts` | The report's relationships: the scenes each pair of characters shares, and who speaks straight after whom |
| `src/charts/` | Charts as plain data, built once and drawn as SVG in a tab (`svg.ts`) or on a PDF page (`src/pdf/chartBlock.ts`); the pacing chart, the relationship matrix, the draft history, and the report's charts by name |
| `src/fountain/rename.ts`, `src/renameCharacterModal.ts` | Renaming a character: finding every place to change, and the dialog |
| `src/fountain/titlePage.ts`, `src/freezeDraft.ts` | Freezing drafts: reading and rewriting title-page keys, and the freeze dialog |
| `src/fountain/cuts.ts`, `src/cutsCommands.ts`, `src/editor/cutHistory.ts` | Cuts: the cuts file's format and order, the commands, and keeping the cuts file (and line bank) in step with undo |
| `src/fountain/lineBank.ts`, `src/lineBankCommands.ts` | The line bank: its format, and adding and putting in lines |
| `src/fountain/insert.ts` | Putting text in at the cursor as a phrase or a paragraph, for restored cuts and the line bank |
| `src/fountain/scenes.ts`, `src/sceneCommands.ts` | Scenes: moving, splitting, merging and renumbering them, the jump commands, and their dialogs |
| `src/fountain/compare.ts`, `src/changes.ts`, `src/changesView.ts` | Changes since a draft: matching scenes and lines, finding and reading a play's drafts, and the Changes tab |
| `src/editor/changeTint.ts`, `src/sideBySide.ts` | The tint on changed lines, and scrolling a draft side by side with the script |
| `src/fountain/alternates.ts`, `src/alternateCommands.ts` | Alternate lines: finding a speech's alternates and switching them, and the commands |
| `src/fountain/passes.ts`, `src/passes.ts` | Pass checklists: the passes note's format, and ticking scenes from the outline and as they change |
| `src/fountain/scriptNotes.ts`, `src/scriptNotesView.ts` | The Script notes tab: finding notes and their prefixes, ticking them off, and the tab |
| `src/fountain/records.ts`, `src/records.ts`, `src/recordModal.ts`, `src/recordCommands.ts` | Records of the play: record notes and `Records.base`, the records folder, and the commands and dialog records are added with |
| `src/fountain/checks/`, `src/checks.ts`, `src/checksView.ts`, `src/editor/checkMarks.ts` | Checks: each check, running them and remembering dismissed findings, the Checks tab, and the marks in the editor |
| `src/fountain/pauses.ts`, `src/pauseWordsModal.ts` | Pause words: finding them in a script and timing them, and the settings page for them |
| `src/fountain/parser.ts` | Fountain parser, ported from fountain2pdf, with source positions |
| `src/fountain/inline.ts` | Inline emphasis and links |
| `src/pdf/revisions.ts`, `src/rehearsal.ts` | Rehearsal pages: the locked pages and laying out revised pages, and locking, unlocking and issuing in Obsidian |
| `src/fountain/tableRead.ts`, `src/tableRead.ts`, `src/editor/readMark.ts` | Table read: what's read and in which voice, the dialog and reading aloud, and the highlight on the lines being read |
| `src/fountain/targets.ts`, `src/targetCommands.ts` | Runtime targets: reading and writing them, and setting them |
| `src/fountain/readings.ts`, `src/readThrough.ts` | Read-throughs: the readings note and calibrating the estimate, and timing a reading |
| `src/editor/typewriter.ts`, `src/sprint.ts` | Typewriter mode and sprints |
| `src/writingLog.ts`, `src/fountain/writingLog.ts`, `src/editor/writtenBy.ts` | The writing log: counting what each edit wrote, keeping the counts until they're logged, and the log note and daily note line |
| `src/fountain/goals.ts` | Goals: the target date and the pace to the runtime target |
| `src/writingView.ts`, `src/fountain/writingStats.ts`, `src/charts/calendarChart.ts` | The Writing progress tab: the tab, its figures by month and by draft, and the calendar of writing days |
| `src/fountain/stage.ts`, `src/onStage.ts`, `src/fountain/checks/entrances.ts` | Who's on stage: finding entrances and exits, the status bar and command, and the Entrances and exits check |
| `src/fountain/cast.ts` | The smallest cast and sharing out the parts |
| `src/fountain/breakdown.ts`, `src/breakdownCommand.ts` | Writing the cast list and scene breakdown, and the command |
| `src/fountain/castingBreakdown.ts` | The casting breakdown: reading the Characters list, and writing the note |
| `src/export.ts` | Export to PDF in Obsidian: the export dialog and saving the PDF |
| `src/pdf/sides.ts`, `src/fountain/cueScript.ts`, `src/sidesExport.ts` | Sides and cue scripts: the grey band behind the speeches, the PDF's name, the cue script as Fountain, and the dialog |
| `src/fountain/pack.ts`, `src/pdf/pack.ts`, `src/packExport.ts` | The submission pack: its parts and the Markdown written for them, laying it out with its own page numbers, and the dialog |
| `src/fountain/documents.ts`, `src/documentExport.ts` | Export script report, Export casting breakdown and Export synopsis: the formats each comes in, remembered, and the dialog |
| `src/pdf/style.ts` | The `PlayStyle` type: every setting a house style controls |
| `src/pdf/styles/` | The built-in styles |
| `src/pdf/layout.ts` | Turns a parsed script into pages, ported from fountain2pdf's engine |
| `src/pdf/paragraph.ts`, `blocks.ts`, `flow.ts` | Line breaking and pagination, matching reportlab's so pages break where fountain2pdf's did |
| `src/library.ts` | Plugin settings, and loading styles and fonts from the vault folders |
| `src/setupPlan.ts`, `src/setupCommand.ts` | Set up play: which folders to make and the first script, and the dialog and first-run notice |
| `src/settings.ts` | The settings tab |
| `src/pdf/userStyles.ts` | Style files of your own: the schema of every setting, validation and `extends` |
| `src/pdf/vaultFonts.ts` | Reading font files and choosing a family's faces |
| `src/pdf/model.ts` | The laid-out document: pages of positioned text, rules, links and pictures |
| `src/pdf/fonts.ts`, `render.ts` | Font metrics, and drawing the pages with pdf-lib |
| `src/files.ts` | File helpers, such as picking a name for a new script |
| `src/import/pdfText.ts`, `model.ts` | PDF import: reading a PDF's runs of positioned text with Obsidian's PDF.js |
| `src/import/textLines.ts` | PDF import: runs into printed lines and columns, and page furniture (page numbers, headers, (MORE)) taken out |
| `src/import/fromPdf.ts`, `importPdf.ts` | PDF import: working out the layout and writing the Fountain, and the command |
| `src/fountain/links.ts`, `src/editor/links.ts` | Links to notes: finding them, rename edits, and opening and previewing them in the editor |
| `src/linkedNotes.ts` | Linked notes in the vault: following renames, the frozen draft's copy, and reading them for the PDF |
| `src/pdf/markdown.ts`, `src/pdf/appendix.ts`, `src/pdf/images.ts` | The appendix of linked notes: reading Markdown, laying it out, and reading pictures' sizes |
| `src/obsidianConfig.ts` | Reads Obsidian's editor settings, such as **Show line number** |
| `tests/` | vitest tests |
| `docs/` | The documentation site (Starlight) |

## Branches and releases

- **`dev`** is where work happens. Commit or merge feature branches here.
- **`main`** holds released versions only. Every commit on `main` is a release.

To cut a release:
1. On `dev`, move the **Unreleased** entries in [CHANGELOG.md](CHANGELOG.md) under a new version heading with today's date.
2. Bump `version` in `manifest.json` and `package.json`. Add the version to `versions.json`, mapped to `minAppVersion`.
3. Run `npm test` and `npm run build`, then commit.
4. Merge `dev` into `main`, and tag the merge with the bare version, e.g. `0.1.0`. Obsidian requires the tag to match `manifest.json` exactly, with no `v` prefix.
5. Push `main` and the tag. The **Release** workflow then builds the plugin from the tag, attests the provenance of `main.js`, `manifest.json` and `styles.css`, and publishes the GitHub release with them attached and that version's changelog section as its notes. It stops if the tag doesn't match `manifest.json` or the changelog has no section for it.

## License

[MIT](LICENSE)
