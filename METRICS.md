# Verification and usability metrics

- v360 synthetic same-session reload: 3 out of 3 unfinished appointment fields recover (before: 0); zero new entries before explicit Save. A residual copy after simulated cleanup interruption does not become a second date.

- v359 synthetic recurring completion: one direct action to reach the exact new Short-term card, previously a list switch followed by locating the right occurrence. Zero extra entry writes or priority picks.

- v358 synthetic failed-cleanup recovery: one original entry after retry instead of two; two original entries after attempted split replay instead of four. No step added to normal capture. Node regression checks, not observed user behavior.

- v357 synthetic weekly and monthly repeats: 3 workspace fields retained instead of 0, with 0 prior-day priority assignments or replayed session fields. The user no longer has to re-enter those 3 values. This measures fields, not observed user behavior.

- v356 damaged synthetic backup: two readable entries available after preview instead of zero. One impossible date removed, one valid second plan kept, and zero writes on Cancel. Native iPhone Files remains untested.

- v355 synthetic Fresh start: one hidden deadline label becomes visible on the existing resume row, without a duplicate card. Returning from Focus takes one action instead of going back to Today and reopening the Fresh start tools. Priorities stay unchanged.

- v354 synthetic final detour: after recreating the app, one exact cue remains available through the existing sheet (previously zero), including a 250+ character example. Resume, reload, and clear do not write task records or priority slots. Not native iPhone retention.

- v353 synthetic fixture with 300 tasks and 150 goals: initial closed Short-term goal-picker options 4,530 → 0; initial closed Long-term linked-task buttons 300 → 0. Opening one loads 151 options or 20 task rows respectively. DOM counts in the Node harness, not iPhone timings.

- v352 synthetic review-date reload: exact unsaved day retained (previously reset to tomorrow), zero entry writes until confirmation. Recovery stops for changed or replacement notes.

- v351 simulated Short-term rollover: two deadline groups update on first safe return (previously required leaving the list or another action), with zero entry writes. An open synthetic editor retains the exact unsaved choice.

- v350 synthetic service-worker recovery: 4 unusable successful home response shapes recovered with an intact prior copy (previously 0); incomplete copy preserves the original response. This is not an iPhone measurement.

- v349 simulated reload: exact related-task wording recovered (previously lost); zero entry writes before confirmation. Browser-session harness measurement, not a claim about physical iPhone retention.

## v337 goal step initiation

A synthetic text-only goal step with all three slots filled previously had no direct route to Focus that kept the plan unchanged. Now one explicit action creates one linked task, zero added priority or deadline values, and opens Focus. Reopening the linked task creates zero duplicates. Synthetic failure, stale tab, midnight and Undo paths passed. Not a claim about goal completion rates.

## v336 backup checking

Desktop Node stage probe (synthetic): a 4,971,075-byte file median was 47.4 ms total (5.6 ms JSON parse, 19.9 ms validation, 20.6 ms plan); at 13,824,276 bytes total was 75.5 ms (11.7/30.0/32.2 ms). These benchmarks exclude native file I/O and paint. v336 measures cancellation points, not speed: one logical validation block of 1,501 rows became four groups of at most 500, with zero writes on cancel, malformed row or file replacement. No native iPhone performance or memory improvement claimed.

## v335 task comparison

Synthetic comparison: 0/3 → 3/3 retained shortlist choices on Back; two equal-looking labels now have distinct option numbers and their exact multiline notes available on request. Zero writes when comparing, returning or exposing text. Chrome fixture does not establish VoiceOver or device performance.

- v333 baseline 320 CSS px / 200% Chrome: the Display & privacy row began about 1,348 CSS px below the drawer’s visible bottom after Back. Desired result: exact row focused and visible with no outer page scroll. This is a fixture geometry check, not a physical iPhone observation.


- v332 synthetic two-note fixture: 2 visually identical estimate options → 2 distinguishable choices, with full original line breaks available. Switching tasks preserved 9 and 6 minutes separately; one explicit save changed only its selected estimate.


- v331 synthetic task replacement: wrong clock shown and auto-cleared on completion → no wrong clock or deletion. Ordinary edits to the original still showed the same clock. Synthetic verification, not real user or device data.


- v330 synthetic Due today: 41 → 15 initial task cards. A separate edit fixture showed only 16 of 32 (the first 15 plus the exact moved item), and Undo selected the same row. These are DOM counts, not device timing.


- v329 synthetic Today fixture: 26 closed-window cards above priorities → one counted action. An additional fixture kept two open cues before the single action for 25 remaining windows. Task rows and deadlines were unchanged. These are DOM counts, not physical iPhone timing.


- v328 synthetic What fits collections: 18 → 5 initial closing-window choices before matches; 45 → 20 initial deadline-review choices. Counts stayed exact; reveal kept the preceding controls and focused the first added choice. These are DOM counts, not measured mobile speed.


- v327 synthetic Today overnight scenario: taps to read the saved departure time 1 → 0. A simulated clock transition updated the same focused control. Not physical iPhone or usage data.


All tap counts refer to named synthetic workflows, not field studies. No app analytics are collected.

| Check | Baseline v175 | Cycle 1 v176 |
| --- | --- | --- |
| Find the end of one long note while staying in File several | Impossible in either mode; exiting resets unsaved batch choices | One optional disclosure, zero lost choices in simulated mode changes |
| Undo a just-filed batch | No batch Undo; manual refiling cannot recover cleared review metadata | One tap, one guarded write restores original fields |
| Required actions on normal capture | Open, enter text, save; one save | Unchanged |
| Extra required actions in batch filing | Choose and confirm | Unchanged; read and Undo are optional |
| Automated tests in America/New_York / UTC | 552 / 552 | 556 / 556 |
| Existing priorities/entry format | Three manual picks; existing backup | Unchanged |
| Offline shell dependency manifest | v175 | v176, five versioned scripts/styles verified by tests |

For the next audit, measure cold and warm loads, keyboard obscuration, results latency at 2,000 synthetic entries, taps to visible resume cue, number of planning controls, and live cold-offline launch. No load time, WCAG conformance, VoiceOver result, iPhone device behavior or mental effort is claimed here.

## Cycle 2 offline simulation

- Bounded app-shell history: current only → current plus one older valid cache. Entries/drafts are not included.
- Old exact-version script offline after new activation: no matching handler → cached response on supported local paths.
- Current script with a cache-read failure and healthy network: rejected → network response.
- Full two-zone suite: 560 / 560. Offline results are worker simulation, not hardware tests.

## Cycle 3 capture recovery simulation

- Conflicting multiline draft survived same-tab reload: no → yes with session storage; no changes to the other tab’s text.
- Explicit extraction of a blocked draft: no dedicated action → one optional Copy draft action (select and manually copy if clipboard denied).
- Normal capture gets zero new decisions or controls. Full two-zone suite: 565 / 565. Native iOS background eviction and clipboard behavior not tested here.

## Cycle 4 search simulation

- Initial cards mounted for a broad query across 2,000 synthetic matches: 2,000 → 30 (98.5% fewer cards in the harness). Total matches stays 2,000 and Show all is still available.
- Opening a result in the second group and returning: one return action before and after; the expanded list and focus are preserved in the new behavior.
- Browser latency was not benchmarked; matching and ordering still process the full dataset. Full two-zone suite: 568 / 568.

## Cycle 5 mixed-tab simulation

For three selected notes where one was changed, one was removed and one remained identical: previously kept 0 decisions after refresh; now Resume filing keeps the 1 safe decision, and never applies either stale choice. Refresh and resume perform zero entry writes. On explicit confirmation exactly one guarded write files the unchanged note. Full two-zone suite: 571 / 571.

## December 17 capture review and recovery

In the focus harness, dated split preview and stale Save went from focusing Save (past date controls) to the preview heading (before date controls). Undated split Save focus and ordinary single-note saves are unchanged. Same-tab draft notices identify closing as distinct from reloading; 2 download notices no longer report completed receipt on click alone. 571 → 576 tests per time zone. These are synthetic checks, not hardware or clinical findings.

Shell v182 synthetic keyboard checks: an unchanged date retains its selected state and focus; a changed date or focused Save returns to the heading. Escape exits the review first, without leaving capture. Added five checks (576 → 581 per timezone). These do not measure iPhone assistive-technology behavior.

Shell v183 synthetic resumed-work route: previously one home tap opened the list, with no direct Focus path for an unpicked pause; now one explicit tap opens Focus with the saved note and zero entry or plan writes. Priority cards use the existing Focus slot rather than adding another control. The paused home card gains one distinct choice (Open task versus Resume in Focus). 581 → 586 tests per zone. No observed user behavior is inferred.

v184 synthetic round trip: returning from the 13th item in a 15-item pause list previously reached Today outside the list. Now it takes one action to reopen the list with focus on the same item. Five added checks (586 → 591 per zone); physical scrolling on iPhone/VoiceOver not measured.

