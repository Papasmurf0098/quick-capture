# Recursive audit backlog

Reconstructed on December 15, 2026 at baseline `aff4caf`. Scores are estimates, not measurements. Vector = benefit/cognitive relief/frequency/integration/reliability/accessibility/feasibility/originality (weights 25/20/15/10/10/10/5/5). Penalties are on the same 0–10 scale, for added complexity, maintenance, privacy and regression risk. Potential data loss outranks feature scores. All candidates target local GitHub Pages operation; none adds a server or sync. C = source-confirmed; H = hypothesis to validate first. Complexity (size), extra cognitive burden (load), risk are low (L), medium (M), high (H). Acceptance measures refer to synthetic inputs unless explicitly hardware.

| Candidate | Score / penalty | Evidence, implementation and benefit | Size / load / risk | Acceptance / measure |
| --- | --- | --- | --- | --- |
| Protect old open clients during offline update (C; cycle 2) | 8/6/4/8/10/6/5/5 minus 0.4 | Source: activation deletes old caches and routes only new version URLs. Keep bounded cache continuity for old exact-version assets. | M/L/M | Old shell gets exact old script offline; fresh shell remains current; storage bound; missing and unrelated assets don't substitute. |
| Recover a concurrent capture draft safely (C; cycle 3) | 9/9/5/8/10/8/6/5 minus 0.5 | Source: stale-tab warning says text only lives in the tab. Preserve a separate explicit copy path without overwriting shared draft. | M/L/M | Two distinct drafts, failed storage, reload and manual selection all covered; no implicit overwrite. |
| Read whole notes while batch filing (C; cycle 1) | 8/9/7/9/7/8/9/4 minus 0.1 | Offloading + observed truncation: expand the existing row in place and preserve its route across mode changes. | L/L/L | Distinguish two synthetic identical prefixes in one tap with zero selected routes lost. |
| Undo the most recent batch (C; cycle 1) | 8/8/6/9/9/7/8/4 minus 0.2 | No previous Undo for batch. Restore previous entries once, from the same page; reject stale writes. | L/L/M | One tap and one write restore dates, notes and choices; concurrent edits remain untouched. |
| Protect details in both filing modes (C; cycle 1) | 8/8/6/9/8/7/9/3 minus 0.1 | Same subject had different destination rules. Reuse task-context guard and show why Ideas cannot accept the batch. | L/L/L | Estimates or start cues cannot disappear from view after batch routing, rest unchanged. |
| Resume unchanged filing choices after a tab refresh (C; cycle 5) | 8/8/5/9/9/8/7/4 minus 0.3 | Previously reload closed the form and cleared every choice. Keep unchanged selections outside the editor, require explicit resume and review any changed note. | M/L/M | Keep one unchanged mixed route and clear two changed/missing choices; no automatic re-file and no writes on resume. |
| Keep newer active task tools visible after filing (C; cycle 5) | 8/7/5/9/9/7/8/4 minus 0.2 | New task workspaces, waiting notes, pause points and counts did not all trigger the guard. Treat them as task context in either mode. | L/L/M | New metadata routes to Short-term, untouched; plain notes still file to Ideas or Long-term. |
| Concise batch field labels (C; cycle 1) | 7/8/7/8/6/9/9/3 minus 0.1 | W3C; do not make a full dictated note the control name. Use stable ordinal and short excerpt. | L/L/L | Distinct labels, no full paragraph spoken as name, focus stays on disclosure; verify VoiceOver separately. |
| Capture Save above iOS keyboard (H) | 9/9/8/7/6/9/6/4 minus 0.5 | WCAG focus visibility; first test native keyboard/large text before altering layout. | M/L/M | Save reachable on 320 CSS px and actual iPhone; no new mandatory tap. |
| Return focus from nested tools (H) | 8/8/8/9/7/10/7/4 minus 0.4 | W3C; confirm which dialog closes onto body after a render and restore the opener or valid fallback. | M/L/M | Keyboard and assistive flow return to same item after Escape and save. |
| Resume note at original task (H) | 8/9/7/9/6/8/8/4 minus 0.3 | Ready-to-resume studies; compare existing Today, Focus and paused cards before exposing a missing cue. | M/L/M | One fewer drill-down where a cue is missing, no duplicate cue or auto-focus. |
| Improve overdue recovery (H) | 7/8/6/8/6/8/6/4 minus 0.3 | Fresh start already exists. Test whether the nearest actionable cue is hidden after a long break. | M/L/M | First actionable date easy to locate, no automatic date or plan mutation. |
| Clarify unknown time in What fits? (H) | 7/8/7/8/7/8/8/5 minus 0.2 | Clinical planning rationale; inspect existing groups and do not infer missing estimates. | L/L/M | Five-minute synthetic case distinguishes not estimated from doesn't fit without new required input. |
| Return to the same sorted review position (H) | 7/8/6/8/7/7/7/4 minus 0.3 | Reduce reorientation after a long break. Audit existing Weekly Review and search round trips first. | M/L/M | Open and return to a multi-page review with the same order and row focused. |
| Backup receipt clarity (H) | 8/6/5/8/9/8/8/3 minus 0.2 | WebKit quota and iOS downloads; check what wording currently implies before changing it. | L/L/L | Download requested and actual file receipt not confused, cancellation doesn't imply success. |
| Bound initial search results for a large collection (C; cycle 4) | 7/7/7/7/8/7/6/4 minus 0.5 | Synthetic 2,000-note query mounted all 2,000 cards; bound the initial list without changing the matcher. | M/L/M | 2,000 → 30 initial cards, total and order retained, full list still reachable; device latency not measured. |
| Return to goal after reviewing prerequisite (H) | 7/7/6/9/6/8/7/4 minus 0.3 | Existing goal and task cross-links: only build missing return path. | M/L/M | Zero lost goal or list filters after checking a prerequisite; no data changes. |
| One-task transfer preflight (H) | 7/7/5/8/9/8/7/5 minus 0.3 | Existing transfer preview versus backup. Test wording and cross-device round trip before adding UI. | M/L/M | Zero stray fields, no duplicate reimport, no sync implication. |

## Scenario coverage and remaining checks

Source and tests cover rushed morning via Today, large backlog via Inbox/filters and batching, five free minutes via What fits, interruption via Focus/pause/detour, loss of motivation via I'm stuck, approaching deadline via dated groups, forgotten obligations via Search and review dates, long absence via Fresh start, shifting work hours via departure preview, projects via linked next steps/milestones, low-energy evenings via Quiet view and capture, bedtime thoughts via one-field local draft, repeated postponement via optional deferral review, remembered completion via Done, and phone-to-Mac via explicit file transfer. These are capability checks, not observed user behavior. Simulated regression work this session focuses on indistinguishable dictated notes, stale saves and keeping plans intact; real hardware and the remaining hypothesis scenarios are not verified end-to-end.

