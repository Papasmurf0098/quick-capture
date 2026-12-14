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
