# Next session

Production baseline for the December 17 cycle: `fa17a75a54f798a36ec16a0a67fd9e20fb345174` (PR #4, Pages #169, shell v180). Tested PR #4 tip `0c4dd650e9cce1bc4c9aeda2bbf8779f9f0b52e0`; 571 passing in America/New_York and UTC. Reconstructed main and reran both baselines before starting this cycle.

Branch `dot/capture-review-dec17`: the commit containing this handoff checkpoints tested shell v181, 576 tests passing in each zone. It contains a single capture/recovery batch. Verify remote main and GitHub Pages separately; this note is not a deployment claim. Continue from this commit or its verified merge without redoing the batch. See IMPROVEMENT_LOG.md and METRICS.md for exact outcomes.

Next: verify split review on installed iPhone with VoiceOver and large text, and check physical Files receipt with synthetic entries only. Investigate a focus fallback when a date checkbox is rebuilt during a midnight resume; do not take focus from unrelated controls. Reproduce before changing. Keep single-note capture, plans, offline shell and backup format intact.

Local gates: `TZ=America/New_York node --test tests/*.test.cjs` and `TZ=UTC node --test tests/*.test.cjs`.
