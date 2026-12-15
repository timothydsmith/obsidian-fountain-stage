---
title: "Records of the play"
description: "Submissions and their deadlines, readers and their feedback, and development history, kept as notes and shown as tables in a base."
---

Fountain Stage keeps the play's records as Markdown notes with properties: one note for each submission, reader or event. Obsidian's Bases core plugin shows them as tables, which you can sort, filter and edit in place, on a phone too.

## Where they're kept

Records go in the **Records folder**, set in Fountain Stage's settings (`Records` by default, and made by [Set up a play](../setting-up/)). Each kind has a subfolder: `Submissions`, `Readers` and `Development history`. With one play per vault, they're all the play's records. Anything a property doesn't hold, such as what a theatre asked for or how a workshop went, goes in the note itself.

Dates in records are the Date type, so a blank one shows a date picker in the note and the base. Adding a record gives its date properties (`deadline`, `sent`, `feedback` and `date`) that type, unless you've given one of them another type in your vault.

## Submissions

**Add submission**, from the command palette, records the play sent, or to send, to a theatre, company or competition. It asks for:

- **To:** the theatre, company or competition.
- **Status:** Planned, Sent, Longlisted, Shortlisted, Accepted, Declined or Withdrawn. Change it in the base as things move on.
- **Deadline** and **Sent:** dates, either left blank if there isn't one yet.
- **Draft:** the frozen draft sent, the newest to start with. With a script open, it lists that play's drafts. The record links to the draft, and to its PDF if there's one beside it in the drafts folder.

The record is a note in `Submissions`, named for where it went and the year (`Bruntwood Prize - 2027`), with a Notes heading for anything else: what they asked for, who to contact, what came back. It opens once it's made. Submissions still Planned show in the base's Deadlines view until their deadline passes. To send a submission pack with it, run **Export submission pack to PDF** with the record open: the pack is made from the record's draft and linked in its **Pack** property. See [Submission pack](../export/#submission-pack).

## Readers

**Add reader**, from the command palette, records a draft sent to a reader for feedback: who it went to, the frozen draft (the newest to start with), the date it went (today to start with), and the date their feedback came in, blank until it does. A reader who reads two drafts has a record for each.

The record is a note in `Readers`, named for the reader and the draft (`Jane Smith - Draft 3`), with a Feedback heading to write or paste what they say under. It opens once it's made. When the feedback comes in, set **Feedback in** in the base or the note. Their feedback stays in their record, not in the script; [script notes](../script-notes/) are your own.

## Development history

**Add development event**, from the command palette, records a reading, workshop, showing or production of the play: the kind, the date (today to start with), the venue, the people involved (type names with commas between them) and the frozen draft used.

The record is a note in `Development history`, named by date, kind and venue (`2026-11-20 - Reading - Soho Theatre`) so they list in order, with a Notes heading for how it went. It opens once it's made. The timings of a [read-through](../runtime/) are kept apart, in the readings note beside the script. The [submission pack](../export/#submission-pack) lists the events, newest first.

## The records base

**Open records**, from the command palette, opens `Records.base` in the records folder, making it the first time. It has a table for each kind of record:

- **Submissions:** where each went, its status, deadline, the date it was sent, the draft sent and its submission pack, latest deadline first.
- **Deadlines:** submissions still Planned whose deadline is today or later, soonest first.
- **Readers:** who has which draft, when it went, and when their feedback came in.
- **Development history:** readings, workshops, showings and productions, latest first.

The base is yours once it's made: add columns, change the sorts or add views, and Fountain Stage leaves it alone. Delete it to have **Open records** make a fresh one. A base made before 1.5.0 has no Pack column, since it isn't rewritten: add one from the base's Properties menu, or delete the base for a fresh one. If Bases is turned off, **Open records** says to turn it on in **Settings → Core plugins**.