v185 synthetic What fits? case: 20 free and 5 wrap-up minutes remain unchanged after assigning a 12-minute estimate. Previously the calculator had no direct estimate path; now the editor saves one existing field and recalculates in the same view, with zero time-window re-entry. 591 → 596 automated tests per zone. No hardware timing or cognitive-outcome claim.

- v186 synthetic manual-window round trip (38 free, 6 wrap-up, include unplanned): 3 values to re-enter before, 0 after. A second visit to combinations preserves the previously entered transition minutes. Node DOM checks model keyboard focus and elapsed clock time; they are not real-device measurements.

- v187 morning navigation: 0 context-specific shortcut controls before; 1 tap to an original date or goal section after, when applicable. Node DOM checks verify focus, calendar-day counts and preservation of task/plan data. Empty and Quiet Today add 0 controls. Not a real-world timing result.

- v188 date review: one Back action restores the original entry, month/day and focus; before, Today could restore the expanded view but did not restore the entry focus. Six navigation cases and one calendar copy case tested in the synthetic harness.

- v189: with 2,500 valid synthetic items, preview starts with 0 mounted example rows and adds exactly 8 when expanded. Counts reflect the entire eligible import. This is a DOM count, not a timing or memory benchmark. Six backup review regressions cover skip breakdown, large samples, changing files, invalid rows, midnight, and duplicate-only backups.

- v190 synthetic Done history (1,000 rows): 1,000 initial cards before, 30 after; an explicit link to an out-of-window item renders 31. Six new regression cases cover batch focus, direct links, archive groups and restore failure. DOM counts, not device timing or memory claims.

- v191 synthetic Short-term list (1,000 matches): 1,000 initial cards before, 30 after; a specific out-of-window item can add one. Synthetic 100-overdue case still shows the due-today and upcoming group within the same initial 30 cards. DOM counts, not a device speed benchmark.

- v192, synthetic deferral review: from any of its existing three tools, one Back returns to the same review; none had a direct Back to that review before. Four regression tests cover context, return navigation, stale snapshots, and explicitly saving a first step. No device timing, VoiceOver, or iPhone claim.

- v193: one action from a visible goal card to Focus on an existing linked task, even when all three Today priorities are in use. No direct route before. Synthetic DOM verifies one action back to the same launcher; not a timed session or physical iPhone result.

- v194: one Back action returns from a linked Inbox or Short-term task to the originating goal and restores focus; before, no direct origin return existed. Synthetic suite also checks filtered overview, completion/Undo, missing identity, and bounded mounting (31 of 101 when the exact linked task is outside the first batch).

- v195 synthetic re-entry: due-today action visible in the first preview with old overdue items present; previously needed All dates. From a recent paused item, one action opens its Focus cue and one Back returns to the review. No measured timing or physical iPhone/VoiceOver results.

- v196: one task-card entry point, one replacement choice and one confirmation, with zero list changes and one write for a successful swap; Undo uses one write. Before, a full Today rejected Add to Today from those lists, requiring a detour. Synthetic workflow only.

### v197 saved capture handoff (synthetic DOM)
- Ordinary single capture: one Save tap before and after; opening the receipt still takes one tap. No new persisted fields.
- Renamed/moved source with another tab editing: stale Open previously landed on the stale Inbox card; after repair three explicit taps (Open → Load latest → Open) land on the current card. A rejected priority save previously lost the saved-item shortcut after Load latest; it now survives and remains unplanned until another explicit choice.
- This measures simulated interactions and saved-state invariants, not on-device latency, VoiceOver output or clinical outcomes.

### v198 task transfer (synthetic)
- Export adds no confirmation tap: one Download tap after review. Before: selected field labels were scattered across the form. After: one status lists exactly the included fields; turning off all optional fields yields only task text and the random transfer ID.
- A stale paired export previously requested one file; now it requests zero. A superseded read produced one preview when it finished first; it now produces zero, and the most recently selected valid file can still open its own preview. No Files, AirDrop or installed Safari performance claim.

### v199 Weekly review (synthetic)
- With nine overdue and six upcoming entries, opening Weekly review previously showed zero near-term dates until a second disclosure; it now shows the first three, including a due-today item, immediately. The overdue count and its three-item preview remain, and both groups can expand independently.
- When a checked deadline leaves the date window, Back returns to the nearest visible date in the same group rather than jumping to an unrelated overdue item. Dates and priority selection do not change on navigation. Not a latency, retention or clinical measurement.

### v200 Search return (synthetic)
- An edited match demoted from first to 86th previously returned at the search box; reaching it took two additional Show more taps, or one Show all that mounted 86 cards. Now Back alone focuses the edited match with 30 ranked cards plus one temporary card.
- When an item leaves a 60-card revealed result set, focus goes to the next item at the same ordinal rather than returning to the search box; filters and counts stay intact. These are synthetic interaction and DOM counts, not performance or user outcome claims.

### v201 follow-up queue (synthetic)
- Before: resolving the first of two check-ins closed review and cost one extra reopening tap from Today, or three taps from the review menu path (Plan my day, Waiting & follow-ups, next row) rather than the next row alone. Now review stays open and the next row is focused. Back from an editor costs one tap with no writes and returns to its source row.
- Eight new synthetic tests cover grouping, Back, moving between groups, resolution, unchanged deadline/priority, rejected concurrent writes, midnight and failed save. No hardware timing, reminder delivery or behavioral outcome is claimed.

### v202 update reliability (synthetic)
- During a simulated staged release, an active worker with a usable cache formerly returned mismatched 200 HTML; it now returns its matched saved shell. In a first online load without a cache, it still presents the returned HTML. The sniff reads at most the first 4 KiB of the HTML clone and does not consume the response handed to the browser.
- An install with a stale shell, mixed-version references, or an HTML response in place of JavaScript no longer activates. Tests cover control flow and release pairing, not network latency or real installed iPhone behavior.

Independent review found that correctly typed, stale JavaScript could slip past a MIME-only gate. A generated digest table now rejects that case too. Digital hashes verify the five script/style byte sequences during installation only; normal navigation does not hash resources.

### v203 Focus prerequisite review (synthetic)
- For a three-task chain, Focus previously showed only the middle task’s name. The first task’s name and saved next cue are now visible after one optional tap; a second tap opens its saved task. Ready Focus cards get no new control. Review and navigation perform zero data writes.
- This is a simulated navigation gain, not evidence of faster task initiation in use.

### v204 Search work (synthetic)
- 1,200 matching tasks sharing one deadline: 1,200 → 1 localized deadline formatter calls per refresh, with 30 cards initially and 60 after Show more. Reveal causes no new formatting for the shared label.
- Three identical captures on two local days: 2 formatter calls; dates still distinguish results. Tests: 717 passing per zone. No iPhone response-time or memory claim.

### v205 Today Inbox review (synthetic)
- Closed disclosure: zero taps to see how many deferred notes are back, down from opening the summary first.
- For a visible returned note: no list switch to pick another review day. Unchanged date confirmation, zero writes before Save, and zero priority changes in either plan. 722 tests passed per zone.

### v206 ordinary edits (synthetic)
- Interrupted edit test: four fields re-entered before → zero with Resume edit, and zero disk writes until Save.
- Concurrent saved wording is not overwritten; unrelated deadline edits can remain in place. 728 tests per zone. No claim of persistence across reload or close.

### v207 milestone handoff (synthetic)
- Visible Today goal to open milestone editor: at least two activations → one; return focuses the same card/launcher. Route navigation writes zero entries. 735 tests per zone.

### v208 slow home requests (simulated)
- An indefinitely pending fetch or release-marker read no longer blocks navigation when the app shell is cached and the cache can respond: no prior deadline → cached fallback starts after a 2-second grace period. The mock confirms no extra cache read for a fast healthy load.
- 741 tests pass per zone. No physical radio, installed iPhone, or real-world launch-time benchmark.

- **v209, simulated:** Necessary view changes to fill a missing estimate and see the original Today combination again: previously at least two (out of and back to that preview), now zero. The tested 30-minute window with 4 minutes wrap-up and 5 minutes between tasks still reports a 24-minute combination after saving a 10-minute estimate beside a 9-minute task. No phone timing or user behavior measured.

- v210, synthetic December 2027 fixture (one annual important date): the grid represents 31 days, including 30 with no dates; Dates only displays one row. To see the one item’s short name from an already-open dates-only month takes zero day openings, compared with one in the grid. Not a completion-time or accessibility compliance measurement.

- v211: for one synthetic typed first move, visible cues from the temporary draft after tapping Try without saving went from 0 to 1. The flow uses zero entry writes and zero priority changes. This measures UI state, not how quickly a person starts work.

- v212, simulated: after a reload of the same tab, unchanged checked deadlines restored from 0 of 1 to 1 of 1. The draft required zero entry writes until Save. With two selected suggestions and midnight changing one, one is restored and one requires a new choice.

- v213, synthetic comparison: previous same-ID restores showed zero changed field values. An inspected restore now shows up to eight item comparisons (70 conflicting rows still render only eight examples) and neither inspecting nor dismissing writes any entry. Browser file-picker performance is unmeasured.