December 17 checkpoint: completed keyboard entry to dated split review, stale-Save refocus, tab-close draft wording and backup/recovery request labels. For a subsequent pass, measure installed VoiceOver, larger text and Files receipt with synthetic entries; also test midnight resume when an optional date checkbox (not Save) already has focus.

December 17 follow-up: addressed midnight focus continuity when a date or Save is selected, plus Escape's exit order. Keep installed iPhone testing open. Next distinct workflow to investigate: use a synthetic interrupted task to check whether the return cue is visible without reopening its tools, especially with Today compact mode.

December 17 resumption cycle: the pause cue was already visible, so keep it; added direct Focus for an older paused task without adding it to Today. Next investigate return-to-origin when following a paused task from a long list and test actual iOS behavior. Avoid building another pause list.

December 17 paused-list follow-up: added exact item/heading return in v184; close, midnight, completion and Undo checked. Hardware focus behavior remains open. Move on to a distinct workflow, starting by reproducing any missing estimate explanation in What fits.

December 17 What fits cycle: verified missing estimates are already distinguished in counts but require leaving to edit. v185 adds an optional in-context estimate and preserves the time window. Next verify narrow touch layout and assess whether the combination view needs a similar shortcut without duplicating controls.

December 17 time-fit integration: confirmed the combination preview identified an unestimated priority but its task link left the preview. Scored in-context estimates 8/8/6/10/7/8/8/4 (7.6 weighted before a 0.2 regression/maintenance penalty). Reused the existing field and save path, so no new menu, storage, or guess about task length. Acceptance: no round trip to another view, unchanged time window/rank, explicit save; failed, stale and midnight writes must not discard the draft. Revisit only if real use shows confusion among several options.

December 17 calendar legibility: source and desktop Chrome confirmed the calendar used a seven-column grid, showing only day numbers and abbreviated counts until opening a date. Dates only adds a one-column option to the same month. Estimated 7/8/6/9/5/9/9/4 minus 0.2 (7.0 weighted net). One optional checkbox; no storage, no scheduling changes. Test exact counts, empty/leap months and original-item Back; measure hardware reflow separately.

December 17 initiation gap: “Try without saving” closed the small-move editor and lost the visible cue. Score 9/9/7/9/6/8/8/6 minus 0.3 (7.8 estimated net). Reuse existing Focus for a temporary cue, preserve original priority/route, clear on exit, and never add silent writes. Validate explicit completion/Undo and stale-state behavior. Research relevance: reduce rehearsal effort, not a clinical treatment claim.

December 17 capture continuity: the draft text survives a reload but checked dates in split review did not. Estimated 8/9/6/9/8/8/8/4 minus 0.3 (7.5 net). Resume on request in the existing control, only when exact draft text and dates agree. No shared choices, orders, or automatic writes; browsers that duplicate a tab can copy its temporary storage.

December 17 backup comparison: an old or divergent same-ID copy was skipped with only an aggregate count. Estimated 8/8/4/8/9/8/8/4 minus 0.2 (7.1 net). Add an optional read-only, bounded comparison of major visible fields without allowing overwrites. Check no-new results, locally clearable previews, zero write regressions and differing text after a long identical prefix.

December 17 goal continuity: the completion handoff only accepted newly typed wording, though the existing Long-term panel could choose an open linked task. Estimated 8/8/7/10/8/8/9/5 minus 0.2 (7.75 net). Let the existing handoff reuse the exact task with its deadline unchanged; preserve the option to write and keep that draft while comparing.

December 18: true conditional daily nudge remains blocked under the present deployment constraints; see RESEARCH.md's closed-app feasibility check. Before promoting a candidate, test an installed iPhone from a closed app (including while locked and across midnight): empty queue gives zero notifications; waiting queue gives one per local day; finishing the queue before the checkpoint suppresses delivery; no private entries or activity leave the device. Compare against the existing in-app count and keep the quiet default.

Dec 18 verified backup source: the normal Export button did not use the stale-storage check that protects writes. Estimated 9/7/5/9/10/8/9/3 minus 0.2 (7.5 net). Reuse Load latest entries only on mismatch; require no added decisions for ordinary export. Measure synthetic stale file count (zero), then export all current entries after explicit refresh. Keep readable-only export and exact original recovery for damaged data, with a distinct receipt.

Dec 18 adjustable field text: measured 32px label / 16px date fields at larger root in desktop Chrome. Estimated 8/7/5/9/5/10/9/3 minus 0.3 (6.85 net). Respect browser default text, preserve 16px form floor, replace fixed editor sizing without changing control dimensions at normal settings. Accept 32px label and field at doubled root, no document horizontal scrolling in tested 320px capture/date/search layouts; native controls and assistive technology remain separate checks.

Dec 18 preview ambiguous planning choices: harness-confirmed that two notes with identical first 100 characters needed a list round trip or a blind choice in Today or Tomorrow. Estimated 8/9/6/9/7/8/9/4 minus 0.2 (7.5 net). Reuse the collapsed read-only note design for one selected long/multiline candidate and show shorter selections as wrapping text. Acceptance: one disclose action, exact line breaks, no write before the Confirm action, zero extra controls for ordinary short notes, no silent plan mutations.

Dec 18 pause draft continuity: source and synthetic failure tests confirmed loss after closing an unpersisted competing draft or silently replacing an unreadable list. Estimated 9/8/5/9/10/8/7/4 minus 0.4 (7.45 net). Protect shared data on read failure and keep a separate same-tab copy for text that cannot be stored; fallback to selectable memory only. Acceptance: no task mutation or stale overwrites on conflict, exact recovery after same-tab reload, separate discard, and clear limits when storage is unavailable.

## December 18 major reassessment · v225

Scope: current deployed app, source, and 830 baseline tests per time zone. Estimated vectors use the weights above. Size / added mental load / regression risk are L/M/H. All candidates fit static GitHub Pages and preserve on-device data; installed-device checks need physical iPhone access. Evidence here is source-checked, synthetic or hypothetical, not a measurement of user benefit.

