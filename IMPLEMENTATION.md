# Quick Capture implementation checkpoints

The [first release](https://github.com/Papasmurf0098/quick-capture/pull/1) includes the 18 optional Focus, planning and review tools documented in the [user guide](README.md). The starting commit is [407b492](https://github.com/Papasmurf0098/quick-capture/commit/407b4920895c52dced9583aa5f893f65357b4737). All 491 baseline tests passed in New York time.

## Follow-up work

The checkpoint commits keep code, tests and instructions together. During development, use the latest commit on `codex/quick-capture-continuity`. After merge, use `main`.

- [x] Recover unfinished pause notes on Today and in Paused & parked. Keep drafts separate by task and check for competing edits. Five additional tests cover reload, export, multiple tasks, concurrent editors, completion and failed saves.
- [x] Use an upcoming departure or an explicit stop time in What fits? Account for getting ready and closing windows. Seven additional tests cover full minutes, events, midnight, wake-up, manual overrides and missed closing times.
- [x] Download a single calendar event from a confirmed reminder or use the clipboard or Shortcut. Seven additional tests cover event structure, escaping, date validation, privacy and time selection.
- [x] All 510 tests passed in both America/New_York and UTC on Node 24. The nine changed files at the last code checkpoint matched the tested copies.

| Checkpoint | Tests passing | Offline cache |
| --- | ---: | --- |
| [Pause recovery](https://github.com/Papasmurf0098/quick-capture/commit/adeba2cdf9287daf8d2632a1266dd577c9229ea9) | 496 | v165 |
| [Departure planning](https://github.com/Papasmurf0098/quick-capture/commit/c23ff7e889dfbccf63838d1019431ed709e5315d) | 503 | v166 |
| [Calendar file](https://github.com/Papasmurf0098/quick-capture/commit/f25c544b3a6bd7af09e1f8e22baa3fb752e6cce2) | 510 | v167 |

## How to resume

Read this file and the latest commit, then run `node --test tests/*.test.cjs`. The implementation checklist above is complete. Keep each change deployable from the repository root. Update the version of changed cached files in both `index.html` and `sw.js`. Keep task and draft content on the user's device. Use synthetic test fixtures only.

For release verification, check the Pages workflow for the merge commit. Physical iPhone testing is separate from the simulated browser tests. Check Home Screen offline launch, VoiceOver, the software keyboard, calendar import and notification behavior on hardware when available.

## Second roadmap · QC-19 through QC-36

Work continues on `codex/quick-capture-next-18` until merged. Each checked item has code and tests in the repository. Run `TZ=America/New_York node --test tests/*.test.cjs` and repeat with `TZ=UTC`. Use the next unchecked item when resuming.

- [x] QC-19 · **Can all three fit?** An unknown estimate stays unknown. Previewing a combination leaves all three picks intact.
- [x] QC-20 · **Take a detour** After two switches and a reload, return in reverse order. Skip finished tasks and keep Today’s three slots intact.
- [x] QC-21 · **Reusable routines** Reopening continues the same run. Starting a new run resets the checks and creates no Inbox clutter.
- [x] QC-22 · **What if my shift moves?** Cancel leaves the plan untouched. Confirming changes only the selected event. Task deadlines stay fixed.
- [x] QC-23 · **Work backward from Friday** Missing durations, a cycle or an impossible schedule produce an explanation. Suggested starts stay separate from deadlines.
- [x] QC-24 · **While I wait** On a late return, show the original job first. Never infer the export succeeded or mark either task done.
- [x] QC-25 · **Open my workspace** Without a connection, the saved instructions remain readable. You can start or finish even with a missing link.
- [x] QC-26 · **Progress by units** Undo can correct a mistaken count. Reaching twelve offers Mark done and waits for confirmation. A new repeat begins at zero.
- [x] QC-27 · **Still on this?** Off by default. One check per session, no recurring prompts after dismissal and no delayed pile of alerts after unlocking.
- [x] QC-28 · **Scan a place** An unknown code opens a neutral chooser. Scanning never checks off a step or reveals someone else’s checklist.
- [x] QC-29 · **Next time we talk** Marking a topic discussed leaves the underlying promise open. No contacts are imported and nothing is sent automatically.
- [x] QC-30 · **Where I left it** Show “last recorded” and the date. Changing a location supports Undo. Similar item names stay separate unless explicitly joined.
- [ ] QC-31 · **Choose between two** Use at most three comparisons. Show deadlines and blockers. A full Today list still requires a deliberate swap.
- [ ] QC-32 · **I already wrote this** Distinct dates, separate occurrences and conflicting goals remain visible. Grouping is reversible and never marks either task done.
- [ ] QC-33 · **What keeps getting in the way?** Only deliberate deferrals count. Midnight, ignored prompts and app absences never count. Dismissal silences that item.
- [ ] QC-34 · **Did I already do it?** Done remains one tap. A new repeat never inherits an old confirmation. Separate user-reported evidence from verified outcomes.
- [ ] QC-35 · **Check the result later** Double taps create one follow-up. Undo never silently deletes an edited follow-up. A check date stays separate from the original deadline.
- [ ] QC-36 · **Continue on my Mac** An unrelated note never appears in the file. A changed original shows a conflict preview. A repeated import creates no duplicates.
