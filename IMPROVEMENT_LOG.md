# Improvement log

## December 15, 2026 · Cycle 1: Read, file and recover

Baseline: PR #3 / `aff4caf`, live worker v175, 552 tests each in New York and UTC. No open GitHub issues or PRs found. The desktop browser opened the published Today view. Existing advanced changes are accounted for in IMPLEMENTATION.md.

A long note in File several could show only its opening words. Added **Read full note** with the original line breaks, without leaving the batch or changing selections. Bounded names identify each field for screen readers. Added the same task-details protection to both filing modes. Added a single **Undo filing**, preserving all original fields; it expires at the next save and refuses stale-tab writes. No changes to storage keys, entry schema, backup format or manual priorities. Cached shell v176.

Four synthetic regression tests reproduced the gaps before implementation, then passed; full 556-test suite exercised both time zones. Wider evidence, decisions and limits are in RESEARCH.md and METRICS.md. Actual deployment confirmation is separate from these tests.