- v214 synthetic goal handoff: additional view changes after opening the next-step editor to reuse a linked task went from at least one (open the goal’s Long-term card) to zero. Check confirms goal pointer only, existing task content retained, zero duplicate entries and zero plan changes. No actual completion-time improvement measured.

### Dec 18 browser-only capture baseline (app v214)
- Published QA fixture PR #39 uses an opaque sandbox and in-memory storage; it cannot see actual app entries. Actual desktop Chrome frame reported 320×568 CSS px, client width and scroll width both 305 px (15 px scrollbar), so no horizontal overflow in the tested states. With “Pick up poster board” entered and the field focused, ordinary Save measured 44 px tall at y=231–275 with zero vertical scroll.
- Stress frame 320×300: ordinary Save remained fully visible at y=205–249 after 26 px of scroll. Split review focused its heading; optional date was unchecked. The separate-items Save began below the frame after heading focus, but Tab from the date checkbox brought it into view (y=221–265). Cancel restored the exact two lines and focus returned to Review separate items. No actual iPhone software keyboard, larger iOS text, dictation, VoiceOver or installed offline behavior was tested.
- Initial QA page blocked the ordinary submit event due to its sandbox (not a production app defect). The fixture now permits form events while retaining the opaque origin and blocking native form navigation with CSP. The production form was not changed.

### v215 write-failure consistency

Synthetic Node DOM simulation with primary entry writes blocked: failed Today adds, removals and reorders, goal-step picks, and inline deadline changes now leave the visible data consistent with the persisted copy. Before: all five routes could display changes not saved on disk. After: zero of five did. This does not measure how often physical iPhones run out of storage.

### v216 startup storage recovery

In synthetic tests, a temporary primary-read failure previously required leaving or reloading the page to retry. There is now one in-app retry action, which restores the original priorities after access returns without clearing a capture draft. While the collection is unreadable, zero normal backup files are produced. No measured failure rate or installed-iPhone result.

### v217 linked-goal lookup cost

Synthetic Desktop Node DOM harness: 1,200 goals, 1,200 linked tasks, 16,000 unrelated tasks. Query matches 2,400 records and initially mounts 30. Five warm samples for the search action: v216 median 317 ms (291–394 ms); v217 median 50 ms (48–53 ms). Reproduce with `node --expose-gc scripts/measure-goal-search.cjs [checkout]`. Start-up parsing, browser painting, VoiceOver and actual iPhone latency are not measured.

### v218 Inbox rendering

Synthetic DOM tests: 600 active notes initially mount 30 cards instead of 600; one explicit action opens the next 30 and focuses the first new note. A direct jump to an older note initially mounts only one additional card. Review later has a separate 30-card window. Full counts and file eligibility are preserved; numbers are card counts, not measured iPhone latency.

### v219 Fresh start coverage

Synthetic case with an appointment and task both due today, plus an overdue task: current obligations visible within Fresh start increased from one to two. No extra tap required to see the other type, and no additional overdue rows or priority writes. The 1-tap All dates route remains. This measures preview coverage, not real user behavior.

### v220 home recovery

In the service-worker simulator, declared plain-text, JSON, binary and empty 204/205 home responses now return the saved shell if it exists. Before, these cases returned the unusable network result. Tests also prove that unrelated paths, access and removal errors, first visits, and normal matching HTML keep their existing behavior. This was not a physical iPhone outage test.

### v221 appearance checks

The release checks 21 representative text/background token pairs at a 4.5:1 minimum in the dark palette and three focus or field boundary pairs at a 3:1 minimum, using the [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum). This is a palette check, not whole-app WCAG certification. The same actions take the same taps; the system preference selects the theme with no action in the app.

**v222 backup completeness (synthetic).** In the two-tab case there was one entry in the older view and two on disk. The old path requested an incomplete one-entry file; the guarded path requested zero files until refresh, then exported both entries with the capture draft unchanged. The ordinary export remains one action. Read failure and partial-recovery receipts are also tested; this does not measure the native iPhone Files flow.

**Larger-text desktop baseline, v222.** In the 320 × 568 CSS px fixture at 200% root, Chrome measured a 32 px root, capture field and date label, but only 16 px for both date fields. Client and scroll widths both measured 305 px. Save was fully visible for initial capture (bottom 529 px); after opening split review the heading took focus and saving required vertical scroll. Unchecked date stayed optional, and cancel restored the multiline draft and review-button focus. At 300 px frame height, tabbing from the draft made Save fully visible (228–289 px). Plan my day fitted the 320 px dialog and focused its heading. These are isolated desktop observations, not native keyboard, Dynamic Type, or VoiceOver measurements.

**v223 published Chrome result:** compared with the v222 larger-text baseline, date title and date controls grew from 16 to 32px; the search field also measured 32px at the doubled root. In each measured 320px view the client's scroll width matched its 305px client width. A synthetic appointment saved and came back in search. Standard root/date fields remained 16px. Native iPhone picker behavior is unverified.

**v224 task choice (synthetic):** previously the two long notes with identical leading 100 characters required leaving the picker or choosing blindly. The new disclosure exposes the distinguishing line in one activation with zero writes before Add. Short choices take zero additional actions; prioritization limits and existing two-date selections are unchanged.

**v225 pause recovery (synthetic).** Two windows editing the same task kept two distinct wordings: the shared draft stayed unchanged by the conflicting window, and the competing wording survived reload of that window when tab storage worked. An unreadable shared list caused zero writes to the task or drafts. With both storage paths failing, recovery was limited to the open page; text was selectable for manual copy. A confirmed checkpoint and backup exclusion of drafts remained unchanged.

**v226 keyboard and navigation (synthetic).** The historical WebKit 229 shape went from one unintended capture submission to zero, while plain Enter still makes one request. In the direct Focus entry, Back no longer traverses an unvisited Task tools dialog; child tool Back returns one level. Quiet view stays named the same across both toggles with its state changing and focus retained. Physical keyboard composition, VoiceOver and one-handed iPhone operation remain unverified.

**v227 backup plan preview (synthetic desktop Node 24.24.0, America/New_York).** Run `TZ=America/New_York node --expose-gc scripts/measure-backup-preview.cjs [checkout]`. With 8,000 saved items and 4,000 incoming items across 480 planned dates, the five-sample median fell from 15,511 ms (13,216–19,751) at v226 to 60 ms (42–99) at v227. A separate v227 run yielded 82 ms. This stress test includes text serialization/parsing and fixture preview, not the native Files picker, device storage, download, or confirm time. Capacity work went from 480 full scans of each collection to one per collection. The preview remained read-only; 18 independently calculated mixed fixtures produced identical imported rows.

**v228 parked-thought recovery (synthetic).** Previously, when two editors conflicted, text from the second disappeared on reload. The same-tab recovery retains both exact lines. Parking the recovered copy adds one explicitly requested item, with zero writes to the other editor’s draft. When both storage paths fail, the open page retains selectable text and says to copy it before reloading. Native browser storage eviction and Files behavior remain unmeasured.

**v229 morning triage (synthetic).** With a current appointment, no same-day task deadline and two overdue tasks, the default stays one appointment, with one action to reveal one overdue task and its saved starting cue. A same-day task bypasses that disclosure and stays visible. From Fresh start, a visible long-term goal section is now one navigation action away, with zero automatic priority or storage writes. Actual reductions in perceived overload are not measured.

**v230 backup safety (synthetic).** A readable note with two impossible optional dates previously imported both; now preview flags both, cancel writes nothing, and confirm imports the exact text with zero impossible dates and one valid secondary date preserved. A structurally malformed file still imports zero rows. The large desktop backup case remained responsive (43 ms median in a follow-up run at v230); no real iPhone timing claimed.

**v231 routine integrity (synthetic).** An unreadable-but-writable saved list previously let a new routine erase the existing checklist and its one completed step. It now exposes Retry and writes nothing until storage is verified; the resumed checklist keeps the step. Malformed bytes download unchanged, a mid-edit read failure preserves wording, and an object’s linked routine is retained. Ordinary checklist editing still uses the same actions.

## v232 detour handoff

- Synthetic same-prefix tasks: no way to inspect text past the label before switching → one optional disclosure for the selected task.
- Confirming without a deliberate selection: previously switched to the first eligible task → blocked until a selection. This adds one choice when the user would otherwise accept the default; selecting a different task already required that choice.
- Stale saved task identity: now blocks the switch in the harness, preserves the editor text and writes no return trail.

## v233 repeated Search queries

Using `node --expose-gc scripts/measure-search-typing.cjs`, five sequentially measured runs per revision with 5,000 synthetic notes and an untimed first query: warm no-match median 85→5 ms, accent-insensitive 1,250 matches 169→102 ms, broad 5,000 matches 451→303 ms, first-step 715 matches 126→58 ms. Match counts and initial 30-card windows stayed identical. An earlier run overlapped the full test suite and was not used for this comparison. These are desktop Node harness timings, not cold-start, browser-frame, or iPhone measurements.

