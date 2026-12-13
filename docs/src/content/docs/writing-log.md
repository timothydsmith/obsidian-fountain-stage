---
title: "Writing log and goals"
description: "Words written and time spent typing, day by day, a daily word goal, and the pace to a runtime target."
---

Fountain Stage keeps a record of your writing as you go, with nothing to start or stop: a note beside the script, `Script - Writing log.md`, with a row for each day you write.

| Date | Words | Minutes |
| --- | --- | --- |
| 12 December 2026 | 845 | 70 |
| 13 December 2026 | 312 | 45 |

- **Words** are the words added to the script that day, less the words taken out, as a [sprint](../focus/) counts them. A day of cutting can come out below zero.
- **Minutes** are time spent typing in the script. A pause of up to 5 minutes between keystrokes counts, as time spent thinking; a longer one stops the clock until you type again.
- Edits made by commands, such as renaming a character or cutting a scene, count as words but not as typing time.
- Only the play counts: not the title page, so setting a target or a draft number isn't writing, and not frozen drafts, cuts files or the line bank.

The note is kept up to date about once a minute while you write, and when you switch away from Obsidian. It's an ordinary note, so it syncs with the script. If you write on a phone and a computer, each adds its own words and minutes to the day's row, so the two add up. Anything else you write in the note stays.

## Goals and pace

Set a **Daily word goal** in Fountain Stage's settings, under **Writing log and goals**, and the status bar shows today's words in the script against it: "312 / 500 words today". Without a goal it shows "312 words today" once you've written something. Hover over it for the minutes spent typing too. During a [sprint](../focus/), the sprint's strip shows today's words as well, which is handy on a phone, where there's no status bar.

Give the play's [runtime target](../runtime/#targets) a date to reach it by, and the status bar gives the pace when you hover over the runtime or today's words: "78 days to 1 March 2027, 14 s a day (about 35 words)". It's the runtime still to write, spread over the days left, today included. If the play runs over its target, it's what to cut a day.

## In the daily note

Turn on **Add to the daily note** in Fountain Stage's settings, under **Writing log and goals**, to keep a line for the script in today's daily note as well:

```markdown
- [[Still - Writing log|Still]]: 312 words, 45 min
```

The line links to the writing log, and is updated in place through the day, so there's only ever one for the script. It uses the folder and date format of Obsidian's Daily notes core plugin, which needs to be on. Fountain Stage only writes to a daily note that's already there, since making one, from your template, is the Daily notes plugin's job.
