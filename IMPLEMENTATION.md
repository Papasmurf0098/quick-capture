# Quick Capture implementation checkpoints

The [first release](https://github.com/Papasmurf0098/quick-capture/pull/1) includes the 18 optional Focus, planning and review tools documented in the [user guide](README.md). The starting commit is [407b492](https://github.com/Papasmurf0098/quick-capture/commit/407b4920895c52dced9583aa5f893f65357b4737). All 491 baseline tests passed in New York time.

## Follow-up work

Each checked item below is included in the same commit as its code and tests. The commit history records each version. During development, use the latest commit on `codex/quick-capture-continuity`. After merge, use `main`.

- [x] Recover unfinished pause notes on Today and in Paused & parked. Keep drafts separate by task and check for competing edits. Five additional tests cover reload, export, multiple tasks, concurrent editors, completion and failed saves.
- [x] Use an upcoming departure or an explicit stop time in What fits? Account for getting ready and closing windows. Seven additional tests cover full minutes, events, midnight, wake-up, manual overrides and missed closing times.
- [x] Download a single calendar event from a confirmed reminder or use the clipboard or Shortcut. Seven additional tests cover event structure, escaping, date validation, privacy and time selection.
- [ ] Verify the full suite in New York time and UTC and check the changed files against GitHub before merging.

## How to resume

Read this file and the latest commit, then run `node --test tests/*.test.cjs`. Continue with the first unchecked item. Keep each change deployable from the repository root. Update the version of changed cached files in both `index.html` and `sw.js`. Keep task and draft content on the user's device. Use synthetic test fixtures only.

For release verification, check the Pages workflow for the merge commit. Physical iPhone testing is separate from the simulated browser tests. Check Home Screen offline launch, VoiceOver, the software keyboard, calendar import and notification behavior on hardware when available.