## v234 optional Pause exit

Starting with Pause open and no new text, leaving Focus without replacing the saved cue takes one action instead of closing the sheet and then using Back (two). The no-note exit writes no entry, draft, or timer data. Synthetic tests covered an existing saved note plus draft, storage failure, active timer, and return to a temporary Inbox trial.

## v235 preparation and closing cues

Synthetic appointment with a future date and preparation today: time window not visible in Fresh start → visible without leaving the review. A task with a later deadline and earlier closing time behaves the same. Existing visible obligations remain single rows, and competing windows add a maximum of one more row. No additional inputs or storage writes unless the user explicitly edits an existing plan.

## v236 reminder precision

Synthetic New York fall-back appointment: calculated departure was the second 01:30 (06:30 UTC). v235 re-parsed the wall time as the first 01:30 (05:30 UTC), one hour early; v236 exports 06:30 UTC. The later preset stays usable between the two occurrences. UTC ordinary export remains unchanged. Automated tests inspect the file bytes; native iPhone Calendar import and delivery were not measured.

### v237 backup navigation
- v236 baseline, isolated desktop Chrome: in a 320 × 568 CSS px frame (305 px client width), Export began at y=1,240 CSS px on empty Today at a 16 px root; y=3,293 CSS px at a 32 px root. This is document distance, not time or a measured iPhone gesture count.
- Acceptance: from Device data, one activation focuses the Backup tools heading and scrolls to the existing actions. Confirm at standard and larger text in the 30-note fixture, and confirm that Tab reaches Export. Do not extrapolate to iPhone Files/VoiceOver.

### v238 morning review routes
- Before: Fresh start had no direct route to either due follow-ups or returned Inbox notes; leave the sheet and locate each existing Today control. After: open one short disclosure; each queue is one activation from it. Zero new visible controls when neither queue is ready; zero automatic entry or plan writes. These are observed interaction and implementation counts, not user completion times.

### v239 backup read
- Pending cancel affordances: 0 → 1. In the deferred synthetic fixture, a superseded file previously reached the parse call; after the change it never reaches parse and cannot replace the current preview. This is a code-path observation, not an iPhone speed or memory measurement.

### v240 backup confirmation
- Synthetic Node 24.24.0 on desktop, 3,000 Inbox rows (4,821,781 JSON bytes, 60 repeats of `Synthetic backup sample. ` per note, plans across 336 dates), same DOM/in-memory storage harness: unchanged preview confirmation median 237 ms → 190 ms. Five measured runs per variant after two warm-ups, alternated order. Timing begins after preview and ends when the confirmation handler returns; all 3,000 rows verified after each run. Not a native iPhone, disk, Files or quota measurement.
- Unchanged confirmation now does 0 extra plan recalculations and retains 0 full-plan signature strings (previously one of each per confirmation/preview, plus the new comparison signature). A changed plan instead requires an updated preview; storage mismatch still permits 0 writes.

### v241 morning menu
- v240 isolated 320 × 568 CSS px Chrome fixture at 32 px root text: Fresh start was menu option 4 at y=755–1,026. At 300 px frame height it was y=739–1,009. No part was initially in the visible vertical range. v241 option order is 1. Verify both fixture heights after publication; no iPhone timing claim.

### v242 returning to a time check
- Previously two preview destinations sent Back outside What fits?. Now both return in one activation, with free time, buffer and scope restored. Synthetic focus checks include return after midnight when the prior matching row no longer exists. No device time savings are inferred.

### v243 goal linking
- Picking a candidate now causes 0 stored changes, down from 1 write. Saving takes one explicit additional activation. In a synthetic example with identical first 240+ characters, the selected goal’s unique last line was readable before save. A repeat warning was present, and the saved task’s due day and Today plan did not change.

### v244 Undo navigation
- Undo now lands on the restored visible item in the verified Inbox and unpicked-deadline workflows instead of making the user find it again. A synthetic 61-note Inbox restored the last note with 31 mounted cards. The stale-write case did not change stored data and retained Undo focus.

- v245 split capture: from the successful save on Today, one explicit tap now navigates and focuses the first captured note. Previously Inbox navigation did not focus that note. One stored entry write per batch; zero additional writes for the receipt route. No measured iPhone latency or assistive-technology outcomes. Four added regression tests; 904 total per zone.

- v246 synthetic weekly task lifecycle: before, the source idea showed zero open linked occurrences after completing the task and the new copy had no back-link. After, it shows exactly one open linked occurrence and one completed occurrence; duplicate submission writes nothing. A missing source still displays the existing on-device message. Two added tests; 906 total per zone.

- v247 large-text baseline (synthetic desktop Chrome, 320 CSS px outer frame, 200% root text): Goal document client width 305 px, scroll width 325 px. Fix limits the common inline date control without shrinking its 32 px computed font. Two new regressions, 908 tests per zone. Not a native iOS Date picker or Dynamic Type measurement.

- v248 synthetic desktop Chrome baseline: at 320 CSS px outer frame and 200% root text, the v247 Inbox document was 305 px wide with a 325 px scroll width, caused by the Move item select, not the resized date input. Keep the move control at a minimum 44 px target and full root text size. Two added regression tests; 910 per zone. No native iPhone menu or Dynamic Type claim.

- v249 synthetic Goal workflow: two edited goals now recover both drafts after a list detour instead of only the last one. Zero disk writes from staging, navigation or discarding; one write for explicit save. A changed saved step produces a read-only draft instead of silently losing its wording. Three added regressions; 913 tests per zone.

- v250 synthetic duplicate-file restore: differing same-ID copies were previously shown only as a skip count. Compare now identifies both file row numbers, using at most eight examples even in a fixture with 23 conflicts. Preview and Cancel make zero writes; confirmed import still keeps the same rows. Three added regressions; 916 tests per zone. Native Files selection untested.

- v251 synthetic follow-up review: 500 open check-ins previously mounted 500 task rows; now opens with 40 (20 per group). Expansion makes no writes and preserves group totals. A distant reschedule adds at most one out-of-window row and performs one normal save, leaving deadlines and priorities intact. Three added regressions; 919 total per zone. No iPhone latency claim.

- v252 goal-completion handoff: synthetic same-tab detour previously dropped all typed wording; now restores the exact text on Today and Long-term, uncommitted, with zero entry mutations after completion. Five directed regression cases cover detours, explicit cancellation, conflict copy, save cleanup and no linked-task replay. Not persistence across app reload or physical iPhone testing.

- v253 backup comparison: four previously invisible synthetic differences now visible (priority date/order, goal next step, weekly repeat, monthly anchor); two equivalent encodings still show no difference. The preview remains read-only and the disclosure still limits display to eight sampled rows. No native iPhone Files test.

- v254 single Inbox capture → temporary Focus: two deliberate taps after saving (Start or plan saved item, Focus now); no prior direct receipt route. Zero added taps to ordinary capture, zero additional priority slots, one tap Back. Synthetic checks cover full Today, return from Inbox, stale edits, completion/Undo, cleared receipts and no nested Focus. No study of user behavior or native iPhone use.

- v255 Later dates: synthetic collection of 65 far-future records previously mounted all 65 cards while collapsed. After: 0 closed initially, 30 on first open, 60 after one expansion, all 65 after the second. A date moved beyond the open batch uses one temporarily visible card. Seven focused tests; these are DOM counts, not iPhone timing.

- v257 parked review: per-note review without leaving the current Focus task went from no direct route to two taps (open thought, mark reviewed). Exactly one review flag changes; seven synthetic cases cover read/Back, single review and neighbor, empty fallback, original-note navigation, stale/failed writes, and completion Undo. No native iPhone or human effectiveness claim.

- v258: file identification rises from absent to visible before confirmation, without adding taps to valid imports. Five preview regression cases cover names, refresh, asynchronous selections, error clarity and UTF-8 prefix compatibility. A sixth test guards the opt-in synthetic browser fixture. Native Files remains unverified.

- v259 (synthetic workflow): switching Long-term → Today → Long-term previously left zero recoverable task-list lines. The regression fixture recovers both nonblank lines and whitespace exactly after one Resume tap, with zero writes or restored next-step choices. 961 tests per time zone; no installed iPhone timing measured.

- v260 (synthetic): after staging deadlines for two tasks and taking a Search detour, two choices are recoverable rather than one; zero writes before explicit save. 966 tests per time zone. No installed-device measurements.

- v261 (synthetic acceptance): from a What fits match to Focus is one selection even with three Today priorities; before, an unplanned match opened its full list card and did not start Focus directly. No added primary action or priority writes. Browser hardware timing not measured.

- v262 (synthetic): Fresh start offered zero direct Inbox review routes with 30 ordinary captures on live v261 at 320 CSS px / 200% root text. v262 adds one route using the existing Today review; there is no new queue or automatic write. 972 tests per time zone. Physical iPhone and native text scaling not measured.

