# Quick Capture roadmap

Goal: get a thought out of your head quickly, then see today's chosen priorities, deadlines and the next action for long-term goals. Local storage is not a backup. Keep the public GitHub Pages URL, offline operation and three user-chosen priorities.

- Shipped foundations and QC-1–36: see [implementation checkpoints](IMPLEMENTATION.md) and [user guide](README.md). These include Focus/return notes, departure planning, What's fits, routines, deferral review and one-task manual transfer; do not rebuild them as new features.
- Current direction: simplify handoffs between existing tools before adding dashboards. The recursive Inbox pass addresses ambiguous long notes, protective filing and safe Undo. See [log](IMPROVEMENT_LOG.md) for tested changes, [metrics](METRICS.md) for limits and [next session](NEXT_SESSION.md) for the handoff.
- Next priorities: protect interrupted work and offline upgrades; validate the installed iPhone app at larger text and with VoiceOver. Only add a shortcut when it measurably reduces steps or prevents errors.
- A conditional push nudge or automatic device sync is not supported by this static deployment. Existing opt-in calendar exports remain an independent path; do not present them as native Quick Capture notifications.

See [prioritized backlog](BACKLOG.md) and [research](RESEARCH.md).

December 17: pause checkpoints now lead directly into temporary Focus without using a Today slot. Retain the original-list path for edits and preserve explicit priority choices.

- v304: Restore can recover a newly imported legacy item with a missing ID. Existing data and ambiguous old links are not rewritten. Native Files and installed-offline checks are still open.

- What fits now shows an initial 20 matching tasks when you include a long unplanned list. Reveal more in the same order; returning from temporary Focus restores the expanded matches without changing the plan.
