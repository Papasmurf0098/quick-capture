# Quick Capture: next session

## Verified product baseline
- [main at v303](https://github.com/Papasmurf0098/quick-capture/commit/39616abffd969f4fd44562e3b20c3f07f160605d), [PR #131](https://github.com/Papasmurf0098/quick-capture/pull/131), Pages run 50567340741, [live app](https://papasmurf0098.github.io/quick-capture/).
- Reconstructed Dec 20 UTC. Baseline: 1,105 tests passed separately in America/New_York and UTC. No unfinished application branch from this audit. This checkpoint updates documentation only; there is no v304 app release.
- v303 makes Fresh start show the soonest closing window; missed overnight leave times for future-date events are folded separately while the arrival is upcoming. It does not change priorities.
- v302 defers building folded progress history; exact note Search was verified in phone-width Chrome. v301 keeps the opt-in Last opened cue tied to the original task and protects recent cues from an older tab’s Forget action. Local task data and backup format are unchanged.

## Resume here
1. Re-read remote main, inspect changed code/docs and open work, and run both local test gates:
   - `TZ=America/New_York node --test tests/*.test.cjs`
   - `TZ=UTC node --test tests/*.test.cjs`
   - `node scripts/update-offline-digests.cjs --check`
2. See the latest [decision audit](BACKLOG.md#dec-20-decision-audit-v303). The first code candidate is an imported note with a blank ID. Reproduction: `load([])` in the Node harness, preview and confirm a synthetic Short-term row with `id:""`, then try to select it in Tomorrow. The blank ID collides with the placeholder. Before patching, prove stable identity across duplicate and legacy imports; never reject an otherwise readable old backup just to fix this. No repair is implemented yet.
3. Next distinct checks: native Files synthetic restore, installed offline upgrade, VoiceOver and keyboard, and main-thread backup parse profile. Do not claim physical iPhone, Dynamic Type, Files or offline upgrade verification from desktop fixture results.
4. Keep one-tap capture, static GitHub Pages, no backend, locally stored records and up to three manually chosen Today priorities plus a separate Tomorrow plan. Ready to check is an in-app cue only; conditional daily notification remains unresolved.

## History and architecture
[Implementation](IMPLEMENTATION.md) · [Release log](IMPROVEMENT_LOG.md) · [Metrics](METRICS.md) · [Research](RESEARCH.md) · [Roadmap](ROADMAP.md). The [complete earlier handoff](https://github.com/Papasmurf0098/quick-capture/blob/39616abffd969f4fd44562e3b20c3f07f160605d/NEXT_SESSION.md) remains in Git. Keep this file a current checkpoint rather than copying every release into it.