- v263 (synthetic workflow): Fresh start offered no route to a running routine in v262. It now opens the saved step in one tap for a single active routine, with zero writes until an explicit checklist action. 976 tests per time zone. No physical iPhone timings.

### v264 — Synthetic match selection
Before: two different long notes had the same clipped label and zero in-place full previews. After: two numbered in-place previews, each one tap to reveal, with no extra controls for distinct labels. Synthetic regression tests cover exact text, no entry writes, and restoration from Focus. Not measured on physical iPhone.

### v265 — Object recovery
Synthetic pre-change failures: unavailable location data looked empty, malformed content had no recovery copy, and a failed read of a previously empty list did not block Save. Regression coverage checks zero writes until successful retry, exact recovery bytes across three malformed forms, stale Save/Undo/removal protection, and continued task Search. No physical iPhone, storage outage, or native download assertion.

### v266 — Detour recovery
Synthetic pre-change reproduction: malformed path showed a new detour form; a read failure at Save allowed a switch; Continue opened a stale path. After: zero writes on those failures, exact recovery bytes and preserved draft inputs, plus independent stale Resume/Skip/End checks. The existing nested-detour reload tests still cover reverse traversal. No real entries or physical iPhone testing.

### v267 — Weekly review list size
In a 74-overdue-item fixture, the previous first overflow open mounted all 71 extra rows; now it mounts 30, then 60 and 71 only after explicit requests. Three leading rows remain visible. Test covers exact focus beyond the first batch, preserving the date groups, and a deep move into another section. These are rendered row counts, not iPhone timing or user observation.

### v268 — Morning overdue render bound
With 74 synthetic overdue tasks, the closed overflow went from 71 built cards to zero. Explicit opens render 30, then 60 and 71. An open deadline editor survives paging; moving a dated row deeper retains the first batch plus that single pinned row. These are rendered-card counts, not wall-clock performance or iPhone measurements.

### v269 — Synthetic morning-plan order
Before: in the fixture, old deadlines preceded today’s appointment and current milestones were omitted; no backlog control. After: appointments and active milestones precede the backlog, with one optional checkbox to omit it from the exact copy. Tests check stale/unavailable data blocks clipboard writes, manual rank remains unchanged, and copied text equals the preview. No physical iPhone Clipboard or Dynamic Type testing.

### v270 — Tomorrow planning context
Synthetic before: no appointment or unpicked deadline shown inside Plan tomorrow; both required looking elsewhere. After: both appear when opening the same panel, with zero additional actions or writes and no changes to either priority count. Tests cover full/clear plans, yearly dates, overflow and midnight. No real-world decision-time measurement.

### v271 — Progress draft continuity
Previously a navigation detour cleared unsaved note text. Synthetic cases now retain two independent drafts, exact multiline wording and edit mode without storage writes; stale edits, replacements, cancellation and 80-entry full-log recovery covered. Drafts are intentionally not persisted across a full reload.

### v272 — Progress retrieval
A synthetic accent-insensitive lookup previously returned zero goal matches. It now produces one dated result leading directly to the matched note, with the original query and focus restored on Back. Existing Search row/cost bounds include cached progress text. Tests cover singular note matching, exact title ranking, Done, long excerpts and changed storage. No physical iPhone or measured user retrieval time.

### v273 — Goal-history restore comparisons
Previous preview missed a difference when two copies differed only in a progress note or milestone state. New synthetic tests surface both, distinguish a missing log, and preserve the comparison’s eight-row limit. A shared 351-character prefix no longer obscures differing ends; malformed wording is not quoted, and preview/cancel write nothing. No native iPhone Files test.

- v274 urgent capture: after Save, Start or plan saved item → Swap into Today → choose slot → Confirm swap. Previously the capture actions could not complete this workflow; the user had to leave them. This is a scripted workflow count, not observed behavior. Both time zones: 1,019 passing tests. One-tap ordinary capture and three manually chosen priorities unchanged.

- v275 backup cancellation: old pending native read abort count 0 → 1 per cancel/replacement in the scripted reader test. A partial read at 6/10 bytes shows 60%; cancel hides progress and writes zero entries. No physical-iPhone timing or memory reduction measured. 1,022 tests passed per zone.

- v276 morning scan (synthetic): 0 additional same-day cards until expanded; 1 tap to reveal up to 6 remaining obligations without leaving Fresh start. No controls on days with no unseen obligations, no new priority choices, no writes. 1,026 tests in each zone; not a user performance study.

- v277 return after reviewing a morning obligation: one Back action instead of reopening Today → Plan my day → Fresh start → More due today and finding the row again. This is a scripted path count, not observed behavior. 1,031 tests per zone.

- v278 bulk filing (synthetic): 1,200 → 30 initial route selectors; first reveal gives 60 without rebuilding the selected first field. File/Undo still operate on the complete saved set. DOM counts, not physical-device timing. 1,034 tests per zone.

- v279 synthetic timer failure checks: canceled/unreadable/stale recovery writes zero task or plan records; failed deletion leaves the exact clock and its visible controls. Four new tests; 1,038 tests per zone. No Windows or iPhone hardware timing measured.

- v280 scripted route: note 74 previously needed two additional pages; Find a note reaches it with a bounded six-result preview and only one extra mounted filing row (30 → 31). Existing selections stay visible; no writes when searching or revealing. 1,042 tests per zone. No iPhone latency claim.

- **v281:** In synthetic harness testing, two unfinished progress drafts for different goals went from 0/2 restored after same-session reload to 2/2, with no entry writes before explicit Save. Closing a tab and iPhone process eviction were not tested.

- **v282:** Initial compact overview cards mounted: 65 → 30 for an unfiltered synthetic collection (54% fewer cards). All 65 remain available. Filter test: 40 matches → 30 initially, 40 after reveal. These are DOM counts, not measured load-time or real iPhone performance.

- **v283:** Synthetic backup comparisons cover five previously omitted fields (pause note, waiting on, follow-up date, follow-up action, time worked) with zero writes during preview. The 8,000 saved / 4,000 incoming Node synthetic plan probe returned 41 ms baseline and 49 ms candidate medians; the five-sample ranges overlapped. This is neither an iPhone latency measure nor evidence that a background parser is necessary.

- **v284:** In five measured desktop Node harness runs after warmup, a query matching 1,500 repeated receipts on distinct days formatted 1,500 → 30 capture labels and took 87 → 19 ms at the median (samples baseline 89,87,159,82,83; candidate 16,114,35,16,19). Counts, order and initial 30 cards were preserved. This is a specific synthetic repeated-capture case, not a general Search or iPhone timing.

- **v285:** In three synthetic failure or conflict paths, saved place and timer outcome had separate, accurate feedback; all three preserved exact clock bytes. No delay or battery effect measured.

- **v286:** A checked split date and Inbox destination formerly disappeared on a Today → Inbox → Ideas detour; the same path now retains both with zero additional taps and no entry writes until Save. Coverage includes reverse navigation, explicit alternate save, same-page reopening, and midnight rollover.

### v287 capture route recovery

- Simulated same-tab reload keeps intended primary Save in 2/2 tested routes, versus 0/2 in v286. No added taps; available storage and a matching draft are required. Independent tabs still use their own route; no native iPhone reload or tab-eviction result.

### v288 Inbox detour

- Two selected notes across two windows: 0/2 kept after Inbox → Today → Inbox at baseline; 2/2 restored with one explicit Resume filing action after the change. New captures and changed shared entries were not moved by resuming. Synthetic tests only.

### v289 Inbox day rollover

- Simulated rollback and forward midnight: 2/2 workflows refresh for review without writing on the stale submit; baseline 0/2. Rollback kept the eligible route and removed one no-longer-eligible choice. Cancel replaced the resume notice and kept all notes. No added steps for normal same-day filing.

### v290 portable plan continuity

- Same-day Today → Inbox → Today after excluding optional overdue tasks: previously required undoing one silently reset choice; now zero re-toggles. Preview and clipboard payload matched in the synthetic test. Clipboard denial after a preview change or a separate-tab save no longer selects the wrong text. No native clipboard or Home Screen behavior claimed.

### v291 duplicate-heavy backup preview

- Reproducible synthetic Desktop Node 24 probe: 6,000 already-saved rows, 4,197,104-byte formatted backup, nine changed notes. Seven warmed samples per run: baseline medians 51 and 66 ms; revised medians 47 and 48 ms. Ranges overlap; this is a narrowly scoped reduction in duplicate comparison work, not a measured iPhone or whole-import speedup. Existing 4,000-new-row probe was 35 ms at baseline vs 38 ms in one revised run; no speedup claimed for new rows.
- Parsed all nine difference counts and left all existing notes unchanged. JSON parsing still runs synchronously, and the native iPhone Files flow remains untested.

### v292 manual reminder handoff

- Synthetic checks: no fallback selection after changing the label during a rejected copy, zero second clipboard requests while one remains pending, and launch blocked after either saved-list change or expiration. Fresh launch remains allowed; no additional clicks for the regular path. Native Apple Shortcuts and calendar alert delivery are not tested.

