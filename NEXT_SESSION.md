# Next session

Baseline: main `aff4cafdb746e22e14fbd8c486ab7c2f0ba7f25c` (PR #3), cache v175. Published index and worker matched that checkout. 552 tests passed in New York and UTC.

Development branch: `dot/recursive-inbox-review`. Cycle 1 adds full-note batch review, meaningful control labels, consistent filing safeguards and atomic Undo. Cycle 2 retains one previous working offline cache for older open pages and lets current assets fall back to the network on cache-read errors. Cycle 3 covers interrupted capture text within the same tab and offers an explicit clipboard fallback without touching the shared draft. Cycle 4 bounds the initial Search result list, with explicit Show more/Show all and retained return focus. Cache v179. 568 tests in both time zones; no known failed test. A successful suite doesn't prove publication. Check the associated PR and GitHub Pages run independently.

Next: verify that cross-tab filing refreshes preserve unchanged work without relying on stale selections. Don't change entry schema, manual priorities or backup formats. Use disposable synthetic data exclusively.

Run `TZ=America/New_York node --test tests/*.test.cjs`, then `TZ=UTC node --test tests/*.test.cjs`. Check actual iPhone hardware and VoiceOver separately. [Backlog](BACKLOG.md) has the next candidates.