| Candidate | Vector − penalty = net | Size / load / risk | Finding and proposed change | Acceptance / measurement |
| --- | --- | --- | --- | --- |
| Validate impossible backup dates | 9/7/4/8/10/6/9/3 − 0.3 = 6.95 | L/L/M | Reproduced: impossible February dates and an empty ID pass new import. Separate calendar checks from legacy startup; define explicit repair first. | Real leap day and valid legacy files import; malformed optional dates are diagnosed without losing notes or overwriting tasks. |
| Count planned dates once per backup | 8/7/4/8/9/6/8/3 − 0.4 = 6.45 | M/L/M | Source: restore scans existing and incoming rows once per distinct planned date. Pre-count dates while retaining exact plan semantics. | Randomized exact comparison; benchmark 10k synthetic entries with 100+ date windows. |
| Recover competing parked thoughts | 9/8/5/9/10/7/7/4 − 0.4 = 7.35 | M/L/M | Source: Park a thought keeps conflicting text only in memory. Reuse the safety boundaries of pause and capture without touching the Inbox draft. | Both wordings survive the supported same-tab reload; normal Park remains one save and never creates duplicates. |
| Measure backup file read limits | 7/6/3/7/9/6/7/3 − 0.5 = 5.60 | M/L/M | Source: main restore reads the complete file before parsing. Establish a supported export ceiling rather than imposing arbitrary truncation. | Large supported files import intact; reject truly oversized files before a read or write with no partial parse. |
| Distinguish unavailable routine storage | 9/7/3/8/10/6/5/4 − 0.6 = 6.35 | H/L/H | Source: generic auxiliary reads conflate missing and unreadable. Reproduce loss in routines before changing shared storage abstractions. | Read failure plus available write cannot clear previous routines or progress. |
| Profile Search normalization | 8/7/7/7/7/7/6/4 − 0.3 = 6.75 | M/L/M | Hypothesis: per-keystroke text folding may dominate after earlier goal lookup and bounded rendering work. Profile before indexing. | Benchmark 5k synthetic entries and verify accent, edit, and completion matches are unchanged. |
| Protect keyboard composition shortcuts | 8/8/5/8/8/10/9/3 − 0.1 = 7.45 | L/L/L | Confirmed WebKit event shape and synthetic regression. Ignore composing keys in existing explicit Enter/Escape paths. Selected v226. | No unintended saves for isComposing or 229; plain Enter and Escape still work. |
| Return from I’m stuck to the real opener | 8/9/7/9/7/9/8/4 − 0.2 = 7.75 | L/L/L | Source and synthetic case: direct Focus opened Task tools on Back; child menus bypassed I’m stuck. Preserve the true parent route. Selected v226. | Focus shortcut returns to Focus and keyboard opener; child screens return one level and Task tools still returns there. |
| Keep the Quiet view toggle name stable | 7/8/8/8/5/10/10/3 − 0.1 = 7.40 | L/L/L | Source and W3C APG: changing both name and pressed state misdescribes a toggle. Preserve visible name and state. Selected v226. | Same visible/accessible name, correct persisted pressed state, no focus or preference lost. |
| Balance urgent and overdue in Fresh start | 8/8/6/9/7/8/9/4 − 0.4 = 7.15 | L/L/M | Source: a same-day appointment suppresses an overdue task if none is due today. Validate the older-clutter tradeoff first. | No automatic picks; compare one appointment and one deadline against existing flow; full overdue list remains reachable. |
| Exit an open pause sheet without re-entry | 7/8/6/7/5/8/8/5 − 0.4 = 6.50 | L/L/M | Source: blank Save & pause is blocked; exiting Focus is already possible after dismissal. A shortcut is only a hypothesis. | One fewer action if useful under interruption, with no cue lost, unchanged timer and plans. |
| Require a deliberate detour target | 7/8/4/8/7/8/8/4 − 0.3 = 6.55 | M/L/M | Source: detour defaults to the first eligible task. Test mistaken activation when choices resemble one another. | Choose an explicit task ID before Save & switch; quantify additional decisions and preserve timer/return path. |
| Check interrupted plans across midnight in Safari | 8/8/5/8/8/7/5/4 − 0.3 = 6.80 | M/L/L | Harness guards already exist; hardware hypothesis is page caching or suspension delaying focus refresh. | Installed synthetic midnight resume preserves draft and does not write a plan into a new day without consent. |
| Verify one-handed capture with native inputs | 9/8/7/7/6/10/4/4 − 0.3 = 7.30 | M/L/L | Desktop 320px fixture does not measure the native keyboard, dictation or VoiceOver. Use an explicitly available test install. | Record native Save visibility, exact wording, focus and taps. Do not claim before hardware. |
| Verify offline update on installed iPhone | 9/6/4/8/10/6/4/3 − 0.3 = 6.50 | M/L/L | Existing worker simulation verifies digests and bounded retention; actual Home Screen process lifecycle remains untested. | Open a synthetic test version offline, update online, verify correct shell and data offline using worker cache. |

Three compatible low-risk input and navigation fixes are selected. Backup calendar validation stays near the top; do not reject a legacy file wholesale without preserving readable notes or giving a clear recovery path. The conditional daily nudge is still a platform limitation, not a feature to silently substitute.

### Scenario pass at v225–226

Use only synthetic fixtures. The full suite covered the relevant form/state behavior where indicated; it did not observe distracted or low-energy people using the app.

| Situation | Existing entry point and remaining friction to test |
| --- | --- |
| Rushed morning | Today shows three manual choices plus dates; Fresh start’s one-deadline limit is worth comparing against buried overdue work. |
| Too many unfinished items | Inbox has bounded lists and explicit filing; check that loading another batch keeps the current note’s place. |
| Five minutes free | What fits already respects estimates and transitions; unknown estimates are visible rather than guessed. |
| Interrupted mid-task | Focus Pause, detour and saved return cues exist; direct Back and competing draft protection were inspected. |
| Motivation drops | I’m stuck suggests a small move or outcome without auto-planning; ensure Back does not open an unrelated panel. |
| Deadline approaching | Today, calendar, and opportunity windows already exist; test backup dates before trusting an imported deadline. |
| Forgotten obligation | Search and ready Inbox are explicit retrieval; no closed-app reminder assumed. |
| Long absence | Fresh start limits clutter; test an appointment alone against an older overdue obligation. |
| Unpredictable shift | Existing departure preview and What fits retain plans; real DST and phone suspension require separate rollout checks. |
| Large project | Linked next steps and milestones exist; performance candidate is measuring larger Search, not another goal view. |
| After-work exhaustion | Quiet hides counts and folds extras; stable name avoids making users decode a second label. |
| Bedtime capture | Capture has one field, keyboard shortcut and split preview; native keyboard/IME/dictation remain device gaps. |
| Repeated postponement | Existing deferral review uses neutral language and keeps dates/user priorities independent. |
| Uncertain completion | Done and Undo exist; date validation and old-file restore should not re-label a completion. |
| Switching iPhone and Mac | Explicit backup and task transfer are available; actual Files transfer and restoration are still unverified on iPhone. No sync promised. |