- v293: 1,082 tests passed in each of America/New_York and UTC (1,077 baseline + 5 synthetic regressions). Three auxiliary tools surface recovery instead of fresh write controls for malformed storage. No device timing or usability outcome measured.

- v294: 1,085 tests passed per zone (America/New_York and UTC). In a synthetic same-day navigation detour, reselecting the item and reopening its note went from two repeated actions to zero. Planning still requires the same explicit confirmation; no native iPhone timing measured.

- v295: 1,089 tests passed per zone (America/New_York and UTC). Synthetic 33-task picker: “receipt cafe” narrowed options from 33 to one matching note, with zero changes before explicit confirmation. No on-device timing or native text-input outcome measured.

- v296: 1,092 tests passed in each time zone (America/New_York and UTC). Synthetic Fresh start resumed a separately timed task in one tap, with zero writes and both plans unchanged. An existing deadline row stayed singular. Native iPhone behavior remains unverified.

- v297: 1,094 tests passed in each of America/New_York and UTC. In the synthetic conflict, Undo performed zero additional writes and retained the new estimate; the unaffected monthly Undo still succeeded.

### v298 completion note retention
Synthetic regression fixtures: three attempted Undo/Restore interactions deleted a saved confirmation on v297; all three preserve the exact saved collection with zero writes on v298. Clearing the confirmation explicitly still permits Restore or Undo. This is a data-integrity check, not a user trial.

### v299 priority picker option counts
With 151 eligible synthetic tasks, each unfiltered picker starts with 60 task options plus the placeholder instead of 151 plus the placeholder (182 fewer option nodes across both). All 151 remain reachable by expansion; filtering searches all rows even before expansion, and can retain one selected option outside the first 60. These are mounted option counts, not native iPhone latency or a user-trial result.

### v300 Tomorrow label work
A synthetic 151-task list with two distant dates called the year-bearing date formatter 152 times when rendering Today on v299. In v300 the test bounds initial calls at three and verifies one additional call when filtering for the off-window task on the second date. This is a count in the desktop Node harness, not an iPhone timing result.

### v301 last-opened cue reliability
Two synthetic cases previously opened an unrelated replacement or erased a newer tab’s cue. Both now preserve the exact entry collection and write zero entry records. Chrome and iPhone are separate test platforms; the two-tab conflict is verified in the Node harness.

### v302 log work on opening Long-term
Two synthetic 80-note goals previously mounted 160 hidden note rows. The new initial view mounts zero history rows; opening one log mounts its 80 rows, and reopening it adds no duplicates. This is a synthetic DOM count, not a timing claim.

### v303 time-window scenarios
In a two-window synthetic fixture, the 5:00 p.m. closing window now appears instead of the older 6:30 p.m. one. A separate overnight fixture keeps an open time window visible and reveals a late departure only if opened, then restores the exact action on Back. Both scenarios preserve exact stored data with no writes.

## v304 legacy backup restore

- Synthetic blank-ID task assignable in Tomorrow: blocked by the picker placeholder → selectable in the normal choose-and-confirm flow.
- Restore preview/cancel/traversal: zero writes before explicit confirmation; a newly detected ID collision requires re-review and one final import write. This is a regression-harness observation, not iPhone timing.
- Full suite: 1,110 passing in America/New_York and 1,110 in UTC; offline asset digests verified.

## v305 large-backup preview

Same synthetic date-heavy files and code path, Node 24.24.0, America/New_York, seven measured samples after warm-up per case. Median milliseconds for synchronous JSON parse + row validation + preview planning, excluding native file read, DOM/presentation and storage:

| Saved / incoming entries | File bytes | v304 | v305 |
| --- | ---: | ---: | ---: |
| 1,000 / 1,000 | 348,475 | 14.2 | 6.8 |
| 8,000 / 4,000 | 2,003,875 | 73.6 | 25.6 |
| 4,000 / 8,000 | 4,971,075 | 118.0 | 40.3 |
| 0 / 12,000 | 13,824,276 | 131.2 | 67.4 |

The repeated-day regression counts 64 repair-date constructions before and 2 after on a two-date synthetic file. Full suite: 1,112 in America/New_York and 1,112 in UTC. Reproduce with `TZ=America/New_York node --expose-gc scripts/measure-backup-stages.cjs [checkout]`. This is not an iPhone speed claim. Parsing and validation can still block briefly for unusually large files; only revisit a worker with actual device evidence and a tested offline strategy.

## v306 interruption and return

- Focus trial → Pause → save the same wording: one manual re-entry in v305 → zero when there is no saved pause note or unfinished draft. Save remains explicit. Existing saved cue can be used as-is; choosing the trial instead adds one optional button press and no repeated typing. Simulated workflows, not device or clinical outcomes.
- Full suite: 1,116 in America/New_York and 1,116 in UTC, including timer, stale-tab and draft protections. Offline asset digests verified.

## v307 parked-review detour

- Returning after **Open saved note**: no direct return to the row → one **Back to Paused & parked** action lands on the exact row (heading if missing). No write for navigation in the synthetic workflow. 1,121 tests in each time zone; no native iPhone screen-reader measurement.

## v308 Paused & parked

- 45 paused tasks + 45 parked thoughts: initial actionable rows 90 → 40, with zero added actions on lists of 20 or less. Revealing 20 more in one group preserves the other group's count and moves focus to the first new row. Retains the exact return row and explicitly distinguishes whole-list review from currently visible rows.
- 1,126 tests passed in each time zone. No claim of native iPhone speed or VoiceOver behavior.

### v309 · Long-term idea-picker work
`node scripts/measure-goal-ideas.cjs`: isolated desktop Node DOM fixture with 40 goals × 600 synthetic ideas, five measured sessions after warm-up. Initial candidate option nodes **24,000 → 0**; median Long-term render **70 ms → 8 ms**. Expanded picker still has **600** choices in the same order. These are simulated desktop measurements, not iPhone latency; no task or priority changes.

### v310 · Return from linked ideas
Synthetic flow after Restore: **0 direct return actions available → 1 tap on Back to goal**. The goal and filtered overview remain available without rebuilding the route by hand. Four regression scenarios exercise the original and changed records. Not a real-user measure.

### v311 · Find the next appointment
Synthetic mixed morning (past appointment, two still upcoming, untimed date, task deadline): the first date card changed from the earlier arrival to the nearest upcoming one, with **zero disclosure taps** and zero plan writes. Extra obligations remain limited to six rendered entries plus the link to all dates, even when returning to a row outside that first batch.

### v312 · Timing survives the copy
Timed sample appointment with an overnight departure: **0 → 2** exact time cues in the existing plaintext output; no additional taps or inputs. Untimed and invalid-time samples get no extra lines. Synthetic clipboard bytes match the visible preview.

### v313 · Deep Search excerpts
`node scripts/measure-search-typing.cjs`, 5,000 synthetic notes, five measured samples per case in desktop Node. Median broad query: **164 → 140 ms**; accented exact phrase: **62 → 49 ms**; shortcut phrase: **29 → 24 ms**; no-match: **4 → 3 ms**. These are observed run medians, not native iPhone results. The mixed-note regression measured 599 → 0 ASCII single-character normalization calls with exact visible accents retained.

### v314 · Preserve optional experiment history
Five synthetic guard scenarios: damaged JSON, read failure and retry, unsupported attempt row, failed read during save, and a newer experiment in another tab. No rejected action changed the stored bytes. The recovery download matched the original bytes exactly; native iPhone download placement remains untested.

### v315 offline cold-launch check

Desktop synthetic worker check, with a missing active shell plus one complete retained prior release: exact home failed with “Offline” before; after, the same home returns the prior shell and its matching saved script. An incomplete-only or mismatched rollback still fails rather than loading broken code. No native iPhone availability or frequency estimate.

### v316 capture accessibility checks

For two synthetic lines with the same date, the checkbox labels went from one distinct visible label to two; both remain unchecked. Two successive ordinary draft edits previously reassigned the unchanged status text twice and now do so zero times (DOM-mutation proxy; not measured speech). A 4,001-character input exposes its limit and becomes valid when reduced to 4,000. Capture taps and storage writes are unchanged. This is not a VoiceOver or clinical claim.

### v317 saved-draft recovery

Synthetic baseline: after entry save succeeds and draft removal throws, reload offered zero links to the saved item. After: one verified link, zero entry writes to open it, and the Inbox remains at one item. A split only offers the link if all saved identities and text match. Normal capture has no new recovery metadata write. Physical iPhone storage errors were not tested.

### v318 linked goal return

Synthetic Today → linked goal → return: zero scoped Back controls before, one after. In the normal case the exact priority launcher receives focus instead of the Today heading; no plan fields or entry storage writes change. If a priority disappears, the priorities heading is used rather than a replacement card. This measures route/focus, not everyday time saved.

### v319 same-day arrival transition

