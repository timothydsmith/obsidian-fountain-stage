---
title: "Records of the play"
description: "Submissions and their deadlines, readers and development history, kept as notes and shown as tables in a base."
---

Fountain Stage keeps the play's records as Markdown notes with properties: one note for each submission, reader or event. Obsidian's Bases core plugin shows them as tables, which you can sort, filter and edit in place, on a phone too.

## Where they're kept

Records go in the **Records folder**, set in Fountain Stage's settings (`Records` by default, and made by [Set up a play](../setting-up/)). Each kind has a subfolder: `Submissions`, `Readers` and `Development history`. With one play per vault, they're all the play's records. Anything a property doesn't hold, such as what a theatre asked for or how a workshop went, goes in the note itself.

## Submissions

**Add submission**, from the command palette, records the play sent, or to send, to a theatre, company or competition. It asks for:

- **To:** the theatre, company or competition.
- **Status:** Planned, Sent, Longlisted, Shortlisted, Accepted, Declined or Withdrawn. Change it in the base as things move on.
- **Deadline** and **Sent:** dates, either left blank if there isn't one yet.
- **Draft:** the frozen draft sent, the newest to start with. With a script open, it lists that play's drafts. The record links to the draft, and to its PDF if there's one beside it in the drafts folder.

The record is a note in `Submissions`, named for where it went and the year (`Bruntwood Prize - 2027`), with a Notes heading for anything else: what they asked for, who to contact, what came back. It opens once it's made. Submissions still Planned show in the base's Deadlines view until their deadline passes.

## The records base

**Open records**, from the command palette, opens `Records.base` in the records folder, making it the first time. It has a table for each kind of record:

- **Submissions:** where each went, its status, deadline, the date it was sent and the draft sent, latest deadline first.
- **Deadlines:** submissions still Planned whose deadline is today or later, soonest first.
- **Readers:** who has which draft, when it went, and when their feedback came in.
- **Development history:** readings, workshops, showings and productions, latest first.

The base is yours once it's made: add columns, change the sorts or add views, and Fountain Stage leaves it alone. Delete it to have **Open records** make a fresh one. If Bases is turned off, **Open records** says to turn it on in **Settings → Core plugins**.