## Dec 19 re-audit, baseline v278
All proposals must remain static, local and offline. Size/load/risk are L/M/H. Scores below apply the existing weighted vector and subtract the listed penalty; they are estimates. C is source confirmed, R reproduced in synthetic tests, H still needs reproduction. Recent Fresh start returns, Inbox filing pages, and cancellable file reads are existing features, not candidates.

| Candidate and rationale | Vector − penalty | Size/load/risk | Acceptance and measure |
|---|---|---|---|
| Protect Focus timer bytes (R): unreadable was indistinguishable from empty; failed delete hid a still-saved clock. Use an exact snapshot and explicit damaged-record recovery. | 9/7/5/8/10/7/8/3 − .2 = 7.25 | M/L/M | Read/write failure and stale recovery leave original bytes; 0 entry/plan writes; recovery clearly separate. |
| Bound time spent validating very large backups (C): native read can cancel, parsing/validation remains synchronous. Profile and consider off-main-thread parse without format changes. | 8/7/3/7/9/7/5/4 − .5 = 6.10 | H/L/M | Measure long tasks and memory at real supported file sizes before selecting an approach. |
| Resume a chosen goal draft after tab loss (H): in-app drafts already survive navigation but not tab loss. Assess secure local recovery only if worth persistence. | 8/8/4/8/9/7/6/4 − .4 = 6.70 | M/L/M | An unchanged draft returns after reload; newer saved text never replaced; explicit dismissal. |
| Isolate physical iPhone keyboard/IME checks (H): desktop fixture does not verify native inputs. No product change before evidence. | 9/8/7/7/8/10/4/3 − .2 = 7.55 | M/L/L | Log launch context, taps, save visibility and exact native dictated/typed note in disposable install. |
| Test native offline upgrade lifecycle (H): worker mocks do not model suspended Home Screen app. Use disposable install, no real notes. | 9/7/5/8/10/7/4/3 − .2 = 7.05 | M/L/L | Verify two release versions, offline reload before/after upgrade, and exact original synthetic note. |
| Find a capture while filing a long list (C): File several now pages, but global Search cannot stage a filing choice. Test optional match view with explicit hidden-selection count. | 8/8/5/8/7/8/8/4 − .5 = 6.75 | M/M/M | Reach a deep note without paging, preserve selected items, and never move an unseen selection without clear confirmation. |
| Bound Long-term overview rendering (C): overview mounts one compact row per goal. Verify with a realistic large collection before reusing pagination. | 7/7/3/7/7/7/8/3 − .3 = 5.95 | M/L/L | Target initial 30 cards; deep links and Back remain exact. |
| Verify resuming selected drafts across clock rollback (H): forward-midnight coverage exists. Probe actual eligibility after manual clock/timezone change. | 8/7/3/8/9/7/7/3 − .3 = 6.45 | M/L/M | Move clock backward while filing; block stale selection without writing or losing unaffected choices. |
| Explicit timezone label in copied plan (H): shared text may be read elsewhere; time labels already exist for departure but not all copy surfaces. | 6/6/3/7/6/7/9/4 − .3 = 5.50 | L/L/L | Before proposing any label, show a reproducible ambiguity for a cross-zone deadline or departure. |
| Verify timer recovery alongside a paused task (H): v279 preserves the clock or reports a failed stop; measure whether combined copy still gives correct next action. | 8/7/4/8/9/8/8/3 − .3 = 6.75 | L/L/L | One sentence acknowledges saved pause and unchanged timer, never implies completion. |
| Preserve expected focus after backing out of modal on Safari (H): local Chrome and Node focus checks exist. Test Escape/close, VoiceOver rotor and visual viewport separately. | 8/8/7/8/6/10/4/3 − .3 = 7.10 | M/L/L | Expected control receives focus and remains visible for three representative modal routes. |
| Compare meaningful return cues in a skipped backup duplicate (H): comparison covers first-step/start cue, goal history and estimates; verify pause-note changes are distinguishable before adding fields. | 7/6/3/7/8/7/8/4 − .3 = 5.90 | M/L/M | Difference-only exact excerpt; original copy wins and no write occurs unless separately confirmed. |
| Verify malformed dependent IDs stay recoverable (H): prerequisite checks exist; import a missing dependency paired with a replacement ID and observe whether the user can act safely. | 8/7/3/8/9/7/6/3 − .4 = 6.30 | M/L/M | Missing link named without auto-relink or hidden plan changes. |
| Test undo after switching views with capture and review active (H): Undo guards exist per feature. Exercise two eligible receipts and tab changes without a new operation stack. | 7/7/5/8/8/7/8/3 − .2 = 6.55 | M/L/M | Old Undo never restores newer writes; active draft untouched. |
| Validate native conditional reminder limits (H, outside current implementation): in-app cue exists and is not push. Revisit only once a supported local, offline path is demonstrable. | 9/8/7/7/7/7/1/5 − 1.2 = 6.10 | H/M/H | A locked test device signals once only for waiting synthetic items, with no backend or notification substitution. |

Reliability outranks UX score. Selected v279 timer recovery because the existing loss was reproduced and a bounded, compatibility-preserving fix was possible. Timing and assistive-technology ideas remain hypotheses until the appropriate test platform exists.

## Dec 20 decision audit (v303)
R = reproduced with synthetic inputs, S = source-observed, H = hypothesis or hardware acceptance pending. Estimated vectors reuse the weights above; subtract complexity/privacy/maintenance/regression penalties. Size / added cognitive burden / regression risk are L/M/H. Every candidate here preserves the static offline/local design; device checks use disposable local test stores. An actual data integrity defect outranks estimated scores.