With a noon arrival, 2 PM arrival and untimed date at 11:50, the noon arrival was first. At 12:05 on resume, before v319 the noon card remained first; with v319 the 2 PM card is first, then untimed, then elapsed noon. Same DOM card instances; zero plan writes. A new copy preview follows that order, while an open preview returns exactly its displayed bytes. Simulated clock, not a native suspend/resume timing claim.

### v320 foreground arrivals

In the synthetic noon/2 PM/untimed sequence without reopening Today, the number of elapsed appointments above the upcoming one changed from 1 to 0 on the next existing clock tick. Added timers: 0. Removed focused cards: 0. Entry or plan writes: 0. Not a measured iPhone refresh delay.

### v321 goal retry focus

With a synthetic edit from a second tab, exact shortcut focus after Load latest moved from 0 of 1 to 1 of 1. The new goal still opens only on deliberate selection. If the goal ID is reused under a different creation identity, exact shortcut focus remains 0 by design, with focus on the surviving task. Entry and priority writes after the load: 0. These are scripted checks, not usability-study data.

### v322 initial match render

With 65 matching synthetic tasks, first-render match buttons fell from 65 to 20 (45 fewer, 69% reduction). A reveal keeps prior nodes attached and moves focus to its first new choice. All 65 remain reachable; the expanded set returned to match 34 in simulation with no plan writes. This counts action nodes, not measured load time or iPhone performance.

### v323 backup reload

With two synthetic backup rows and one restored by another tab, the refreshed preview now shows one new and one skipped immediately after reload. Before, it still showed two until one additional attempted confirmation. After: zero reselects, zero writes until a new deliberate confirmation, and focus returns directly to the review. No native Files timing claim.

### v324 timer durability

A synthetic startup task-read failure removed one of one saved timer records before v324. After v324, automatic deletions on that path: zero; one Retry restored the visible clock with identical stored bytes. No task or priority writes occurred on retry. This is not a claim about Safari storage eviction or locked-device behavior.

### v325 malformed routine state

For one simulated overlong run and one unknown saved action, normal Start or Step done was offered before and neither is offered now. The selected routine has one recovery download and zero saves until explicit clear. A second valid routine resumed its original step; a newer version in another tab was not reset.

### v326 tomorrow planning

For a synthetic 12:20 AM appointment with 45 minutes of travel and 10 minutes of preparation, the existing Tomorrow list displayed zero times. It now shows three saved times, with 11:25 PM preparation and 11:35 PM departure explicitly marked Today. Added menus or priority writes: zero. The two initial date rows now show the two timed dates before untimed entries in the synthetic fixture.

### v334 More tools return paths

Five synthetic tool-entry returns previously focused the heading instead of the launcher: 0/5 restored the exact row before, 5/5 after. Back from a nested conversation retains the same return path. These checks produce zero storage writes and add zero actions. Focus order follows existing W3C guidance in Research; simulator checks are not a VoiceOver claim.

### v338 · Today folded collections
In the synthetic harness (43 goals, of which 40 are folded, and 35 unfinished priorities), the two folded sections mount **75 → 0** cards at startup and **75 → 30** with both newly expanded. After a midnight return to a late milestone, the 45-goal overflow shows the first 15 plus the returning card (16), then reveals the rest in order without duplication. These are mounted card counts, not evidence of elapsed-time gains or improved attention.

### v339 · Interrupted ordinary edit
The same-tab synthetic reload test previously recovered zero of three edited fields (text, first step and estimate); all three now reappear exactly through Resume edit. An independent tab gets no such prompt. Conflict recovery is copy-only and performs no primary storage writes. No user behavior or physical iPhone lifecycle measured.

### v340 · Next 7 days
With 43 future tasks eligible for folding, the extra-task subset is 40. Before: all 40 mounted when closed and when first opened. After: 0 mounted when closed on startup, 15 when opened, then 30 and 40 on demand. Three always-visible near-future tasks, tomorrow’s due item and every appointment remain visible. Counts are synthetic DOM checks, not phone timing or observed productivity.

### v341 · Portable plan timing
In the synthetic overnight-trip case, preparation cues in the copied plan increase from 0 to 1 and the trip appears exactly once. Today's own obligations still come first, and deadlines beyond the current day follow the highlighted departures. The selected text and clipboard remain identical even when the clock changes while the preview is open. These checks are against the rendered plan; no real travel, productivity, or physical iPhone result measured.

### v342 · Locate a rescheduled deadline
In a synthetic crowded week, the new date control went from absent after Save to immediately focused. The initial reveal mounts 15 folded entries plus the exact moved task rather than building the entire hidden queue. Selecting a date already visible leaves the hidden queue closed. These are synthetic view and focus checks, not timing or hardware results.

### v345 – Plan tomorrow obligations
In a synthetic group of 37 tomorrow deadlines, opening overflow used to mount all 35 extra rows. It now mounts 15, then 30 and 35 on request; outside the fold, the first two remain in place. The separate appointments group has the same bound. Direct Open → Back replaces searching or switching lists to find a known item. These are harness-measured DOM counts and a workflow comparison, not timings or iPhone outcomes.

- v361 synthetic task flow: Today previously had no direct action to the just-saved distant appointment. Now it takes one tap after Save, with another tap back to the receipt and zero entry writes during navigation. This is a simulated interaction count, not user timing.

- v362: synthetic 106-date agenda mounts 30 cards initially, down from 106 (72% fewer mounted cards), while keeping both groups visible; 60 after one Show more. Node DOM simulation, not hardware or a measured latency improvement.

- v363 synthetic interruption: previously four edited departure fields reverted when the sheet closed. All four now resume in the same session, with zero writes to the entry store until explicit Save. Same-session reload verified in Node; native iPhone time picker and storage behavior not measured.

- v364: an existing workspace edit opens from Focus in one action instead of three (Task tools → Work on this task → Open my workspace). Previewing a full selected idea and returning to Focus before Save performs zero entry writes. Counts from synthetic paths, not observed user timings.

- v365 simulated selective cache loss: missing script previously caused the current cached HTML to win navigation; now a complete compatible saved copy wins if available, otherwise the original network result is retained. The fallback makes five dependency presence/type checks; healthy matching network launches make zero. This is not a measured launch-speed or installed-device recovery result.

- v366: with 65 synthetic active goals, initial full goal cards fell from 65 to 20. One reveal adds 20; Jump to the last initially shows 21 while leaving the other editors unmounted. These are DOM counts, not iPhone timing.

- v367 synthetic milestone interruption restored exact raw wording after reload, from zero restored fields to one. Staging, Keep draft, and expanding the full goal list write zero entries. Physical iPhone lifecycle and storage behavior remain untested.

### v368 milestone continuity

Synthetic regression: blanking a reached milestone previously recorded zero history rows for that completion; the new explicit preserve action records exactly one. Damaged history: zero writes, original and draft intact. These are fixture counts, not user outcomes.

### v369 past-milestone Search

Synthetic Search → completed milestone: two activations to open a result and unfold its history before, one now for an exact match. Focus moves to the matched row, not the top of the goal. Zero entry writes on open/Back.

### v370 portable plan

Synthetic preview shows active closing windows even when there are zero priorities and zero deadlines this week (previously no copy panel). A crossed cutoff produces zero clipboard writes until the revised preview is reviewed; plan and entry writes stay at zero.

### v371 backup comparison

Synthetic tests cover five fields previously absent from preview; all five now show retained and skipped values. Identical records add no comparison, invalid metadata is not echoed, and confirming a duplicate-only preview performs zero entry writes. Native Files remains untested.

### v372 core asset fallback

In worker simulation, a cached 404 or HTML document for a script, and an HTML response for a retained stylesheet, previously went to the caller directly. Each now triggers one network request to the original URL; healthy cached core assets and the offline icon require none. Hardware repair is not inferred.

### v373 follow-up continuity

Typed fields recovered after same-session reload: 0 of 3 before, 3 of 3 in synthetic fixtures now. No entry writes on Back or conflict review. Node tests distinguish tab storage from memory-only fallback; no physical iPhone lifecycle claim.

### v374 morning-goal editing

Synthetic Today → next step edit → return: the previous Today tab action brought focus to the page heading. The new Back action restores the exact goal and reopens its folded batch as needed, with no extra taps or entry writes. Explicit save writes only the chosen next step.

### v375 closing-time continuity

Synthetic same-session reload: restores 3 of 3 draft fields, versus 0 before. Replaying a draft dated after a newly shortened deadline produces zero writes until the date is corrected and explicitly saved. Priorities and saved deadline stay unchanged.

### v376 follow-up retrieval

Synthetic query by accented office name and a different word from its saved arrival cue: zero results before, one intended task now. Mixed title and arrival terms also work. Zero writes on open and Back; replacing the saved reply in another tab asks to reload.

### v377 follow-up rollover

Synthetic overnight fixture: 0 of 44 newly due replies were counted in an already-open review until a click or reopen; now all 44 are counted on foreground return, with the selected row restored and zero entry writes. The foreground timer and cross-tab guard are simulated, not verified on physical iPhone.

### v378 related-idea choice

