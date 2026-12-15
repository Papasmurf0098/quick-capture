# Next session

Baseline: `aff4cafdb746e22e14fbd8c486ab7c2f0ba7f25c` (PR #3), cache v175, verified live before the session. Baseline 552 tests in each time zone.

Development branch: `dot/recursive-inbox-review`. Five completed recursive cycles are recorded in [IMPROVEMENT_LOG.md](IMPROVEMENT_LOG.md). Latest code checkpoint is the latest commit on that branch, shell v180: safer batch filing and Undo; one previous offline cache; same-tab draft recovery; 30 initial Search cards; safe resume after cross-tab changes. Local test gate: 571 passing in America/New_York and UTC, no known failed tests. GitHub branch is intended to match the locally tested tree; verify matching file hashes and current main/Pages before making changes. GitHub Pages history is separate from the tested commit.

Next useful work: verify large text, dictation, Focus and VoiceOver on a real Home Screen installation. Reproduce keyboard obstruction or a lost navigation position before redesigning. Do not add another dashboard, auto-pick priorities, or claim sync. Single-task files and calendar exports are deliberate, independent actions. Data remains local; old offline assets are kept for just one previous usable version. See [BACKLOG.md](BACKLOG.md).

Development: run `TZ=America/New_York node --test tests/*.test.cjs` and `TZ=UTC node --test tests/*.test.cjs` after every meaningful batch. Use synthetic notes only. Once Pages publishes a merge, compare the deployed shell and worker with that commit, then use a desktop or iPhone smoke test as available.