| Candidate and evidence | Approach and intended benefit | Vector, penalty, net | Size / Load / Risk | Acceptance or measure |
|---|---|---|---|---|
| Native capture and saved receipt reachability (H) | Test iOS typing and dictation at larger text plus VoiceOver; change only observed blockers | 10/8/9/9/7/10/4/3 − 0.20 = 8.20 | M/L/L | Measure taps, exact words and whether Save and its receipt are reachable. |
| Reload after an interrupted upgrade (H) | Test failed mixed-version install followed by clean update on a disposable Home Screen app | 9/7/5/8/10/8/4/3 − 0.20 = 7.15 | M/L/L | Record versions and exact saved note before/after; reopen offline both times. |
| Quiet-view entry after a long absence (H) | Compare existing Fresh start vs Today on an overloaded synthetic inbox with manual choices intact | 8/9/6/8/6/8/8/4 − 0.40 = 7.10 | M/L/M | Measure decisions and visible primary actions; add nothing unless navigation is simpler. |
| Reduced-motion and native focus check (H) | Run a keyboard and VoiceOver walkthrough for dialogs, disclosure and Back | 8/8/6/8/6/10/4/3 − 0.20 = 7.05 | M/L/L | Focus stays visible and returns to the correct launcher, with exact control labels logged. |
| Blank task ID accepted by import (R) | Repair only after defining stable identity across re-import, preserving note and legacy backups | 9/8/4/8/10/7/6/4 − 0.40 = 7.05 | M/L/H | Re-import the same file twice; task remains selectable, no duplicate and no entry lost. |
| Distinct verification of iPhone Files import/export (H) | Exercise actual Files picker and receipts; include cancel or unavailable file | 9/7/4/8/10/8/4/3 − 0.20 = 7.00 | M/L/L | Exact synthetic export returns on a different test store; cancel writes nothing. |
| Two independent draft contexts on iPhone (H) | Test capture and goal draft behavior after a tab is suspended or duplicated | 8/8/5/8/9/8/4/3 − 0.30 = 6.90 | M/L/M | The draft never attaches to a different saved entry; document session clone limits. |
| Return from expired departure review (H) | Check whether the fall-back focus is useful after arrival passes while the sheet is open | 7/8/4/8/8/9/8/4 − 0.20 = 6.85 | L/L/L | Back lands on meaningful Fresh start content with unchanged priorities. |
| Device handoff with conflicting backups (H) | Test real Files plus duplicate comparison on two disposable stores, no sync assumption | 8/7/4/8/9/8/5/4 − 0.30 = 6.65 | M/L/M | Existing local item and latest local plan win; differing imported copies stay reviewable. |
| Archived idea re-entry (H) | Check return location after opening an archived idea from a goal and then restoring it | 7/8/4/8/7/8/7/4 − 0.20 = 6.60 | M/L/M | Back returns to the same goal or explains a removed reference without writing again. |
| Completed repeat edit versus confirmation (H) | Test whether saving a confirmation then changing or restoring both copies is easy to understand | 8/7/4/8/9/7/6/4 − 0.30 = 6.60 | M/L/M | No saved confirmation or edited future task disappears; count actions to correct a mistake. |
| Large backup parse remains synchronous (S) | Measure parse/validation separately at realistic and stress sizes before considering a worker | 8/7/3/7/9/7/5/4 − 0.40 = 6.20 | H/L/M | Record input bytes, longest main-thread task, cancellation limits and unchanged previews. |
| Hidden completed-step history work (S) | Profile closed legacy history with many linked tasks; defer only if useful | 7/6/4/7/7/7/8/3 − 0.20 = 6.00 | L/L/L | Record mounted rows and timing; preserve history sorting and keyboard disclosure. |
| Cross-zone copied Today ambiguity (H) | Test a shared departure plan across time zones; add an explicit zone only if confusion is reproduced | 7/6/3/7/7/7/8/4 − 0.30 = 5.80 | L/L/L | Recipient can disambiguate a fall-back hour without cluttering date-only plans. |
| Multiple overnight missed departures (S) | Only consider a bounded disclosure for more if seeing one plus All dates is insufficient | 6/6/3/7/7/7/8/4 − 0.50 = 5.35 | M/M/M | First list still shows the open cutoff; count before adding any extra navigation. |

Decision: reproduce and design the blank-ID repair first among code changes. A synthetic Short-term note with an empty ID passed restore preview and saved verbatim; its Tomorrow selector value collided with the placeholder and could not be submitted. This is not evidence that current generated IDs are blank. Do not reject entire old backups or rewrite keys during unrelated startup. A stable import repair must prove legacy links and re-import behavior; defer implementation rather than ship uncertain identity changes. Hardware checks and a large-backup profile are parallel validation tracks, not blockers to stock use.

Scenario walk-through (source plus existing tests; not live users): rushed morning → Today/Fresh start; overloaded → Quiet view/Ready to check; unexpected five minutes → What fits?; interruption → Focus Pause/Resume; motivation loss → one smaller step; approaching due date → deadlines and Time window; forgotten obligation → follow-ups; return after weeks → Fresh start without auto-rescheduling; unpredictable shift → manual priority swap/Undo; big project → linked goal next step; exhaustion → capture or leave Focus without a note; bedtime idea → capture and same-tab draft; repeated postponement → optional review cue; uncertain completion → Done/confirmation; iPhone ↔ Mac → manual export/import. These paths exist. The unresolved work is robustness, device confirmation and reducing errors rather than cloning screens.

**v304 follow-through:** New blank-ID backup copies now receive a collision-free ID with an explicit preview; old on-device blank IDs and ambiguous links are untouched. Simulate native Files restore and profile main-thread backup parse next. Two old blank IDs in one file still follow the original first-copy rule rather than assuming distinct identity.

**v305 profiling follow-through:** Reduced measured main-thread preview planning ahead of exploring a worker. Parse and row validation are still synchronous; test actual Files flows before adding a file-size limit or worker. Keep cancellation/no-write guarantees and the existing backup format.

**v306 interrupt-and-resume follow-through:** Kept the current Focus trial move in the existing Pause flow, without automatically saving or changing priorities, an existing note, or an unfinished draft. The older no-note exit hypothesis is already shipped; don't add a second exit.

**v308 interruption follow-through:** Long paused/parked review now opens both sections in groups of 20, preserving the exact return position and the full-list review action. Existing no-note exit and v306 trial cue are already in the product. For the next cycle consider a different high-frequency workflow rather than another entry point to Paused & parked.

**v309 goal workflow:** Verified that opening full Long-term cards mounted every unlinked idea for each closed picker. Lazy construction removed those nodes before any disclosure; profile other closed goal controls only if the remaining measured work is material. Goal overview already opens in 30-row windows; do not rebuild it.

**v310 context follow-through:** Reproduced the archived idea return hypothesis. The original goal and overview are preserved, including after Restore; a replaced goal does not inherit the old route. Do not add a duplicate return button.

**v311 morning follow-through:** Fresh start shows the next arrival and keeps an earlier leave cutoff visible separately. Existing manual priorities and date editing stay unchanged. Do not add an alternate morning timeline solely to repeat this ordering.

**v312 follow-through:** The copied plan now includes arrival and leave times with local zone labels and the previous date for overnight departures. No new controls. Today and Fresh start share the same single-day arrival ranking; no need for a duplicate order setting.