Synthetic same-prefix ideas: two indistinguishable labels became two numbered choices with complete preview wording before save. One archived reference stayed linked without a write; changing away and back also produced zero writes. The explicit new link produced one task write. Native iPhone picker and VoiceOver behavior remain untested.

### v379 prerequisite choice

Synthetic examples: two same-prefix steps gained distinct picker labels and complete wording on demand. A completed link and a missing link stayed selected with zero writes until explicit save. Circular and stale selections produced zero writes. Choosing a valid new step changed one task relationship without changing dates or priorities.

### v380 comparing saved work cues

Synthetic case with five changes in an otherwise identical backup task: 0 of 5 shown before, now 5 of 5. The kept task is unchanged and opening Compare writes zero entries. Equivalent normalized text and unit counts remain quiet. Native Files behavior is untested.

### v381 portable appointment rollover

Synthetic late pickup: first tap after arrival previously copied the elapsed pickup first with its old departure cue; now it writes nothing, moves the next appointment first, and labels the old pickup Scheduled arrival. The second tap copies the exact refreshed preview. A still-current preview copies in one action. Overnight cue and clipboard-failure checks are simulated.

### v382 evening-review DOM

Synthetic 75 completions: 75 → 0 completion rows on initial folded Today, 20 on opening, then 40 → 60 → 75 with reveal actions. All items remained reachable and no records were written. These are DOM counts, not device timings.

### v383 focused overdue review

Synthetic completion and Undo: focus at the existing review heading after each successful action instead of at a separate page section; one named Undo is reachable before the next task. A failed save stays on its original control. Stale controls after closing caused zero writes; existing repeat rollback remains intact.

- **v384, synthetic review workflow:** Complete A, then move or clear B's overdue date: 0 → 1 named in-review Undo controls. Undo restores A but keeps B's date edit; the test for a repeating A also checks that its unedited generated occurrence is removed. This is a simulated control/record count, not a usage estimate.

- **v385, synthetic Fresh start:** A timed appointment with zero travel and preparation shows 3 → 1 time cues. Four clock states checked in a single mounted appointment button (initial, prep passed, leave passed, arrival passed); deadline/closing simulation performed 0 entry writes. This measures presentation and continuity, not iPhone timing, behavior or task completion.

- **v386, simulated midnight:** An open Fresh start used to need an explicit action to replace yesterday's displayed obligations; now 0 explicit actions are needed on return. The same synthetic task can regain focus across a due-today → overdue change. The cross-tab test checks 0 entry writes. No native suspension test or user observation.

- **v387, synthetic capture return:** A changed relative deadline after focus/visibility resume performs 0 entry writes on the review tap. Unchanged explicit dates still save in 1 tap, and plain capture still saves the exact wording without a date. No native iPhone suspension or dictation measurement.

- **v388, synthetic 65-goal list:** Launch mounts 60 of 65 selectable goals (formerly 65). Filtering full accented wording beyond a shared clipped prefix found the exact one; opening it mounts 21 full cards instead of opening and scanning a sequence of lookalikes. Two previously identical labels became two distinct labels. 0 entry/plan writes. These are counts and simulated actions, not real usage or device performance.

### v389 · Goal preview continuity (simulated browser)
- Reveal more cards after selecting an exact match: 1 forced re-selection → 0. Expanded wording stays open. Loading an unrelated update has the same result. Loading changed goal data disables Go until an explicit new choice. No entry writes.

### v390 · Safe goal handoff (synthetic)
- A replaced or unreadable next step produces zero stale Focus openings or remembered-task writes, from one old opening per repro. An unchanged next step still takes one tap; loading does not launch a replacement. No data or priority writes during the retry flow.

### v391 · Repeated recovery (synthetic)
- Distinct originals individually downloadable in the two-damage case: 1 → 2. First recovery, legacy backup format and one-tap capture on healthy storage are unchanged.
- Repeated-damage repro: capture previously remained blocked after downloading. Now a successful explicit checkpoint followed by a separate Save keeps both original byte streams and writes one new capture, with the existing priority unchanged. With no room for the checkpoint, the original and draft stay intact.

### v392 · Planning index profile (synthetic desktop)
- Node 24.24.0, America/New_York, 10,000 synthetic short-term tasks and one goal; nine three-switch samples per variant, three warmups. Compared v391 and v392 in both orders with `node scripts/profile-planning-index.cjs 10000`.
- Median graph rebuilds during unchanged Inbox → Long-term → Today navigation: 3 → 0. Instrumented time inside the graph builder dropped from 26.0–31.3 ms per tour to no calls in both pairs.
- Wall time across all rendering was inconsistent (364.9 → 425.2 ms and 387.9 → 343.9 ms). No claim of a user-visible latency gain or measured iPhone speed. A changed snapshot still rebuilds once and restores the actual current prerequisite state.

### v393 · Locate the exact priority from a goal (synthetic)
- Prioritized next step: generic “on Today” → exact visible slot number and one action to focus the linked card. Two identical task titles do not redirect the jump. Unpicked, completed, stale, or previous-day steps cannot redirect. No saved priority or date changes; no measured real-user time gain.

### v394 · Weekly Review opening (synthetic desktop)
- Node 24.24.0, America/New_York, 3,010 saved synthetic rows: 1,500 completions, 1,500 overdue tasks, 10 upcoming tasks. Five measured fresh openings after one warmup per variant; `node scripts/profile-weekly-review.cjs 1500`.
- Initial date-caption calls: 3,010 → 9. Median opening work in simulated DOM: 208.2 → 12.2 ms, same fixture and host, before/after sequential runs. Not native iPhone latency or real user behavior. Revealing another batch formats only its mounted rows; no totals, plan or date changes.

### v395 · Search re-entry after conflicting saved entries

In the synthetic harness, an outdated match at row 32 previously opened an old copy and left Search. It now stays in Search, requests one reload, and restores focus to the updated match within the same 60 visible results. A deliberate subsequent open is required; the normal current-result path still opens in one tap. Zero entry writes in the regression fixtures.

### v396 · Replacing a full Tomorrow priority

Synthetic scenario: three Tomorrow picks and two independent Today picks. Previous remove-then-add made two entry writes and temporarily reduced Tomorrow to two. Explicit replacement makes one write; Cancel makes zero. Confirmed order preserved the outgoing slot and Today remained 2/3 throughout. Undo restores exact saved rows if they are still current.

### v397 · Keep upcoming closing windows visible

Synthetic 16:45 → 17:00 foreground scenario: before, reopening Fresh start was required to see the second office window; after, zero navigation actions. The unrelated All dates control remains mounted. A 15:00 → 17:30 simulated return moves past two elapsed windows. No entry writes or priority changes. These are browser-harness flows, not measured iPhone background scheduling.

### v398 · Tomorrow planning while staying set aside

Synthetic inbox with two set-aside notes: 0 eligible before; 1 eligible after because it returns tomorrow. Selecting it writes once, leaves the note set aside today and occupies one of tomorrow’s three slots. The second note, returning later, is not eligible. Bringing the first back early is still an explicit separate choice.

### Priority actions on ambiguous saved identifiers (v399)
Four synthetic shared-identifier attempts went from one unintended entries write each to zero (Add, Move, Put first, Remove). No change in taps on an unambiguous item. This is a deterministic Node harness result, not observed data corruption on a user's phone.

### Tomorrow note retrieval (v400)
A picked note with no separate deadline row has a direct path (0 to 1 launch controls in its selected row). Back takes one action and returns to the exact launcher or the new day’s summary. Four new synthetic checks cover existing deadline duplication, deferred shelf, midnight, and changed disk. No change to capture taps.

### Completion identity (v401)
Five legacy synthetic cases each changed saved bytes before the fix and did zero writes after it. A separate unique task, in a collection also containing a duplicate pair, still completed and undid in one action each. No change to ordinary control count or user data.
An additional legacy text-link test verified zero writes rather than completing a separate goal mistaken for a task.

### Deep prerequisite chains (v402)
Reproduction: `git show 33b7e78:planning.js > /tmp/q401-planning.js`; `node scripts/profile-deep-prerequisites.cjs 2000 /tmp/q401-planning.js`; `node scripts/profile-deep-prerequisites.cjs 2000`.
Node v24.24.0, same 2,000-task chain, 5 timed samples after warmup: graph build + all task state queries 574.68ms → 4.39ms median; prerequisite property reads 4,011,993 → 13,995. Synthetic stress case, not normal operation or native iPhone. All 150 seeded mixed fixture classifications and unlock orders matched the previous implementation.

### Inbox filing and shelf identity (v403)
Both batch-filing modes and one early-return case went from one unintended entries write per action to no writes in synthetic shared-identifier fixtures. Unique filing and Undo still take one save each; a uniquely identified set-aside note returns with one save. No change to ordinary selection taps or user data. A finder test also checks the exact ambiguous note beyond the first page without duplicating its visible row. This is deterministic simulated-browser behavior, not a physical iPhone or a measured symptom outcome.