**v313 Search follow-through:** The bounded text cache already avoids re-folding every loaded note on every query. Profiling showed avoidable character folding inside contextual snippets, now removed for ASCII. Do not add another index unless a measured warm-cache bottleneck warrants its memory cost.

**v314 storage audit:** Confirmed the optional experiment was a remaining path that confused read failure/damage with empty data, and could discard unfamiliar attempts. It now follows the retry-and-recovery pattern without changing good records. The existing guarded routines, trail, pairs, timer and deferrals should not be duplicated. Keep real device testing separate from synthetic filesystem checks.

**v315 offline follow-through:** Missing active shell can use a verified-structure v314 copy. Retained copies are checked for same-version shell references and readable core assets with expected media types; this does not restore notes or promise recovery after a full browser eviction. Next check the installed upgrade path on hardware. No second offline switch is needed.

### Dec 20 follow-up audit · capture, recovery and decisions (v316)

Evidence types: **R** reproduced in synthetic tests, **S** supported by source/fixture, **H** hypothesis requiring validation. Guidance for distinct labels and recoverable errors: [W3C COGA](https://www.w3.org/TR/coga-usable/). Scope, origin-wide eviction and the distinction from a partial offline copy: [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/). No clinical benefit or real usage inferred.

Rubric vectors are benefit/effort saved/frequency/integration/reliability/accessibility/feasibility/originality; apply directive weights and workload/privacy/regression penalty shown. All candidates can be validated on static Pages or hardware; no server. Complexity and change-risk ratings are estimates.

| Candidate and evidence | Vector − penalty | Size/risk | Acceptance and measure |
| --- | --- | --- | --- |
| Distinguish same-date split choices (R; implemented v316) | 8/8/5/8/8/10/10/3 − .2 = 7.40 | S/L | Two labels for two lines, both unchecked; count unique labels and verify same data. |
| Quiet repeated draft status (R; implemented v316) | 7/8/8/8/6/9/10/3 − .1 = 7.40 | S/L | Zero repeated assignments for steady status; recovery message still changes on error. |
| Expose oversize capture field error (R; implemented v316) | 7/7/4/8/8/9/10/3 − .1 = 6.80 | S/L | At 4,001 invalid; shortening clears. No text truncation or second step. |
| Cold start on actual Home Screen after upgrade (S) | 9/7/5/8/10/7/7/4 − .3 = 7.15 | M/L | Synthetic app installation and two releases; read existing note and capture offline without deleting personal store. |
| Native file restore/cancel (S) | 8/7/3/8/10/8/8/3 − .2 = 6.80 | M/L | Select synthetic backup via Files; cancellation performs zero entry writes, confirm exact count. |
| Native dictation draft interruptions (H) | 9/9/7/8/9/9/6/3 − .5 = 7.65 | M/L | Interruption and return preserve words; count duplicate or missing lines before proposing code. |
| Track draft cleanup failure without double capture (S) | 8/8/3/8/10/6/6/4 − .6 = 6.35 | M/M | Force cleanup failure after durable save; verify old copy warning and require confirmation only for provable duplicate. |
| Verify rollback in actual browser scope, not only VM (S) | 8/6/4/8/10/5/6/4 − .3 = 6.30 | M/L | Fixture demonstrates release-compatible offline home; record version and cached assets, no real entries. |
| Protect against full eviction with backup ergonomics (H) | 9/7/3/7/10/7/6/4 − .6 = 6.40 | M/M | Try concrete recovery workflow before requesting storage permission or adding nudges; count decisions. |
| VoiceOver split date traversal (S) | 8/8/5/8/7/10/6/3 − .2 = 7.10 | M/L | Read distinct label and relevant text for each checked date, including mid-list return; count unlabeled controls. |
| Oversize note from Ideas (S) | 6/6/3/6/7/7/7/5 − .6 = 5.15 | M/M | Explore one copy/reuse path only if observed; do not quietly convert Ideas to Inbox tasks. |
| Reduce time to find a priority among similar long notes (H) | 8/8/6/9/6/8/6/4 − .6 = 6.70 | M/M | Existing full-note preview first; record switches and wrong selection before changing picker. |
| Avoid stale date reorientation on return (H) | 7/8/4/8/8/8/7/4 − .4 = 6.50 | M/M | Existing date labels and review guards first; compare focus preservation on actual suspend/resume. |
| Retain user's place after a live storage retry (H) | 8/8/5/8/8/8/6/4 − .5 = 6.75 | M/M | Keep capture text and prior safe target; avoid silently replaying any writes; measure extra navigation. |
| Backup latency in native file picker (H) | 7/6/3/7/8/6/6/3 − .5 = 5.45 | M/L | Measure selected-file read plus preview; only consider worker/size changes if phone baseline warrants it. |

Scenario check (synthetic/source, not participants): rushed morning → Today priorities and appointments; overload → Fresh start/Quiet; five free minutes → What fits?; interruption → Pause and return; low motivation → first move; approaching deadline → dates and closing window; forgotten obligation → checks; weeks away → Fresh start; shift change → explicit swap; large project → goal step; exhausted or bedtime → one capture; repeated postponement → optional deferral; unsure completion → Done; switch phones → manual backup. v316 targeted capture and same-date review because evidence was readily reproducible. The highest-priority unresolved checks require real iPhone conditions, not more speculative UI.

**v317 follow-through:** Reproduced and addressed the capture-cleanup failure identified in the v316 audit. A same-tab receipt links to the verified original after cleanup failure, without deleting the old text or guessing from similar notes. Hardware and simultaneous storage-failure verification remain separate.

**v318 Today continuity:** Use the linked goal and return to the same chosen priority without scanning Today again. Preserve the existing milestone safety check and skip stale identities. No separate goal dashboard, automatic picks or new plan setting.

**v319 morning continuity:** Reproduced stale on-screen arrival ordering within the same day and refreshed it on return using the existing cards. Keep an open plain-text preview stable; opening or reopening gets current order. Do not add a repeating alarm or rebuild Today just to sort appointments.

**v320 foreground arrival consistency:** Existing v319 focus/return ordering also updates when the already-visible clock moves past a same-day arrival. No new timer, setting, reminder or automatic plan selection. Native view suspension remains a separate validation task.

**v321 targeted storage retry:** Reproduced lost place after rejected priority-goal shortcut and missing retry for a read failure. Reuses the exact task and goal identity check, with visible task or heading fallback, instead of a new dialog or replaying the previous action. Other storage retry paths retain their existing behavior.

**v322 five-minute scenario:** Measured 65 match buttons mounted for a long unplanned list. The bounded list shows the first 20 in the same order, keeps larger results reachable, and makes Focus return and duplicate wording work beyond the first batch. Investigate long conflict and deadline detail lists separately only if their distinct render costs warrant it.

**v323 backup continuation:** Protects the existing preview across a conflicting tab or read failure and recomputes only after explicit reload. This is not automatic synchronization or native Files picker testing.

**v324 timer integrity:** Reproduced an initial read failure causing destructive missing-task cleanup. Render is now read-only for timers. Completion compares the previously observed timer with what is currently saved before deleting it. No separate timer settings or new notification paths.

**v325 routine progress integrity:** Prevents an unreadable run from silently starting over or an unknown action counting as a reviewed step. Recovery records are local, manually downloaded, and distinct from template exports. Other valid routines stay usable.

**v326 next-day planning:** Show saved preparation, departure and arrival in the existing Tomorrow obligations section rather than another dashboard. Keep manual priorities unchanged. No new notification or guessed times for untimed dates.

## Dec 21 · Re-entry and reliability audit at v389

All candidates remain compatible with static GitHub Pages, offline and local data; hardware checks do not require a code release. Scores are estimates, vector in directive order, minus complexity/risk penalty. Risk column is engineering effort / cognitive burden added / regression potential. Repeated-damage work is a separate, fail-closed recovery design, not a release-ready patch.

| Candidate | Vector and net | Problem and approach | Risk | Acceptance and measurement |
| --- | --- | --- | --- | --- |
| Stop stale goal Focus (reproduced; v390) | 9/9/7/9/9/8/9/3 − 0.20 = 8.10 | A second-tab change opened old work. Compare the current snapshot, reload explicitly and restore the goal’s position. | Low / Low / Low | Changed or unreadable snapshot: zero stale starts/writes. Current: one tap. |
| Repeated damaged snapshots (reproduced) | 9/8/3/8/10/8/6/4 − 0.50 = 6.90 | Second damage blocks entry writes even after download. Expose both original copies and design an explicit safe path back to capture; keep preservation guard. | High / Low / High | Both exact byte streams available; quota/denial preserve originals; validate oldest fixture and no implicit reset. |
| Show which chosen priority advances the goal (hypothesis) | 8/9/8/10/6/8/7/5 − 0.30 = 7.70 | Already picked linked step can appear as two launch choices. Show exact priority relationship, preserve direct Focus handoff if useful. | Medium / Low / Medium | Synthetic morning: identify linked choice without leaving Today; no same-text false matches or rank mutations. |
| Cache dependency graph across unchanged views (source) | 7/7/7/8/7/6/8/3 − 0.20 = 6.65 | Support recreates graph on render. Profile immutable-array caching before changing implementation. | Medium / None / Medium | 10k-entry navigation: count builds and measure median; one rebuild after real update. |
| Keep folded weekly-review work lazy (source) | 7/7/6/8/7/7/8/3 − 0.30 = 6.50 | Folded groups still format earlier labels. Defer formatting to mounted rows. | Medium / None / Medium | Measure formatted rows and first-open duration; reveal/return labels and order identical. |
| Verify two-version offline rehearsal (untested hardware) | 8/6/4/8/9/8/5/3 − 0.30 = 6.40 | Loopback fixture exists; installed iOS behavior remains unknown. | Medium / None / Low | Read exact saved synthetic item through failed network and next successful release, no production data. |
| Native Files cancel and receipt (untested hardware) | 8/7/4/7/9/8/4/3 − 0.20 = 6.55 | Browser download request isn’t proof of a file. Use actual iPhone Files synthetic round trip before changing labels again. | Medium / Low / Low | Cancel writes nothing; complete round trip retains IDs, history and manual ordering. |
| Long dictation after interruption (hypothesis) | 9/9/7/8/9/9/6/3 − 0.50 = 7.65 | Composition guard exists; native background return and correction remain unmeasured. | Medium / None / Medium | Native keyboard: count missing or duplicate words, draft preserved; unchanged capture still one tap. |
| Large text and keyboard obscure Capture Save (hypothesis) | 9/8/7/7/6/10/5/3 − 0.40 = 7.20 | Root-font fixture is not native Dynamic Type and keyboard. Check existing reflow before altering layout. | Medium / None / Low | 320px and physical iPhone with keyboard: Save visible/reachable; zero new steps. |
| VoiceOver scan of unusually long morning lists (hypothesis) | 8/8/6/8/6/10/6/3 − 0.30 = 7.05 | Existing headings and folded regions require actual rotor check; don’t add a second navigation layer. | Medium / None / Low | Reach priorities then dates then goals; native focus stays visible after reveal and Back. |
| Show unknown-time tasks at five free minutes (hypothesis) | 7/8/6/8/6/8/6/4 − 0.30 = 6.65 | What fits already distinguishes unknown estimates and permits inline editing. Test discoverability before adding anything. | Low / Low / Low | Observe decision count and identify missing estimate without automatic time inference. |
| Resume a task without remembering the detour (hypothesis) | 8/8/6/9/7/8/6/4 − 0.40 = 7.00 | Existing Focus, pause and detour all retain cues. Reproduce a missing cue after night/shift change first. | Medium / Low / Medium | Same action shows one appropriate cue in a realistic interruption; no new automatic plan. |
| Keep exhausted check-in within existing tools (hypothesis) | 7/8/5/8/6/8/7/4 − 0.40 = 6.45 | Quiet view and Fresh start exist. Test when people want to back out of Pause without writing. | Low / Low / Medium | Low-energy script completes or leaves safely with fewer decisions, no mandatory wording. |
| Measure large search normalization (hypothesis) | 8/7/6/7/7/7/6/4 − 0.40 = 6.50 | Search already limits rendered cards and indexes links. Profile query-path normalization, don’t cache blindly. | Medium / None / Medium | 5k varied notes: report ET/UTC results, measured latency and full exact result parity. |
| Safely recover after a phone-to-Mac switch (hypothesis) | 8/7/4/8/9/7/6/4 − 0.40 = 6.50 | Manual transfer/export already exists. Test discoverability and import address before suggesting UI or sync. | Medium / Low / Medium | Synthetic round trip after explicit transfer: preserve original plans, clear changed-field preview, no background sharing. |

Scenario review against source and existing synthetic coverage: rushed morning/near deadlines use Today and Fresh start; pressure/overwhelm use Quiet and bounded lists; five minutes use What fits; interruption uses Focus/pause; motivation uses first move; forgotten obligation uses follow-up; weeks away use Fresh start; changing shifts use departure tools; large work uses goal links; exhaustion and bedtime use direct capture; postponement uses explicit review dates; uncertainty about completion uses Done; device switch uses export/transfer. This audit reproduced stale goal re-entry and two-damage recovery only; remaining scenario hypotheses are not measured outcomes.

**v391 follow-through:** Addressed the repeated-damage case with two independently downloadable originals and a bounded, explicit second checkpoint. A distinct third original or insufficient quota stays fail-closed. Native iPhone Files and eviction remain unverified; do not repeat the two-damage proposal. Next profile the dependency graph across unchanged views, or test the goal-to-priority cue if morning navigation is a better fit.

**v392 follow-through:** Profiled and addressed repeated support graph and series index construction while switching between unchanged lists. Leave distinct ad-hoc graph computations in extension tools alone unless profiles show a bottleneck there.

**v393 follow-through:** The goal-to-priority cue now describes and jumps to the exact current manual slot. Direct Focus, due date and Tomorrow remain separate; no automatic ranking. A synthetic comparison verifies one explicit jump rather than scanning Today’s selected cards.

**v394 follow-through:** Addressed folded Weekly Review caption work, confirmed by formatter counts and synthetic desktop profile. Don't remove the up-front sort/count work unless another clear profile identifies it and exact ordering can be preserved.

**v396 planning follow-through:** Replace a Tomorrow priority explicitly in one write instead of removing it before considering another task. No automatic movement from Today. A separate hypothesis remains for whether Inbox notes scheduled to return by the next day's plan should be eligible without ending their deferral. Check date semantics and existing backup behavior before any change.

**v398 follow-through:** A note scheduled to return tomorrow is now eligible for an explicit Add or Swap without ending today’s deferral. This does not change notification behavior or reclassify older plans that were saved before a review date.

## Dec 21 · Tomorrow continuity and data audit at v399

Vectors use the directive’s eight weights in order; scores are weighted estimates less the stated penalty. All software candidates are local and GitHub Pages compatible; no additional services. Risk shorthand: effort / new cognitive burden / regression. Source findings are not user observations.

| Candidate and evidence | Vector; penalty | Proposed benefit and acceptance measurement | Risk |
|---|---|---|---|
| One chosen Tomorrow note opens its original; reproduced missing link (v400) | 9/9/7/10/7/8/8/4; .20 | Reuse the detail and Back paths, including Review later; score one action each direction, no writes, preserve origin and old plan on midnight. COGA findability. | M/L/M |
| Complete or restore one ambiguous record; reproduced, next data priority | 9/7/4/8/10/7/9/3; .15 | Refuse duplicate stored IDs for Done, Restore and recurrence/Undo before any write; exact before/after bytes and receipt counts, unaffected valid records. | M/0/M |
| Cold dependency graph on deep valid chain; reproduced at 2,000 | 7/7/4/8/8/5/6/3; .35 | Reuse path classification within a single rebuild rather than repeatedly walking; benchmark median cold builds and seeded parity of every dependency state. | H/0/H |
| Explain why an ambiguous priority action was blocked; source | 7/8/3/8/8/9/8/3; .25 | Text adjacent to the control and a safe backup suggestion; one announcement, same focus, 0 writes, no additional normal-state control. WCAG status guidance. | M/0/L |
| Duplicate IDs in shelf bring-back; source pattern | 8/7/3/8/9/7/8/3; .20 | Reproduce two same-ID notes; guard exact selected record, verify a real unrelated note returns unchanged. | L/0/M |
| Mixed Inbox batch identity audit; hypothesis | 8/7/4/8/9/7/6/3; .30 | Check UID vs object comparisons before filing; same ID/different text or creation should not be silently filed as a pair. Test exact writes and Undo. | M/0/M |
| Compare mismatched native picker wording; hardware hypothesis | 7/8/6/7/5/9/6/3; .25 | Current full wording preview exists; verify its placement on actual iPhone at larger text; count taps to distinguish two identical prefixes. | M/0/L |
| Review authoring return date without disturbing plan; hypothesis | 7/8/5/8/7/7/6/4; .40 | Shelf currently offers Bring back now, not independent date editing. Test demand and decide explicit plan conflict behavior before implementing. | H/M/H |
| Preserve full swap choices after explicit disk reload; hypothesis | 7/8/5/8/7/8/6/4; .35 | Compare retained references and show changes; never replay swap. Count repeated selections, require zero writes on reload. WCAG redundant entry. | M/L/M |
| Explain why tomorrow is full when a hidden task can't be edited; hypothesis | 7/7/4/7/6/7/8/3; .30 | Reassess now that priority originals open; verify archived/removed task cases before adding labels. Measure correct slot identification. | L/0/L |
| Daylight-saving boundary around next-day departures; hypothesis | 8/7/3/8/8/7/5/4; .30 | Compare next-day visibility across a 25-hour day in ET; distinguish elapsed free-time limits from calendar date; preserve UTC order. | M/0/M |
| Native dispatch after interrupted dictation; open check | 9/9/7/8/9/9/5/3; .45 | Re-entry with keyboard and app switch using synthetic draft; count missed words, duplicates and required actions. No keyboard service change without reproduction. | M/0/M |
| Native installed offline release rehearsal; open check | 8/6/4/8/9/8/5/3; .30 | Compare read-only synthetic continuity across unreachable host and successful upgrade on a real device; no new settings. | M/0/L |
| Native VoiceOver order for Tomorrow and hidden shelf; open check | 8/8/6/8/6/10/6/3; .30 | Check that numbered launchers and return are distinguishable in rotor and focus order with long notes; count stops, retain existing hierarchy. | M/0/L |
| Keep a return cue useful after changing shifts; hypothesis | 8/8/6/9/7/8/6/4; .35 | Existing Pause, detour, departure previews, and return reminder suffice unless a scripted resumption reveals a missing cue. Reproduce before adding UI. | M/L/M |

Scenario replay: rushed mornings and due dates use Today/Fresh start; overload and weeks away use Quiet/Fresh start; five minutes uses What fits; interruptions use Pause/return; depleted motivation uses first move; forgotten obligations use waiting/check; shifting work uses departure preview; major projects use goals; exhaustion and bedtime use capture; delaying tasks uses Review later; uncertainty about completion uses Done; iPhone/Mac switching uses manual transfer. No actual personal data or clinical outcomes tested.

**v401–402 follow-through:** Completion/Restore/linked-step identity checks are shipped; the deep-chain profile is addressed without changing dependency semantics. Do not reintroduce the same candidates. Next audit the remaining local batch/shelf identity paths and contextual feedback; leave existing IDs untouched.

**v403 follow-through:** Both ambiguous batch filing modes and shelf Bring back now reproduced and fixed together. Check exact record selection and status feedback on remaining identity-based edit paths; never automatically rewrite IDs in legacy data. No updates to native-device verification status.
