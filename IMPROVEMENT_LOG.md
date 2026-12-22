# Improvement log

## Dec 21 · v360 · Keep unfinished important dates

The existing date form now keeps the title, selected day and yearly choice across a same-session reload. Today and the Short-term agenda share the same draft. Saving and discarding stay explicit, and a draft with an already-recorded date ID cannot replay after interrupted cleanup. Dates, priorities and backup formats are otherwise unchanged.

## Dec 21 · v359 · Open the next repeat from the completion receipt

Weekly and monthly completion now offers the exact new occurrence beside Undo. Opening it focuses that Short-term card without writing any entries or selecting a priority. A changed or unreadable tab cannot open stale content, and Undo is still available. No new setting or saved field.

## Dec 21 · v358 · Prevent accidental duplicate captures after draft cleanup fails

When the app can identify already-saved entries from its own recovery receipt, the unchanged recovered draft now offers to reopen those entries instead of saving copies. Inbox, Ideas, deadline, split and Enter paths share the same guard. Editing a draft to new wording re-enables normal capture. Identical notes without a verified receipt are not treated as duplicates. No capture-step or storage-format changes.

## Dec 21 · v357 · Reuse the workspace on the next repeat

Weekly and monthly tasks now keep their saved working location, valid HTTPS link and active idea reference without re-entering them. Finishing still creates exactly one unplanned next task. It does not carry paused work, the old clock or time log, waiting status, or closing windows. The original workspace stays intact in Done and Undo remains recoverable. Existing local and backup field formats are unchanged.

## Dec 20 · v356 · Recover an impossible second plan date in backups

A damaged legacy-style second plan date previously blocked the entire backup. Backup preview now offers to keep readable entries, clear only the impossible calendar day and its rank, and keep any other valid plan day. It never edits the file, overwrites local entries or relaxes startup validation. Non-date field types and malformed record structure still stop the import.

## Dec 20 · v355 · Keep deadlines beside the work you pick up

Fresh start omitted a deadline label when a chosen task appeared in Pick up here instead of More due today. The resume row now shows due today, overdue or an upcoming deadline alongside its existing cue. Ordinary tasks opened from this row now return to the exact row through Back to Fresh start, with the current deadline and original task identity. No new controls, priorities or notifications.

## Dec 20 · v354 · Keep the final detour return cue

The last return used to discard the only durable copy of the cue. The existing detour sheet can now resume that task after reopening, or explicitly clear its note without editing the task. Finished or replaced tasks do not receive the cue, and stale windows cannot clear a newer cue. Blank cues still finish normally. Existing entry, trail and backup shapes are unchanged.

## Dec 20 · v353 · Open large goal links on demand

Closed Short-term goal pickers previously built every choice for every visible task. Now only the picker the user opens fills its options. Long-term linked tasks initially show a count; opening it builds 20 rows at a time. Back from a task restores its goal, the revealed range and the exact task when still linked. If edits moved the task beyond that range, only that exact row is added, not all intervening tasks. No changes to dates, saved entries, priorities or backups.

## Dec 20 · v352 · Keep unfinished Inbox review dates

Review later used to reset the date after changing lists or reloading. Resume review date now restores the exact unsaved day for the same unchanged note in the same browser session, from Inbox or Today. A day that is no longer in the future stays visible for context but cannot be saved. Cancel or successful save clears the draft when storage permits. No notification, deadline, priority or backup format change.

## Dec 20 · v351 · Refresh Short-term on returning after midnight

Short-term could show yesterday’s grouping on the next morning. A focus or visibility return refreshes its deadline buckets and Today/Tomorrow buttons if a new local day has started. Open forms and disclosures, the Capture panel, and the tools dialog defer the refresh; a later return can update the view after they close. A focused task stays reachable outside the default batch, and existing selection is never applied automatically. No saved data or format change.

## Dec 20 · Developer QA · Rehearse an installed upgrade without personal data

Added a local-only rehearsal for two unchanged Git snapshots, with observable normal, unavailable, and successful blank home states. This complements the isolated layout fixture, which cannot register a service worker. HTTP and unit checks cover fixture isolation and release swapping. The available browser could not reach the local port; do not claim browser or iPhone recovery from these results. No production app or cache version change.

## Dec 20 · v350 · Recover when both the online home and current saved page are unavailable

The Home Screen could show a blank or unexpected successful host response when the current cached home was missing, even with a complete compatible prior release saved. Use the same verified prior copy as on a network error for an unmarked or non-HTML home. A recognizable live release still opens when the current cache is absent. Other routes and ordinary refusals are unchanged; without a usable copy, the original response stays visible. No new entry format or permissions. Test results use worker simulation, not actual iPhone cache recovery.

## Dec 20 · v349 · Recover unfinished related task lists

Related-task wording formerly survived view changes but was lost on reload. It now uses the existing session-only recovery pattern keyed to the original goal identity, with a warning when storage is unavailable. Review choices are deliberately discarded, including the selected next step; re-review uses current tasks. Cancel or successful save clears the draft when storage permits. No new entry or backup fields; v348 is compatible as an offline fallback. Test fixtures cover exact multiline recovery, failed saves, replacement goals and no automatic writes.

## Dec 20 · v337 · Start a written goal step without using a priority

A linked next step could open Focus from Today, but a text-only next step could only be edited or put on the plan. Save step & focus creates one linked Short-term task with no date or plan and opens the existing Focus view. The linked focus action takes over after saving; a failed or stale write creates nothing and never enters Focus. Close, completion and Undo use the existing workflow. No new storage fields. v336 recognizes the same goal and task fields.

## Dec 20 · v336 · Keep Cancel available while checking a large backup

Native file reading was cancellable, but finishing the read previously immediately parsed and checked every row, then built the preview without returning control. Large backups now yield before parsing large text, between validation groups of 500 rows, and before preparing the preview. Progress describes the phase, Cancel and newer file selection invalidate the old check, and no entry changes before confirmation. The original bad row number and full preview semantics remain. JSON parsing and preview calculation still run synchronously, and there is no added size limit or format change. v335 remains offline-compatible.

## Dec 20 · v335 · Keep and recognize comparison choices

Back and See all choices restore the original shortlist and the Compare choices button. Identical short labels receive consistent option numbers and optional full wording, which is mounted on demand. Comparisons also let you read long wording before choosing. A changed saved task blocks starting an out-of-date comparison. Finishing, closing or leaving the tool still clears temporary selections. Choosing a candidate still requires explicit confirmation before changing Today; no extra priority, storage schema or backup changes. v334 remains valid for offline fallback.

## Dec 20 · v333 · Back returns to the drawer row
- At 320 CSS px and 200% root text in the published v332 fixture, Back from Display & privacy focused the drawer heading at scroll top, leaving the original choice far below the visible body. The return now focuses that choice and reveals it in the drawer only. Where I left it → More tools → Plan my day preserves each parent row. Fresh opening, Close and Escape are unchanged.
- No new control or storage change. [W3C Focus Order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) is design guidance, not a conformance or clinical claim.


## Dec 20 · v332 · Estimate the correct dictated task
- Two notes with identical clipped titles appeared indistinguishable in What fits? → Add time estimate. Reuse planning’s disambiguated labels and read-full-note control. Short titles stay readable without another disclosure.
- Switching tasks keeps each typed number with its task in the current view. Only explicit Save updates the chosen task; the original window and priorities remain unchanged. This reduces reliance on memory and follows the existing COGA guidance. No app or symptom efficacy claims.


## Dec 20 · v331 · Keep a Focus timer with its original task
- A synthetic clock was attached to a replacement task with the same ID; completing the replacement could erase the clock. New and extended clocks record the original creation time in addition to ID. Text edits still retain the timer. Today, Focus, Fresh start and Pause do not act on a timer belonging to a different creation time. Unmatched timer data remains on-device; a new timer requires explicit replacement.
- Legacy timers without the extra field remain functional for unique IDs; they cannot inherently distinguish replacements. v330 offline fallback remains format-compatible, but the older app does not enforce the new identity check. Task and backup formats are unchanged.


## Dec 20 · v330 · Scan Today’s deadlines in shorter groups
- The v329 overflow fixture still mounted every due-today task below the priorities. Large Due today groups now start at 15 with an exact total and explicit reveal. Each reveal appends the next group in saved order, keeps earlier controls mounted and focuses the first new row.
- Moving a deadline to today or undoing a completion reveals its exact row when needed, without loading the backlog between. Important dates are unchanged and no task, deadline or priority is changed by reading the list. The COGA manageable-grouping guideline informed this design; no user efficacy measured.


## Dec 20 · v329 · Keep Today’s plan visible
- The published v328 fixture showed 26 already-closed windows above the manually selected priorities. On a new Today render, show up to two still-open closing windows; move all others behind one counted entry. The separate review starts at 15, restores the expanded batch and exact choice after previewing a window, and does not change deadlines or priorities. Inline labels still update at the clock boundary without replacing the control.
- This is based on a reproduced accessibility-tree/ordering issue and follows the already documented COGA guidance on reducing distraction while preserving explicit access. No user efficacy claim.


## Dec 20 · v328 · What fits? conflict review
- In synthetic overflow, 18 closed-window rows appeared before the first usable task; 45 due tasks all mounted in the deadline review. Initially show five closing-window rows and 20 deadline rows with counts, reveal the remainder explicitly, and focus the first added row. Keep prior controls mounted on reveal. Returning from closing-window details restores the expanded batch, exact choice and original budget. Nothing is marked or scheduled.
- W3C COGA guidance on clear, manageable groupings informs this change. This fixture demonstrates fewer initial controls, not clinical benefit or device performance.


## Dec 20 · v327 · Overnight departure on Today
- Reproduced generic “Preparation starts today or earlier” even with an exact saved plan. Today now previews readiness, leave and arrival, putting unpassed departure cutoffs first when rendered. The existing foreground tick switches the same card to “Planned leave time passed” without moving focus. No storage changes.
- Synthetic acceptance: a 12:10 AM arrival with a 60-minute trip and 20-minute prep shows 10:50 PM and 11:10 PM the prior day. After 11:10 PM, arrival remains visible but the old preparation cue is removed. Date tools still open the same plan; no priority slots are changed.
- Existing W3C COGA guidance supports showing required information at the point of action; this is a design rationale, not measured ADHD efficacy.


## December 15, 2026 · Cycle 1: Read, file and recover

Baseline: PR #3 / `aff4caf`, live worker v175, 552 tests each in New York and UTC. No open GitHub issues or PRs found. The desktop browser opened the published Today view. Existing advanced changes are accounted for in IMPLEMENTATION.md.

A long note in File several could show only its opening words. Added **Read full note** with the original line breaks, without leaving the batch or changing selections. Bounded names identify each field for screen readers. Added the same task-details protection to both filing modes. Added a single **Undo filing**, preserving all original fields; it expires at the next save and refuses stale-tab writes. No changes to storage keys, entry schema, backup format or manual priorities. Cached shell v176.

Four synthetic regression tests reproduced the gaps before implementation, then passed; full 556-test suite exercised both time zones. Wider evidence, decisions and limits are in RESEARCH.md and METRICS.md. Actual deployment confirmation is separate from these tests.

## December 15, 2026 · Cycle 2: Keep older open tabs usable during an offline update

The new worker used to delete all previous caches on activation. Simulated an old client requesting the exact older script URL after a newer worker claims it, plus broken cache access. Keep one previous usable shell (not an empty cache from an interrupted install). Match only this app's approved exact-version asset URLs. Do not use old HTML as the current navigation cache. If cache access fails, try the network for current assets. No personal data is read by this worker. Cache v177; four extra offline-harness tests. Physical iPhone upgrade/eviction still needs testing.

## December 15, 2026 · Cycle 3: Recover unsaved capture text after interruptions

When shared draft storage is newer or temporarily unavailable, keep the exact multiline text in the current tab’s session storage if possible. A reload restores it separately; explicitly saving or discarding it never replaces the other tab’s capture. An explicit Copy draft action appears only on the exceptional path, and selects the original text for manual copy when clipboard access fails. Finishing a normal capture is unchanged. Five focused tests cover reload, isolation after clearing the field, discard, temporary storage recovery and clipboard-denial handling. Tab closure or eviction is not recoverable; save the note or copy it explicitly first.

## December 15, 2026 · Cycle 4: Keep broad Search results manageable

Synthetic broad search mounted 2,000 result cards at once. Render 30 at first; Show more appends the next group and moves keyboard focus to its first result. Show all preserves access to the whole ordered list. Opening a card and returning restores its place in the same expanded result set; changing the query or filters returns to the first window. Ranking, full result count, disambiguating notes, and preparation of all matches are unchanged. Three regression tests cover large collections, return focus and filter resets.

## December 15, 2026 · Cycle 5: Preserve safe filing choices across a refresh

A stale-tab save was already correctly blocked. Loading newer entries used to drop every partially completed choice, even when those notes were unchanged. Offer Resume filing with only unchanged picks/routes. Changed or missing notes are never applied; the plan remains unsaved until the user confirms. Recalculate eligibility against current data, and drop a recovery after any subsequent saved change. After review, the guard also recognizes paused work, waiting notes, units, workspaces and related task details added in QC-19–36. Three focused tests cover both modes and metadata safety.

## December 17, 2026 · Capture review and recovery

On v180, the split preview focused Save past optional dates both on opening and after a stale Save. Start at the preview heading when dates are present and after a stale Save; undated batches keep their direct Save focus. Make the tab-close limit explicit before and after a same-tab draft reload. Treat backup and recovery download clicks as requests, not proof of a file receipt. Existing entry/backup bytes, optional choices and manual priorities are unchanged. Five added regression checks passed; full local gate 576 in both time zones. Physical iPhone, Files receipt and VoiceOver remain unverified.

### December 17 follow-up · Keep your place in capture review

When dates rebuild on return after midnight, refocus the same unchanged checkbox and preserve its choice. A changed checkbox or previously focused Save moves back to the heading; focus outside the date list and Save stays where it was. Escape closes the review first and returns to its button without discarding the draft; a second Escape closes capture. Four regression cases failed before the fix; an additional unchanged-day case guards unnecessary rebuilding. Local gate: 581 in both time zones. No schema changes.

### December 17 · Resume paused work without replanning

The paused note was already visible, but an unpicked task’s home action only opened its list. Add a deliberate Resume in Focus path from the home pause card with Open task still available; open paused entries from Paused & parked in the same view. The selected-priority action says Resume when a note exists and stays visible in Compact Today. Temporary Focus is scoped to the open task and local day, does not write a plan or start a timer, and supports completion and Undo on the original task. Five tests reproduced the missing behaviors before implementation; 586 passed in both time zones after. The existing ready-to-resume research in RESEARCH.md supports evaluating visible return cues; it does not establish app efficacy.

### December 17 · Return to the paused task list

Focus from Paused & parked now offers Back to Paused & parked (also Escape), reopens the list and focuses the original task by stable identity. If the pause was cleared, the paused-work heading replaces the missing row. Closing the reopened list restores its launcher; midnight returns to Today instead. Completion still exits to Today with Undo available. Three reproduced failures, two additional invariants, 591 tests passing per zone.

### December 17 · Estimate without leaving What fits?

An unestimated task was counted but there was no direct input; users had to leave the calculator and re-enter the time window. Add an optional editor scoped to ready, unestimated tasks in the current calculation. Save only the explicit whole-minute estimate and refresh matches in place, preserving all calculator fields, planning choices, and the existing Undo receipt. Invalid input, failed writes, stale tabs and midnight leave typed minutes available without overwriting entries. This applies the existing optional planning/accessible input rationale, not an assertion of clinical benefit. Five regression tests reproduced the gap; 596 passed per zone.

### 2026-12-17 • Preserve planning context in What fits? (v186)
- Reproduced Back resetting free time, buffer, clock mode and inclusion, and a preview silently replacing the unsaved estimate editor.
- The combinations and deadline-conflict previews now return to the same inputs and launcher; if the launcher no longer applies, focus returns to Time available. Remaining time is recalculated, a disappeared departure is never replaced by a different event, and transition minutes survive repeat visits until the sheet closes. Preview navigation asks the user to save/cancel an open estimate first.
- Preview state lives only in the open sheet; no new storage keys, changed priorities, or backup schema changes. No physical iPhone or VoiceOver verification in this cycle.

### 2026-12-17 • Morning overview shortcuts (v187)
- In a rushed morning with open Inbox review or full priorities, reaching urgent dates and goals required scrolling past task cards. A compact, conditional Today group now shows current-day/deadline counts and the number of visible goal previews, before the cards.
- The two targets jump and focus the existing sections; no new panel, notifications, plan or data changes. Current and overdue task counts are separate from important dates. Quiet view keeps its original uncluttered behavior, and a clear morning gets no new controls.
- Compared with the old scroll-only route, these destinations are one tap from the new strip. This is a deterministic navigation check, not an observed speed or accessibility benefit. WCAG target sizing and visible focus informed the controls; no claim of conformance or real-device validation.

### 2026-12-17 • Preserve your place when reviewing dates (v188)
- Week and month opened the original item but left Today as the only return route. The app now offers a direct Back action at the original item, restoring the expanded calendar and keyboard focus without choosing or changing priorities.
- A changed or archived item falls back to the remaining day, calendar summary, or Deadlines & dates. Midnight returns to the current date section instead of reopening yesterday's selection. Archiving and Undo still work.
- A local “No deadlines or important dates today” line separates a clear calendar day from overdue/next-seven-day commitments. No new controls at the top of Today. Navigation state is in memory only.

### 2026-12-17 • Understand a backup before restoring (v189)
- Import preview shows destination counts and separates same-ID entries already present from repeats within the file. On request, it shows at most eight new item examples, in file order, without mounting the entire backup as a list.
- Reports which entry first failed validation in a parsed backup; nothing is imported from an invalid file. Choosing a replacement file, canceling, or requiring a new preview clears old example text and closes the disclosure.
- Preserves the original backup format, duplicate policy, priority caps, pause information, existing local entries and single guarded write. The app reports a failed storage write rather than implying those items are saved.

### 2026-12-17 • Keep large completion histories easy to open (v190)
- Done previously mounted every completion and archived item at once. It now opens with 30 cards, retains full group counts for visible groups, reveals up to 30 more per tap, and focuses the first revealed item. The full history remains searchable, and an explicit Search or review link can surface an older entry without mounting every item above it.
- Restore stays in the visible window and focuses a nearby card. If a local storage write fails, the item stays in Done and focus returns to Restore, instead of treating the change as session-only.
- No change to completion dates, sorting within a date group, archive policy, plan rules, stored history or backup format.

### 2026-12-17 • Keep big Short-term lists navigable (v191)
- All items, No deadline and With a deadline mount one 30-card batch first. With a deadline shares the initial space across overdue, due-today and upcoming groups, so a long overdue list does not consume the entire window. Later batches follow existing date order.
- Search and calendar can open a specific item outside the window without mounting the entire list. The original Back action remains, and Undo restores both the item and focus. Filtered deadline edits still return to the filter when the edited task no longer qualifies.
- The separate Important dates agenda, stored entries, plan choices and backup format are unchanged. No dependencies or new storage keys.

### December 17: repeated Review later (v192)
- Before: the history view claimed a new review date had been saved, even when opened manually. The review offered actions without showing the current review date or saved starting cues. Back from its three editors opened unrelated tools.
- After: the existing opt-in review shows recent count, current review date if pending, and saved first step/start cue when present. Back from the existing three tools returns to the same review. A changed stored list blocks opening a stale action. No changes to Review later scheduling, priorities, storage format, or the prompt cap.
- Product rationale: make context available at the decision (W3C COGA memory and navigation guidance in RESEARCH.md); not an assertion of clinical effects. No additional dashboard.

### December 17: Focus on a goal’s next step (v193)
Today previously showed a linked next step but required leaving the goal preview or adding the task to Today to work on it. Open the existing task in Focus, including its saved start cue, estimate, deadline and pause context. The action stays visible on Compact Today. Back restores the goal launcher, and completion is explicit and undoable. Standalone text, completed or missing steps and hidden goals gain no new action. No task is created, priorities and dates remain manual, and no storage format changed. Design follows the recognizable-navigation and memory-support guidance in RESEARCH.md; efficacy of this layout is untested.

### December 17: return from linked work (v194)
A linked task previously opened its original list but lost the originating goal, task row, and filtered Goal overview. Back now reopens the correct goal at the linked-row button, completed section, or remaining-task heading as appropriate. A missing/replaced goal routes to Long-term; changing tabs discards the temporary path. Kept the original task editor and bounded Short-term list. No changes to task relations, settings, plans or backups. W3C COGA navigation continuity rationale is in RESEARCH.md; no clinical claim.

### December 17: useful re-entry in Fresh start (v195)
Old overdue tasks previously occupied the one date preview ahead of items due today; paused work opened the original task list instead of the saved Focus context. Fresh start now previews a due-today obligation when one exists, labels overdue and important dates, and keeps the full count and All dates available. Resume goes to Focus without using a priority slot, and Back returns to the review and saved row. If there are no pauses or Today picks, the remembered task is a fallback only with opt-in. Back from What fits also returns to the review. Old date actions recheck the local day. These are context and navigation improvements (W3C COGA in RESEARCH.md), not evidence of symptom benefit. Nothing schedules, completes, or changes entries on open/return.

### December 17: replace a Today priority from the task’s original list (v196)
A full Today plan previously rejected Add to Today from the original Inbox and Short-term task cards. The same existing explicit swap and Undo workflow is now available from those two lists. It keeps the list and filter open, shows Undo next to the task, and preserves the original entries, deadline and Tomorrow choices. No slot preselected; no swap until confirmation. Existing Today Deadline and Review Inbox paths remain. Shared implementation, no schema or backup changes.

### December 17 • saved capture handoff (v197)
- Reconstructed v196; baseline 668 passing in each zone. A receipt could open a stale Inbox location or review stale note text after a second tab edited the entry. Planning rejected a stale write but explicitly loading the latest entries discarded the receipt.
- Open, review, and planning now recheck saved entries. On a conflict, an explicit Load latest entries brings back the receipt (same ID and creation time) with current eligible actions; it never opens or plans automatically. Filed and completed notes open in their current list; missing/replaced entries lose the shortcut. Beginning a new capture clears the prior receipt.
- Regression tests cover tab conflicts, renamed/moved/completed/replaced entries, manual retry, independent plan caps, draft priority and stale callback invalidation. No new stored fields, layout panels or tap in uncontended capture. Focus goes to Load latest on conflict and then the restored Open saved item unless a draft or filing resume takes precedence.

Both full suites passed: 674 tests in America/New_York and UTC, including six new handoff tests. Independent patch review found no blocker.

### December 17 • selected task-file preflight (v198)
- Reconstructed v197 and verified 674 tests in both zones. The one-task transfer already filtered data, but had no final selected-field summary; a previously paired task could still export old task/reference text after another tab edited it. Concurrent file reads could open the older selection or clear the newer input.
- Transfer one task now lists the exact fields that the download will contain, updates the list on each choice, and blocks stale snapshots before any download. The file reader ignores superseded results and resets the currently active file picker after an oversized file; leaving the review cancels pending previews.
- v1 file schema, default selections, manual transfer, independently kept local priorities/deadlines, offline assets and backup format are unchanged.

Both complete suites passed: 679 tests per zone, with five new transfer regressions. Independent patch review found no blocker.

### December 17 • Weekly review date windows (v199)
- Reproduced a review where nine earlier overdue items occupied all three preview rows and hid every near-term deadline. Split the existing date section into today plus six days, followed by overdue. Each keeps its own count and three-item preview. An empty near-term window is explicit.
- Back to weekly review goes to the same row even after changing its deadline across groups; if the row leaves the window it goes to a nearby item in its original group or the dates heading. The date query, existing review windows, local-midnight rollover, and completed-item/goal navigation stay intact.
- Six new synthetic tests cover crowded weeks, independent disclosures, move and dismissal focus, annual events, expired past events, and empty states. No date, plan, or backup format changed.

Full suites passed: 685 tests per zone (America/New_York and UTC); independent patch review found no blocker.

### December 17 • Search return continuity (v200)
- Reproduced two lost positions: editing an exact match into a lower-ranked match outside the 30-card window, and editing a result so it no longer matches. Both sent focus back to the search box despite other results being available.
- Back to results preserves filters and ranked page size. A still-matching but hidden result gets one temporary, labeled card outside the ranked list. Revealing its normal position removes the temporary card before adding the ranked one; changing the search clears it. When the item stops matching, the neighboring result is focused and the reason is shown; an empty result set still focuses the search box.
- Five new synthetic tests cover demotion, progressive reveal without duplication, removal from a filter, explicit filter reset, and no matches. No matching rules, ordering, data format, default window, or save behavior changed.

Full suites passed: 690 tests per zone (America/New_York and UTC). Independent patch review found no blocker.

### December 17 • follow-up review in one pass (v201)
- The prior flat list used secondary labels for due versus future check-ins. Back from a follow-up opened general task tools, and every save or resolution closed the list. Grouped ready and future check-ins in the existing sheet, with exact check-in dates separate from deadlines.
- Back returns to the original row without writing. Saving or resolving from the list brings it back and focuses the moved task or a nearby row/heading. The direct task-tools editor retains its previous close-on-save behavior.
- Resolving a check-in does not complete, reprioritize or reschedule its task. It arrived may still set the already saved next step; Stop waiting keeps the previous step. Writes are guarded against stale storage, midnight and retired controls. Editors retain input on failed save; a list opened before midnight refreshes before opening a row.

Complete suite: 698 tests passed per zone (America/New_York and UTC); independent patch review found no blocker.

### December 17 • Offline update consistency (v202)
- An active worker previously passed through any successful home HTML, even for a different release whose scripts might fail to load after the connection dropped. An install accepted the HTTP contents without checking that the cached page referenced that worker’s assets.
- Added an early release marker and a bounded check of the first 4 KiB of successful home-page HTML. A current worker keeps its usable cached home page while GitHub Pages serves a different release. When no cached home exists, the network result is still returned. Other site paths, ordinary HTTP 404s and non-GETs do not get an offline app substitute.
- The install refreshes HTTP cached assets, requires the matching HTML marker and references, validates critical script/style response types and exact SHA-256 digests, and only then activates. Failed staging is discarded without removing older-version caches. App data and the backup format are unchanged. Seven synthetic tests exercise mismatch, healthy and uncached paths, off-scope requests, mixed assets, and split stream chunks, including old script bytes with the right MIME type.

Full suites: 705 tests passed in each zone. Independent review found a MIME-only gap; a regression and SHA-256 verification fixed it before merge.

### December 17 • Prerequisites in Focus (v203)
- Focus exposed only the name of a direct blocking task. It had no way to see where to start when that task in turn was blocked. Added an optional review on blocked Focus cards only. The review traces the existing links, shows the first step and its saved pause/starting cue, and folds the rest of the sequence behind a disclosure.
- Waiting steps are clearly labeled; missing or circular links offer repair rather than a misleading ready task. Back from repair returns to the preview. Closing review restores Focus; opening a task uses its existing destination and does not change priorities, dates, or links. Stale data blocks navigation.
- Seven synthetic tests cover chain order, completed endpoints, broken/circular links, waiting, pause cues, unchanged priorities, exact close focus and concurrent edits. The offline release marker and digests were rebuilt from the tested files.

Complete suites: 712 tests passed per zone (America/New_York and UTC); independent review found no blocker.

## December 17: Search formatting and calendar accuracy (v204)

Kept ranking, cross-page duplicate context, focus, and the 30-card initial window intact. Within a refresh, reuse deadline/review/saved-date strings, shared goal captions, and duplicate capture-day formats. Reuse the folded note for ranking and excerpts rather than folding the long note again; preserve original accents and whitespace-offset tracking. Archived yearly dates now refresh their next occurrence after midnight. No extra controls, persisted data, or dependencies. A synthetic 1,200-match single-deadline query required 1,200 date-format calls before and one after; this operation count is not phone latency. Five new integration regressions cover window reveal, duplicate openings' date context, chronology, label roles and midnight. Full suite: 717 per time zone; offline test and digest verification included.

## December 17: Returned notes in Today’s Inbox review (v205)

Reconstructed v204. Returned notes already came first but their status was hidden behind the collapsed summary, and setting another review date required the full Inbox. Added an explicit count only when notes are back, and reused the existing date editor on those rows only. After Save keyboard focus moves to the next existing note, the summary, or the success receipt; Escape returns to the launcher. Future dates stay out of the open queue. Stale entries, invalid dates and midnight cannot silently reschedule. No change to notification capability, priority selection, stored schema or capture. This follows the existing W3C COGA visible-cue rationale rather than assuming a clinical effect. Five new regressions; 722 tests in each zone. Physical iPhone and VoiceOver remain unverified.

## December 17: Resume ordinary item edits (v206)

Verified baseline: switching views, midnight and explicit storage refresh could rebuild the card and lose unsaved wording or optional metadata. Ordinary edits now retain only changed fields in in-memory tab drafts, identified by item ID and creation time. Resume restores the draft after a view rebuild or safe refresh. If saved editable fields changed, a read-only copy panel shows the changed fields and an explicit discard action; it cannot replace newer text. An unrelated deadline is preserved when a resumed edit is eventually saved. Cancel and successful Save clear the draft; no schema, backup or cross-tab changes. Tests cover ordinary routes, midnight, unrelated and overlapping concurrent changes, cancellation, identity and disk failure. Physical iPhone text selection and dictation remain unverified.

## December 17: Milestone handoff from Today (v207)

Reconstructed v206: Today showed milestone text but editing required finding and opening the goal’s disclosure. A direct route opens the existing editor on the correct goal. Back focuses its original card/launcher and reopens overflow when needed. It refuses to discard a changed field silently. Stale storage prompts a refresh; a missing or hidden origin returns to the Today goal heading. No change to either plan, milestone schema or completion rules. Seven tests cover direct access, focus, return across midnight, removed/hidden origins, changed wording and stale tabs. This is a navigation improvement, not a claim about goal attainment.

## December 17: Slow connections no longer block a saved home screen (v208)

Reproduced an offline-worker hole: its saved home was available after a rejection, but not while a weak connection hung before headers or during release-marker validation. A two-second network grace period offers the verified saved shell for the app home only; an uncached browser keeps waiting for the real page. Late cache reads cannot abort an already-returned online response; abort the pending fetch only if the cached shell wins. Six deterministic tests use a synthetic clock and stream, including cache races and unrelated paths. This does not bound the entire response body after a matching header is accepted, cache I/O, or physical device loading time.

### v209 · Estimate within a Today combination
- **Baseline:** v208 / PR #32; 741 tests per zone. The combined time preview described missing durations but did not edit them. Individual What fits? already did.
- **Decision:** Reuse the individual estimate editor in the combined preview. Keep the available time, wrap-up, switching time, both plans and task text unchanged. Only ready unestimated Today priorities can be selected. The Back button and other preview routes keep the draft until Save or Cancel.
- **Checks:** Seven new simulated UI regressions: draft-safe navigation plus valid save and recomputation, scope and cancel/focus, stale storage, midnight, invalid/failed write and elapsed stop. Full suites in America/New_York and UTC. No hardware or real-world ADHD effects measured.

### v210 · Scan a month as a list
- v209 displays day number and compact codes in a seven-column calendar. Dates only is an optional one-column view with full counts and up to two abbreviated item names per marked day; tap for the original full day and entry. Keep the clear days in the default grid. The same in-memory month/selection model powers both.
- Five simulated regressions check exact counts and previews, selection/calendar restoration, empty and leap months, exact Back focus, and a stale checkbox across midnight. No task, date, backup setting or priority writes.

### v211 · Try a first move without changing the task
- **Baseline:** v210; the existing Try without saving button dismissed the only display of a typed step. It now displays that step above the saved cue in the existing Focus view and provides an explicit way to stop trying it.
- The short-lived cue is held in the current Focus state, not storage. Original first step, priority rank, deadlines, backup and note stay unchanged. Returning from an Inbox Clarify trial restores the launcher. Save remains explicit.
- Eight simulated regressions cover temporary and saved cues, Back/reload, stale/blank inputs, local midnight, plan cap/completion/Undo, and explicitly keeping a cue, and a reviewer-found return gap in an expanded Short-term window. Physical iPhone and actual initiation outcomes remain unverified.

### v212 · Resume a split capture review
- v211 recovered text after reload, but previously checked optional deadlines started unchecked again. The existing review button offers Resume split review when there are recoverable selections. Matching dates are kept; shifted dates are unchecked and the review heading is focused. Cancelling, editing, filing, or discarding clears the saved choices.
- Checkpoint is browser session storage only and not part of backups. Independently opened tabs don't share it, but a browser's Duplicate Tab may copy temporary state. Actual saves and atomic batch behavior are unchanged.
- Seven simulated regressions cover same-tab reload/explicit save, local midnight, independent tabs, cancel/edit/discard, storage failure, closing the capture form, and an isolated competing draft. Physical iPhone/dictation remains unverified.

### v213 · Explain differing copies skipped during restore
- v212 told the user how many same-ID items were skipped, not why the copies might look different. This cycle compares seven visible fields, preserves local versions, and shows the first eight differences on request, including at the first changed portion of a long note.
- A backup with no new items can still be inspected without an import action. A reviewer noted that this separate comparison needed a dismiss path, so Dismiss comparison and Escape remove it and refocus Import backup. No schema, import rules or backups change. Six simulated tests cover mixed and zero-new imports, identical copies, long text, large lists/reset and dismissal.

### v214 · Reuse a task as a goal’s next step
- v213 handoff accepted free text after completing a step, requiring a separate trip to Long-term to reuse another linked task. The handoff can now select an existing open linked task, display its due or waiting context, and update only the parent goal. The original task, old completed step, Undo and both plans remain intact.
- Eight regressions cover explicit selection and Undo, status/date context and scope, preservation of unsaved custom text, unavailable IDs, concurrent edits, detached and canceled controls, and local midnight. No new records are created by linking.

### December 18: keep the saved plan visible when storage fails (v215)

Injected a failed browser write into the published v214 workflows for selecting, removing and reordering Today priorities and choosing a goal step. Previously the app changed the live view even when the change did not survive a reload. Entry mutations now commit to storage before changing the view, with existing specific messages or a clear fallback. Optional inline dates reset to the actual saved date on failure. Capture text, recovery downloads, the stale-tab guard, and the three manually chosen priorities are unchanged. No new storage, taps or controls in the successful path.

### December 18: retry loading saved entries without leaving capture (v216)

When the first browser storage read failed, the app showed a normal empty view, offered an empty backup, and had no in-app route to recover. Now the existing refresh panel explains that entries have not loaded, offers Retry loading entries, and keeps backup import/export unavailable until the original entries can be read. The capture draft remains editable and is never saved over an unseen collection. No change to data format, offline assets, or normal-use tap count.

### December 18: avoid full-list scans for linked goal steps (v217)

An explicit goal link used to scan every saved entry for each goal while searching. Build an index of candidate records grouped by goal the first time a lookup is needed for a loaded collection. Reuse it for Today, Search and goal detail. Keep the legacy first matching record, explicit-link eligibility, and current titles after save or refresh. Search still matches the same entries and initially shows 30 cards. No new controls, priority behavior or persisted fields.

### December 18: open large Inboxes in manageable batches (v218)

Inbox and Review later now independently show up to 30 notes initially, then offer another batch. Returned notes retain their existing precedence. Opening an older result shows that note and preserves Back to results without rendering the whole collection; bringing a note back early focuses it in the active list. Batch filing still covers all eligible notes. No automatic filing, reminders or priority changes.

Independent review caught an older Inbox card disappearing on return from a temporary Focus trial. Back now restores the expanded window and returns keyboard focus to the original launcher.

### December 18: show same-day appointments and task deadlines together in Fresh start (v219)

Previously the first obligation in the combined list could hide a different kind of obligation on the same date. Keep up to one appointment and one task due today in the existing Fresh start panel. Old overdue tasks stay out of the preview when a current obligation is shown; All dates still opens the full agenda. A visible task isn’t repeated under Pick up here unless there is a saved pause note that offers a distinct resume action. No automatic priority writes or new panel.

### December 18: keep the saved app available when the host returns a blank page (v220)

The service worker already fell back on connectivity failures, temporary server errors and mismatched HTML. A declared non-HTML 200 or an empty 204/205 on the exact app home instead appeared successful and could show a blank or placeholder page. Use the existing cached copy for these responses when available, without rewriting authentication errors, true 404/410 responses or unrelated paths. First-time users without the app cached still see the actual network response. No change to saved entries or backup format.

Independent review identified an unused network body that could continue downloading after fallback. The worker now aborts it only if the saved copy actually replaces that response.

### December 18: follow the system’s dark appearance (v221)

Quick Capture’s default was locked to a light background. It now follows the phone’s current appearance in the main views and tool dialogs, with no settings screen, stored preference, or changes to capture or priorities. Used semantic colors so fields, active buttons, overdue text and keyboard focus are visible on dark surfaces. The original light colors are retained. The shared CSS and HTML still ship in the verified offline cache. The Home Screen launch splash and native iPhone behavior are separate from the site theme.

### December 18 · Verify the local snapshot before exporting (v222)

The normal backup previously serialized the current tab's in-memory entries even if another tab had saved newer items or the primary storage read would fail. It now checks for the same saved snapshot before creating a file. On a cross-tab change it opens and focuses the existing Load latest entries control; users retry export explicitly. A failed read does not request a download. If parsing exposed only some entries, the readable-only backup remains available, but the receipt directs users to download the original recovery data too and does not record a fresh normal-export indicator. Export format and recovery bytes are unchanged. No extra step on the ordinary path.

Three focused synthetic tests failed at v221 and were corrected. The previous live build's forced-dark capture in a 320 × 300 CSS px fixture was also checked in desktop Chrome: 305 px client and scroll widths, initial Save fully visible with the capture field focused, and keyboard focus landed on Save 2 items for synthetic split review. This is not a native iPhone keyboard, larger text, or VoiceOver check.

The initial full run surfaced an older test that explicitly expected a stale file. Its receipt and no-primary-write checks remain; it now additionally requires zero stale downloads, focus on Load latest, and a current file after retry.

### December 18 · Make editable text grow (v223)

The first cycle published a synthetic 320px fixture with 200% root-text stress and added a VM test for isolation. The second used it to find a concrete mismatch: date labels and capture text grew to 32px; date title and day remained 16px. Use the browser base size instead of overriding it with 16px, and let date/search/planning/editor controls that had a fixed 16px font grow with the root while keeping 16px as their minimum. Default 16px sizing remains the same. No app settings, required taps, data changes, or dependencies. Verify larger and standard text on the published build before claiming a visual result.

### December 18 · Inspect a task before choosing it (v224)

Before this change, Today’s undated picker and Plan tomorrow shortened labels at 100 characters. Two synthetic captures with an identical opening and different final lines could not be distinguished in the picker itself. For a selected long or multiline note, a collapsed Read full note disclosure now shows the exact text in the same form. The disclosure is read-only and resets when the choice changes; for short selections, a wrapping plain-text line also exposes wording that a narrow native select could clip, with no extra control. A separate Add or Move remains required, and existing full-plan, midnight and stale-save guards still apply. Reuses the preview already used for long picked Tomorrow tasks. W3C cognitive accessibility guidance supports making the information needed for a decision available at the point of use; this is not an efficacy measurement.

### December 18 · Preserve competing pause notes (v225)

If another tab updated a pause draft or the device rejected draft storage, the current editor kept the text only in its textarea. Closing it lost that copy. Now a separate recovery copy is available from Today or Paused & parked. It lives in this tab, survives a same-tab reload if tab storage is available, and never replaces a saved pause or the other draft. The editor offers text selection on failure, and says to copy before reloading if tab storage also fails. An unreadable shared draft list is no longer treated as empty for writes; in a readable list, unrelated damaged rows are retained, and a damaged or duplicate matching row cannot be replaced through this editor. No backup format or ordinary pause action changed. The ready-to-resume research motivates preserving the cue; it does not establish app effectiveness.

### December 18 · Predictable keyboard and Focus controls (v226)

Major reassessment of v225 recorded fifteen scored candidates in BACKLOG.md, including evidence/acceptance, size, burden and risk. Three selected improvements are independent of backup compatibility and share an interaction goal: do not surprise people using the keyboard or returning to their task. IME composition-confirming input is not treated as an app command, normal capture keystrokes remain; I’m stuck subtools return one level, and Back from the direct Focus route resumes the same Focus screen; Quiet view retains a stable name with its existing pressed state and persistent preference. Five synthetic checks were red before the changes. No data format, deadlines, plan behavior or navigation destination outside these routes changed.

### December 18 · One pass per collection for backup plan preview (v227)

Before previewing a backup, plan capacity was computed by scanning saved and imported entries again for each distinct planned day. Count occupied days per collection instead, then apply the same overflow and rank rules. The date of the preview is captured once. Existing priorities retain order; the format, legacy date handling, all-or-nothing preview, duplicate rules, and write boundary stay unchanged. A seeded comparison used the old per-day rule as a reference across 18 mixed backup fixtures. The reproducible desktop benchmark covers 8,000 saved items, 4,000 backup items, and 480 planned days. See METRICS.md for limits.

### December 18 · Recover interrupted parked thoughts (v228)

Park a thought kept a competing draft in memory, then could reopen it against the other tab’s newer draft. Failed shared reads could look like a missing value, and the former Discard path could blank the editor without leaving it. The parked editor now tracks the exact observed shared value. On conflict or a failed write, its text remains separate, using same-tab storage where available; the user can select text to copy if even tab storage fails. Recover parked thought under Paused & parked offers the existing Inbox/Ideas choices for this separate copy without clearing the other draft. A failed or malformed shared read does not authorise overwrites. The main capture draft, priorities, backup format and normal one-save behavior are unchanged.

Independent review also identified ID reuse: the recovered draft now checks the original task’s creation identity, using a generic Park when that task was replaced. Review labels on newly parked entries use the same check. Existing ID-only drafts remain readable.

### December 18 · Find the next obligation or a goal from Fresh start (v229)

In a synthetic morning with one appointment and two overdue tasks but no task due today, Fresh start counted three obligations yet showed only the appointment. Keep the original compact default, and offer one collapsed, read-only overdue preview in that case. A task due today still stays visible ahead of old work, and All dates remains the route to the full list. Add See long-term goals only if a goal is already chosen to be visible on Today; it opens the existing goal section without selecting or ranking a goal or task. Both new routes check for a stale list. No new dashboard, storage or reminder.

Independent review found a duplicate when the overdue fallback was already the task under Pick up here. Keep that task reachable directly with an overdue label rather than showing another disclosure. A genuinely distinct saved resume note still has its own route.

### December 18 · Restore readable notes without inventing dates (v230)

A file containing a syntactically ISO-shaped but impossible deadline or primary plan date was accepted unchanged, so a task could appear under a calendar day that never existed. Preserve the otherwise valid new note; before import, state how many deadlines and planned days will be left unset. Only the explicit Import without invalid dates action applies that result. A cleared primary plan no longer carries its rank. Existing device entries, skipped duplicates, valid leap days, the secondary plan, original backup bytes, and startup compatibility remain unchanged. This is not general backup repair: malformed rows or invalid dates required for an important-date record still stop the entire import. The v227 reference test continues to compare valid dates, with separate tests asserting the new malformed-optional-date behavior.

### December 18 · Guard routine templates and running checklists (v231)

Reproduced a loss case in the synthetic harness: when a routine storage read failed but writes still worked, New routine treated the list as empty and overwrote the unseen template and its in-progress checklist. The routine tool now distinguishes missing, unavailable and damaged data; Retry preserves the original bytes and read failure at Save leaves the current editor open for retry. Damaged raw data can be downloaded separately on request, without modifying it. Writes compare the exact bytes just observed. An object edited while routines cannot load retains its existing routine link; a scanned routine code does not claim to be unknown until the list can be checked. Valid routines continue to run and export with existing formats. Unrecognized rows in a readable array are preserved by value.

Independent review also found that an unlisted code in a readable but partly damaged collection could be replaced with None by an unrelated location edit. It now stays selected as Current routine unavailable until deliberately changed; explicit unlinking remains available.

## Dec 18: Deliberate detour handoff (v232)

The first eligible task was selected automatically, and long notes with a shared prefix could not be distinguished before switching. The chooser now starts empty, gives access to the selected task's exact wording, and checks saved entries again before recording the switch. The return cue, task references, running timer and both priority lists retain their existing behavior. Existing cognitive-accessibility guidance on recognizable labels and optional detail informed this choice; no user efficacy claim.

## Dec 18: Reuse Search text while typing (v233)

A bounded in-memory cache reuses normalized note text and reusable lexical fields only for the currently loaded entries array. A save/reload invalidates dependent text together, including linked steps. Result ranking, dates and visibility stay query-specific. The 5,000-note synthetic benchmark and results are recorded in METRICS.md. One new integration regression test verifies linked tasks, first steps and completion notes refresh without writing data. Both complete time-zone suites passed 860 tests.

## Dec 18: Leave Focus without composing a note (v234)

An interruption does not always leave time to write a cue. Pause now offers an explicit exit using the existing Focus Back destination. It leaves any timer running, retains the saved checkpoint and stored draft separately, and does not change plans. If new text is not safely stored, the exit stays in the sheet and offers recovery or manual copy. This is a choice-reduction hypothesis, not a claim about clinical effectiveness. Editing a pause from a non-Focus view is unchanged.

## Dec 18: Time windows in Fresh start (v235)

Fresh start now shows saved preparation and closing cues next to already-visible items, or at most one additional open time window. A later appointment can require preparation today; a later formal deadline can have an earlier closing time. Both remain distinct from the due count and the manual plan. Back from the existing timing editor restores the same Fresh start row when still available. A stale, expired, or day-old cue is checked before opening. This is an evidence-informed visibility improvement, not a clinical claim.

## Dec 18: Calendar reminders keep the selected instant (v236)

Departure and closing-time presets preserve the calculated instant until the day or time is edited. During a repeated hour, the preview and corresponding preset buttons identify the offset; either future occurrence is selectable. Download and preview share one clock validation and refuse stale disk entries. Restored the original dark notice color after the version edit touched a matching color value; the existing contrast test caught it before merge. No alert is scheduled by Quick Capture itself.

### v237 — Find backup tools from Device data
- The empty v236 Today view already placed Export below the first screen; Device data explained backups but had no direct route. One button there closes the sheet and moves visual and keyboard position to a labeled destination at the existing controls. Neither export nor import starts, and unconfirmed preferences are not saved.
- Considered a permanent top-level backup action and a second pair of controls in settings; rejected both because backup is occasional and the existing guard, preview and Cancel behavior should have one implementation. The new route is navigation only, available offline with the verified shell.
- Added synthetic checks for data and preference preservation, read failure, normal Cancel focus and 30-note layout fixture isolation. Native iPhone Files and VoiceOver are separate checks.

### v238 — Ready to check in Fresh start
- Morning obligations already covered explicit deadlines, dates, and a resumption cue. Follow-up checks and returned Inbox notes were in different Today surfaces. One collapsed, conditional Ready to check disclosure brings the two routes together without a new queue or repeated task cards.
- Follow-ups reuse Check now with the existing editor, date freshness and row return. Back returns to the same shortcut or nearest remaining section. Returned notes open the existing Today Inbox review with the first returned note focused. Counts refer to actions, not unique tasks across both routes. Neither click writes, changes manually selected priorities, or triggers reminders.
- Tests cover mixed, future, empty, cross-tab, midnight, overlap and explicit resolution/return, plus the isolated browser fixture. Native phone verification is separate.

### v239 — Cancel a slow backup read before preview
- Selecting a backup previously removed the old preview but showed nothing while the file was loading. The pending read now shows a status and a Cancel button, with Escape support and focus returned to Import on cancel or read failure.
- A replacement or canceled file is ignored before JSON parsing even if its browser read later completes. The app does not forcibly abort the browser read or interrupt parsing already in progress; the current accepted backup format and supported sizes are unchanged.
- Synthetic regressions cover delayed/canceled reads, out-of-order replacement, and retry. The preview remains read-only until explicit confirmation.

### v240 — Reuse an unchanged backup preview
- A normal confirmation retains the displayed plan instead of planning the same file again and retaining a serialized copy of the whole result. A saved-entry or day change recomputes the plan and asks for reconfirmation only if the result differs. The actual bytes are still checked before save to protect other tabs.
- No input ceiling, file format, priority capacity, read cancellation or older backup behavior changed. The separate offline audit confirmed home-response cancellation already existed; no redundant worker logic was added.

### v241 — Find Fresh start without searching the planning menu
- At enlarged text, Fresh start was fourth and beyond the first screen. It now leads the existing Plan my day menu and has a shorter caption naming dates, goals and follow-ups. Removed the generic lead-in rather than adding another top-level control. What fits? still opens directly from Today, and every planning tool remains in the menu.
- Back from Fresh start returns focus to its menu button; Close returns to Today’s launcher. No writing, plan selection, or new settings. Native Dynamic Type and VoiceOver remain untested.

### v242 — Keep the available time when stepping out of What fits?
- Review window and Start smaller previously sent Back to the task tools or I’m stuck instead of the existing time check, losing the entered window. Both now use the same in-memory return state as combination and conflict previews. Return restores inputs and the matching launcher, or falls back to Time available when the matching task is gone from the new results.
- Crossing midnight or updating the in-memory list while in a preview rebuilds the time check against the current day. Opening these routes remains read-only; explicitly saving or trying a step is unchanged.

### v243 — Review a goal link before it changes a task
- The related-goal picker committed each selection immediately, even when long goal titles looked identical or linking stopped a repeating task. The selected goal’s exact wording is now readable before Save goal link. The existing repeat rule is disclosed before confirmation. Unlink also requires an explicit action.
- Selection is read-only; save still respects the current task, active goal and saved-entry freshness guard. Deadlines, priorities and backups are unchanged. The extra tap is intentional for a link that can stop recurrence.

### v244 — Undo completion returns to the restored item
- Inbox and unpicked Today deadlines previously sent focus to the page heading after Undo. Undo now focuses a restored card in the current view, including an older result pinned into the Inbox window rather than expanding the intervening list. If the existing save guard rejects the restore, focus stays on Undo.
- No changes to completion history, repeating metadata, deadlines or priority rules. Synthetic regression cases cover ordinary/older Inbox, an unpicked Today deadline and cross-tab save refusal.

### December 18 — split capture handoff (v245)

Saving a split batch already produced a status but no direct way back to the notes from Today. Reused the existing receipt and navigation: Open first saved item focuses the first captured note, without leaving the capture flow automatically or offering priority actions for a batch. The local snapshot guard still asks for a refresh and opens the updated original only on a second tap. If the first note is gone, the receipt clears rather than opening a different item. Failed saves retain the draft. This is an observed workflow gap, not an estimate of clinical benefit.

### December 18 — source ideas survive weekly repeats (v246)

A weekly task from an idea lost its source when completed, unlike a monthly task. The next occurrence was missing under the idea and the duplicate-action check could not find it. Both frequencies now carry forward the same nonempty source ID, keeping the route in both directions. Nothing is inferred for older occurrences already missing a source. This does not change due-day math, the three manual priorities, or what completion and Undo write.

### December 18 — inline date reflow (v247)

At 320 CSS px and 200% root text in desktop Chrome, opening a long-term goal created 20 px of sideways page overflow: the date control had a 295 px intrinsic width in a narrower card. Constrain the same inline date control on Goal, Inbox, and Important date cards to its container without reducing text or changing any save behavior. Add an isolated three-row browser fixture. Today, Tomorrow, Weekly review, add-date form, Plan my day, Display & privacy, split review, Short-term deadline editor and Search custom range did not show horizontal page overflow in the baseline checks; no redesign warranted there.

### December 18 — move menu reflow (v248)

The published v247 fix sized the Inbox date field correctly but left a native list-transfer select 20 px beyond the page at 320 CSS px and doubled root text. Apply the same sizing contract to the shared move control in Inbox, list cards, Short-term options and Today review. Keep the native menu, option wording, focus and move/write behavior; no extra decision or control added.

### December 18 — next-step drafts for several goals (v249)

One transient draft slot meant changing the next step of a second long-term goal silently replaced the first draft after a detour. Track drafts by goal ID and creation time instead. When a newer saved next step differs, the relevant goal shows the previous draft as a copy, not as the current action. Save or discard acts on one goal only. Compatible drafts are still available from the Today completion handoff. Drafts stay in the running tab and are excluded from storage and backups; no promise of recovery after reload, tab close, or deletion of the goal. Deadlines and manual priorities are unchanged by staging or discarding.

### December 18 — compare conflicting copies within one backup (v250)

The restore preview counted duplicate IDs in one file but only compared a skipped row against device entries, hiding changed wording or deadlines inside the same file. The existing Compare disclosure now shows these cases too, naming the first kept row and the skipped copy. Identical repeats still stay quiet. If a device entry shares the ID, it remains the baseline for every comparison. The existing first-row import policy, backup format, skip counts and explicit confirmation are unchanged. The disclosure compares its existing seven named fields, not all auxiliary metadata.

### December 19 UTC — follow-up list windows (v251)

The review sheet rendered every waiting item at once, even when most were not actionable. Show the first 20 each in Check now and Later with independent Show more buttons. Headings still count the whole group. Expanding focuses the first newly visible row, returning from an editor preserves the expanded review, and rescheduling to a distant position shows and focuses that check-in without opening the whole list. Crossing midnight recomputes the groups. There are no new reminder or priority rules.

## December 19 UTC · Keep the next action after a detour from Today

The completion handoff read existing goal drafts but never remembered new wording typed there. Reproduced loss on reopening Today and opening Long-term; reused the goal’s same-tab draft, without writing to storage or changing Today, Tomorrow or deadline fields. Collapse keeps wording; Cancel restores the previous draft; a newer saved step exposes the old wording as a copy in Long-term rather than overwriting it. Linked-task selection remains explicit and is not restored. Save clears the compatible draft. This follows the existing COGA re-entry guidance in RESEARCH.md, not a claim of ADHD benefit.

## December 19 UTC · Compare more than the title when restoring a backup

A skipped duplicate could appear identical even when only its priority dates/order, saved goal next step, or recurrence differed. The existing Compare disclosure now shows those fields alongside wording and deadlines, both for an on-device copy and for conflicting rows in the file. It does not change how duplicates are resolved, move entries, or schedule anything. Equivalent priority records stored in reverse field order still compare equal. The display compares saved next-step wording and repeat settings, not linked-task identities or all backup metadata.

## December 19 UTC · Take action directly from a saved note

The capture receipt offered scheduling and review, but no direct way to work on the saved task without planning it. The existing receipt now opens temporary Focus in two taps after saving. It works with a full Today plan, changes neither day’s picks or deadline, returns to the same receipt that day, and keeps ordinary Mark done/Undo. Other-tab edits require an explicit refresh and another choice. Capturing again during Focus does not replace the task already open. This uses the existing Focus view and existing first-step design; there is no new planner or automatic choice.

## December 19 UTC · Load long Later dates lists in groups

Today previously built every far-future card even when Later dates was closed. On large lists the closed section now shows its accurate total and next date without building hidden cards. Open to see 30 at a time; Show more keeps date order, focuses the first new card, and leaves existing editors in place. The month calendar still includes every date. Moving a displayed deadline far out leaves that one edited card reachable without expanding the whole list. An Undo with Later dates closed returns to its summary. Small lists retain their previous presentation. No changes to entries, deadlines, schedule, or priorities.

v256 hotfix: the v255 published Chrome smoke caught use of Array.find on real DOM childNodes. The synthetic harness exposes an Array there and could not detect it. Keep the single pinned element reference directly and check its parent before insertion. This is the same batch, not an additional feature. Full suite rerun in both time zones; verify live behavior independently.

## December 19 UTC · Review one parked thought without abandoning Focus

Previously a row took the user out of the review to its saved task, or Mark all reviewed cleared the whole queue. A row now shows exact wording in the existing sheet, with Back to the same row, Open saved note, and Mark this reviewed. Reviewing one leaves the others alone, focuses the next available thought (or the section if empty) and never moves, completes or schedules the note. It retains ordinary completion Undo. Stale data and failed storage writes leave the note unreviewed. This is a design application of interruption/re-entry evidence already recorded in RESEARCH.md, not an efficacy claim.

## December 19 UTC · Identify the backup you are about to import

Preview now shows the selected filename as text, keeps it when a preview needs explicit re-confirmation, and clears it on cancel or a new read. A wrong JSON format, damaged JSON, and unavailable file give different recovery guidance, with no entry writes. A UTF-8 prefix that some text editors add does not block otherwise valid files. Added an opt-in, sandboxed synthetic backup browser fixture; native Files remains a separate check. No backup format, overwrite rule, schedule or storage change.

## v259 · Resume an interrupted related-task list

Switching from a Long-term goal to Today previously discarded unsaved decomposition text. The existing button now reopens exact wording for that goal in the running tab, including after Load latest or a failed write. New duplicate checks run on explicit review; no previous next-step choice is replayed. Review still does not create tasks, and neither single nor batch save picks a priority. Explicit Cancel or successful write clears only that goal's draft. Tests cover goal identity reuse, separate drafts, failed save, and stale duplicates. This does not persist text across app reloads or change backups.

## v260 · Preserve separate unfinished deadline changes

When two tasks had their date edited, staging the second date replaced the first unsaved date. Ordinary deadline drafts now follow the same item across views using ID and creation time and are reusable only while the original saved date still matches. Quick overdue review keeps independent temporary drafts, preserving its existing Skip, Close and midnight rules. Cancel affects only the current draft, and save still requires confirmation without moving priorities. No changes to saved-data format, repeat rules, or backup contents.

## v261 · Go straight from a matching task to Focus

An unplanned match selected from What fits? on Today previously opened its full source card. Now its existing button starts temporary Focus without using a priority slot. Back recomputes results with the same minutes, wrap-up, mode and include-unplanned choice and refocuses the match if still available. Saved deadlines, estimated duration and ranking stay as they were. A stale list still blocks opening the old item. Completion and Undo retain their existing behavior. Nested single-task What fits? is unchanged.

## v262 · Bring ordinary Inbox captures back into view

Fresh start previously had no Inbox route when all captures were plain notes. Ready to check now opens the existing Today Inbox review with the same label, total and returned subset. Future deferrals and Today priorities are excluded by the shared review rules. Follow-ups keep their own action, no item is filed or selected automatically, and stale-tab and midnight checks remain in place. This is an in-app cue only.

## v263 · Resume a routine from Fresh start

A routine already in progress can reopen at its saved step from Fresh start. One active run gets one shortcut; multiple active runs share one chooser. The shortcut does not start or modify a run. It checks for changes in another tab before opening and Back returns to the cue. The existing Routines list, routine exports, and manual priorities are unchanged. No added cue when no run is active or readable.

### v264 — Distinguish similar What fits? matches
Two long synthetic notes had identical 100-character match labels, so choosing the intended one required entering and leaving Focus to see the difference. Only collisions with differing exact text now receive numbered matches and optional full notes. The preview preserves line breaks and survives the Focus round trip; distinct matches retain their direct action. No app data or priority change is required to preview.

### v265 — Protect saved object locations
Where I left it previously treated unreadable, malformed and missing records alike. A malformed collection or repeated read failure could therefore be overwritten when recording a new location. Reused the routines' read-status distinction for objects, guard all object writes by exact saved bytes, and preserve typed edits on failed reads or saves. Recovery can download damaged text unchanged; Search makes unavailable object results explicit without hiding matching tasks.

### v266 — Keep a safe way back after interruptions
A failed local read could make Take a detour behave as though no return path existed. A stale Continue detour could also focus the old destination. The current saved path now has to be readable and unchanged before switching, continuing, resuming, skipping or ending. Unreadable paths offer retry or an exact recovery copy when bytes are available. An unsuccessful switch keeps the return cue and selected task in the form.

### v267 — Bounded Weekly review lists
Weekly review mounted every hidden match on first opening an overflow, even after weeks away. The first three still show immediately; opening the rest reveals up to 30 at a time with a visible count and focus on the first new row after each explicit request. Returning to review preserves independent section depth and exact row, including when a changed due date moves across sections.

### v268 — Keep Today’s overdue backlog manageable
Large overdue backlogs previously constructed every deadline card, form control and action before the closed disclosure was opened. Today still shows the same initial tasks, counts, and one-at-a-time review, but larger disclosures create up to 30 extra cards per explicit request. New cards append without replacing an edit. Moving a deadline deep into the open backlog mounts just that row for exact focus, not the intervening backlog.

### v269 — Copy a cleaner morning plan
The copyable Today plan puts this week’s dates and visible goal next steps/current milestones before the old backlog. The overdue list stays included by default but can be left out of the copy explicitly; even then a manually picked overdue priority stays in the priority list. Copy checks that saved entries are still readable and current rather than exporting an outdated preview. Neither reading nor copying changes the saved plan.

### v270 — See tomorrow’s commitments before choosing priorities
Plan tomorrow now brings existing important dates and tomorrow’s deadlines into the same view as its three manual priority slots. The obligations are read-only, remain visible even when the plan is full and don't appear on clear days. Yearly dates use their displayed occurrence. Groups show two previews each before optional overflow; long notes retain the existing full-note disclosure.

### v271 — Recover unfinished goal progress notes
Progress log drafts are retained per goal identity across a view change or Load latest in the running tab. Saving or cancelling clears only that draft. When a saved note changed, the old wording can be reviewed and explicitly saved as a new note instead of replacing the current log; a full log keeps the wording available to copy without evicting notes. No autosave, plan changes, or backup format changes.

### v272 — Find old goal progress by what it said
Search now matches saved progress wording, shows a dated excerpt and opens to the exact note in the existing log. A query can combine goal wording with one matching progress note, but does not combine separate notes into a false hit. Exact task and goal titles keep their rank. Done goals show the existing read-only log, damaged logs and unsaved drafts aren't indexed, and changed storage blocks opening a stale result.

### v273 — Preview goal-history differences in backups
Duplicate rows still keep the device copy or the first occurrence from the file. Review now calls out changed current milestones and the first differing goal progress note, with counts and bounded excerpts that reach the point of divergence. It does not show damaged note text or combine competing copies. Any backup import remains separately confirmed.

## v274: Make room for a just-captured priority
- A full Today plan disabled Add to Today from a saved capture, forcing a context switch before manual replacement. Reused the same explicit swap already available in review, deadline and list cards. The outgoing choice starts blank. The exact saved note and deadline can be checked before confirmation.
- Swaps replace only the chosen Today slot. Both notes, deadlines, other dates and Tomorrow remain intact. Undo is reachable without leaving the original view and returns to the saved item. The ordinary capture path is unchanged.
- Four added regression tests cover exact wording, cancel and stale callbacks, midnight and competing storage, per-slot replacement and Undo, and Escape staying within the parent actions. The full suite passed in both time zones. New isolated fixture uses synthetic data.

## v275: Stop a backup read when canceled or replaced
- Previously Cancel hid the pending result, but the original read could continue allocating memory in the background. The native reader can now be aborted; choosing another file also stops the older read and resets progress. A labelled progress indicator appears when the browser reports partial byte counts.
- No upload, arbitrary file-size cap, backup format change, or writes before confirmation. Non-native fallback retains result invalidation. Three new deterministic tests cover abort and late events, replacing a file, and read-error recovery with focus; the new-file test preserves BOM and non-ASCII wording. 1,022 tests passed in both time zones. Cancellation applies to the read, not synchronous parse once started.

## v276: See the rest of what's due today in Fresh start
- The first appointment and deadline were visible, but a second same-day obligation required leaving the morning view for All dates. An optional More due today disclosure appears only when unseen same-day items remain. It lists dates first and includes saved timing or a first step when available. Existing right-now obligations stay first without duplicate rows; no overdue or future item is added.
- Bounded to six additional cards with a link to the existing dates section for overflow. Opening a row uses the original saved item. No writes or automatic priorities. Four tests cover filtering/focus, bounded rendering, duplicate and stale-read guards, and local midnight. All 1,026 tests passed per zone.

## v277: Return to the obligation you were reviewing
- Opening an obligation from Fresh start previously lost the morning panel, including the expanded same-day list. A single Back to Fresh start returns to the original row and disclosure. Existing behavior of opening a chosen Today priority in Focus is unchanged.
- Reuses saved-item navigation for list cards and restores the original launcher on Close. If local midnight has passed, shows the current day's Fresh start; changed on-device entries require Load latest rather than reopening old wording. No entry or plan writes required. Five regression tests passed in both zones with 1,031 total per zone.

## v278: File a large Inbox without mounting every row
- Normal Inbox used windows, but File several still mounted every eligible note, including both kinds of per-note controls. It now starts with 30 and adds up to 30 at a time, preserving earlier choices, exact-note disclosures and both filing modes.
- New batches focus the first newly shown field. The counts and submission still include earlier selections; older eligible notes remain reachable. Cross-tab changes require Load latest and keep confirmed-unchanged selections. Undo still restores the original lists. Five-thousand-note hardware latency was not measured; synthetic 1,200 reduced the initial route controls from 1,200 to 30.
- Three new regression tests plus the existing older-note reachability test now exercising paging. 1,034 tests passed per time zone and offline digests verified.

## v279: Do not overwrite a saved timer that could not be read
- Reproduced unreadable-as-empty storage, damaged timer replacement, and End timer hiding a still-saved clock. Read exact local timer bytes, distinguish missing, unreadable and damaged, and compare snapshots before writes. Explicit damaged-record recovery can download the original bytes before clearing; tasks/notes/plans do not participate.
- Failed End leaves the clock visible. Retry can recover a previously unreadable timer. Older tabs cannot clear newer bytes. Added four regression tests; 1,038 pass per time zone. Existing local-only timer and no-alarm behavior unchanged. Re-ranked fifteen opportunities in BACKLOG.md.

## v280: Find a specific capture without leaving bulk filing
- Long Inbox filing windows otherwise require paging to locate a known older note. Added an optional, folded Find a note for more than 30 eligible entries. It matches words in saved note text and displays at most six choices with distinct note numbers and matching excerpts.
- A choice only reveals and focuses the existing filing row. It does not hide other choices, set a destination, or file the note. Found rows stay visible through mode switches and join the ordinary list without a duplicate when paged into view. Stale storage forces Load latest. Four new regressions; 1,042 tests passed per zone. All text stays local.

- **v281 · Dec 19:** Recovered unfinished goal progress notes across a same-tab reload using session storage. Reused original-note and goal-creation guards; kept explicit Save/Cancel and the in-page fallback. Reviewed focus, stale data, simultaneous goal drafts and storage failure; no backup/schema changes.

- **v282 · Dec 19:** The existing compact Goal overview mounts only the first 30 matching rows and adds up to 30 at a time. Focus moves to the first added goal and returns to the exact source after reading details. Filter changes start a fresh batch; Show full cards and other goal routes are unchanged. Reviewed keyboard focus, narrow layouts, stale dates and no storage writes.

- **v283 · Dec 19:** Compare skipped backup copies on pause notes, who or what a task is waiting on, follow-up date/action, and work time. Only differing values appear; wording changes beyond shared prefixes remain visible. Invalid metadata is not quoted, and timestamp-only pause changes do not count as changed wording. Existing-device and first-file-row precedence are unchanged.

- **v284 · Dec 19:** Search continues using all matching rows to distinguish identical previews, but formats the capture dates only as cards appear. Distinct dates remain visible on shown and newly revealed results, with no ranking or keyboard changes. Existing deadline and review date formatting was not changed.

- **v285 · Dec 19:** Saving a place only ends the original timer visible when the Pause sheet opened. If a newer timer started, storage refused deletion, or clock data was unreadable, the app confirms the note separately and tells the user what happened to the timer. Existing clock bytes are protected; no changes to Today/Tomorrow priorities or completion.

- **v286 · Dec 19:** Fixed navigation retargeting an in-progress capture and throwing away checked split deadlines. The composer now owns its destination, prompt and primary action, rather than taking them from the active list. A blank composer started in Ideas still saves to Ideas; explicit Ideas saving remains. Recovered split choices still require review and changed dates remain unchecked. No new tap, draft format, or priority changes.

## December 19 · Restore capture destination after reload (v287)

Verified v286 still restored only the wording for an ordinary draft, so an Idea could resume with the Inbox save button, and an Inbox draft reopened from Ideas could become an Idea. Keep the destination alongside the exact draft text in the browser's existing tab session. A mismatched shared draft ignores the route; save/discard clears it. No extra control, automatic filing, shared-storage format change or promise of recovery after tab closure. Existing tests still require split choices and conflicting-text copies to be cleared independently. Only synthetic content used.

## December 19 · Resume Inbox filing after a detour (v288)

Leaving Inbox for Today or another list used to discard staged filing choices. Reuse **Resume filing** when returning. Keep the previous mode, revealed window and routes for matching unchanged notes. New or changed entries are not automatically included, nothing is filed until explicit confirmation, and Cancel drops the staged set. Before opening the editor, check for newer saved data and offer Load latest instead of opening stale choices. No new menu, storage key, backup field, or priority rule. The memory is limited to this running page. Browser and storage tests use only synthetic notes.

## December 19 · Verify the Inbox day before filing (v289)

A submission could use an earlier day's view. After moving the clock backward, a selected note returned to Review later and the other valid choices could not be filed until the editor was restarted. After forward midnight a stale form could still write without review. Use the existing same-day/revision guard before submitting. Rebuild the list, remove only choices no longer eligible, report what changed, and require a new explicit confirm. Resume and Cancel replace the corresponding old prompt; Cancel writes nothing. No time-zone, priority, entry or backup format changes.

## December 19 · Keep the morning plan's copy preview consistent (v290)

An unchecked Include overdue list silently reset on returning to Today, even though the original view showed the optional backlog omitted. Remember the choice for the current date in this running page. A manually picked overdue priority still appears; the switch only controls the optional list. If clipboard access is denied after the preview or saved entries changed, do not select different or stale text for manual copy. A pending copy blocks a duplicate request and identifies an earlier preview if that is what finished copying. No new settings, persisted fields, automatic copying, or changes to plans.

## December 19 · Skip redundant comparison for identical backup copies (v291)

Repeated restore previews ran derived field comparisons even for an exact flat copy already on the device. Check exact equality by key and value first (independent of property order), then retain the previous comparison for changed and nested copies. No new backup format, limit, write, or duplicate-selection behavior. The test includes changed rows mixed with reordered exact copies and checks that eight examples remain in file order while all nine are counted. Existing malformed/nested progress and follow-up comparisons remain in the suite.

## December 19 · Keep the manual reminder handoff current (v292)

A pending clipboard failure could select a newer label, and a previously revealed Shortcuts link could still launch after the reminder time elapsed or the task changed elsewhere. Tie fallback selection and shortcut access to the exact preview and instant. A changed label, expired time, stale task or pending duplicate copy cannot enable the wrong launch. If another app replaced the clipboard, copy again before opening the shortcut; Quick Capture does not read the clipboard or verify external delivery. This is an explicit manual handoff, not a new automatic nudge.

### v293 — Keep optional tool data safe on a read failure
- Reproduced edits replacing unseen storage when a read failed but a write still succeeded. The return-time, capture-group and deferral preferences tools now distinguish empty, inaccessible and damaged storage. Unreadable saves retain the open form; changed records are not overwritten. Damaged bytes can be downloaded without modifying storage, in a separate recovery file (not a task backup).
- An older return-time screen no longer opens a reminder or clears data after another window replaces that return time. No background timer, task or priority behavior changes.
- Synthetic regression tests and the established offline manifest checks passed; no claim about native iPhone recovery or alert delivery.

### v294 — Keep an unconfirmed plan choice while browsing
- Reproduced both priority pickers discarding a selected task on view rebuild. An exact, eligible task is now staged in page memory for the same planning date. Open long-note previews come back too. Navigation never adds a priority, changes a date or writes a new draft to disk.
- Rebuild clears the draft if the task changed, is no longer eligible, or the plan is full; midnight still blocks stale submits. Existing cross-tab save protections remain active.
- Design is consistent with W3C cognitive accessibility guidance to preserve context through multi-step interactions. No user outcomes or native iPhone behavior measured.

### v295 — Find a task inside a long priority picker
- Today’s undated picker and Plan tomorrow filter across complete notes, ignoring case and accent marks. The field appears only above 12 eligible tasks; the ordinary picker remains for short lists. Existing sort order and explicit Add and Move confirmation are unchanged.
- A filter that excludes a pending choice keeps the chosen task visible and explains why. Filters follow the running page and date, not reloads. Enter in the filter is not explicit Add.
- Design applies the existing W3C cognitive accessibility rationale for helping users find needed content without losing context. The fixture is synthetic and makes no device performance or clinical claim.

### v296 — Pick up the Focus session already running
- Fresh start previously offered an older pause or another Today task even with a Focus countdown running. Resume timer now opens that same task directly without changing either plan or the clock. If the task already appears as a visible deadline, its deadline row offers the same resume action.
- Recheck the exact timer before opening; a replaced, unreadable or expired timer refreshes choices instead. Back returns to the original cue when still present.
- Design follows the existing ready-to-resume work in RESEARCH.md; it is a behavioral hypothesis, not a measured attention or productivity effect.

### v297 — Protect a next occurrence edited before Undo
- Reproduced loss: What fits? kept completion Undo active while saving an estimate on the newly generated occurrence; Undo deleted the edited occurrence. Undo now verifies the original generated copy is unchanged before removing it. If edited, both occurrences stay and the message points to Done.
- Unchanged weekly/monthly completion Undo still works; edits to unrelated tasks stay intact. Cross-tab save protection and old backups are unchanged.

### v298 — Protect saved completion notes
- Reproduced three silent losses in v297: Undo on a repeating task with a newly saved confirmation; Undo on a generated completed goal step with a confirmation; and Restore on a historical task with a confirmation. All three failed on exact data comparison before the fix.
- Undo or Restore now leaves every record unchanged if that completion has a saved note. The status directs the user to the existing Clear confirmation action in Done. A task without a confirmation still reopens in one action. No data format, plan assignment, or offline architecture change.

### v299 — Keep long priority pickers manageable
- Today’s undated picker and Tomorrow previously built every option, even on broad filter queries. Both now start with up to 60 matching tasks, expose the total, and let the user reveal 60 more at a time. The full-text filter still searches every eligible saved task and keeps an explicit selection (at most one extra option).
- Native select, exact-note preview, ordering of visible matches, small lists, and manual priority confirmation are preserved. Expanding or filtering writes no entries. A hidden last “Show more” returns focus to the select rather than the page body.

### v300 — Defer formatting hidden priority candidates
- v299 bounded option nodes, but Today still formatted deadline labels for unmounted unique Tomorrow candidates. Unique deadlines now format when needed; within one render a date is formatted only once in that picker. Exact labels, same-name disambiguation, pick order, and manual priority confirmation are unchanged.

### v301 — Keep the last-opened task cue tied to the right task
- Reproduced a replacement task inheriting an old cue and an older tab clearing a newer cue using Forget. Last opened now records both the ID and creation time and checks the saved cue before forgetting or opening it. Existing ID-only cues still work; no task or backup format changed.

### v302 — Defer closed goal progress histories
- A folded progress log previously sorted, dated and built every saved note and editing control. Existing note history now builds once when a log opens. Search and draft recovery open it as before. Edit and remove controls and exact confirmation semantics are unchanged.

### v303 — Make Fresh start time cues more useful
- Among available time windows that aren’t already shown, Fresh start now displays the one that closes first, not the one that started first. A missed leave time for an upcoming overnight appointment is separately tucked under a disclosure while arrival time is still ahead, so it cannot hide a live window. Already visible appointments still show timing on their own card. No priorities, deadlines, alerts or reminders change.

### Dec 20 UTC audit checkpoint (documentation only, v303 remains live)
- Reconstructed main and ran 1,105 tests in each time zone. Added a scored 15-candidate audit to Backlog, with a scenario map and research limits. A synthetic restore reproduced a blank task ID accepted from a backup and colliding with Tomorrow’s placeholder. Archived the full handoff by linking its exact Git revision and condensed the active checkpoint. No app or data format changes.

### v304 — Recover selectable entries from a legacy backup

- The restore preview and receipt explain when the first incoming blank ID gets a new internal ID. The row's text, dates, list and plans remain subject to the usual restore rules; on-device copies and the file stay unchanged.
- The generated ID avoids all present IDs and known stored relationship targets. Old blank references are not guessed or rewritten. The first row still wins among blank IDs in one old file; matching recovered copies prevent the skipped rows from appearing on a retry. Nonempty legacy IDs keep their original meaning.
- Harness: a previously unselectable restored task could be deliberately added to Tomorrow; regular priorities stayed untouched. Checked cancel, cross-tab collision/review, backup round trip, former duplicates and existing blank data. Physical iPhone Files and assistive tech not tested.

### v305 — Large-backup preview does less work

- Profiled parsing, row validation and preview planning separately before changing anything. The preview's planning work was the largest stage in the synthetic date-heavy fixtures. Cache repeated repair-date checks in the current preview only, and count each saved plan day once without repeating eligibility checks when applying fixes.
- Existing import, skip, capacity, priority rank, legacy date and explicit-confirm rules remain unchanged. No size limit, worker, additional app control, or storage format change. The preview still never writes.
- Two new regressions cover repeated real/impossible dates and identical primary/extra planned days (one slot; both removed on overflow). Full suite: 1,112 in each time zone. See Metrics for synthetic timing and remaining large-file work.

### v306 — Carry the Focus first move into Pause

- Reproduced the interruption: **Try without saving** showed the new move in Focus, but opening **Pause** brought back the older first step or a blank field. The exact temporary move now appears in the pause field if there is no prior cue or unfinished pause draft. **Save & pause** is still explicit, and only changes the pause cue, not the first step or priority.
- A saved pause cue stays in place unless the user chooses **Use current first move**; that shortcut is unavailable while an unfinished note would be replaced. If saving the temporary cue loses to an edit in another tab or fails, the recovery copy stays separate on the current tab and does not overwrite newer data. Leaving without a new note still leaves the timer and saved task alone.
- Design rationale: reuse the short ready-to-resume cue from the existing workflow, not a new decision on the common path (see Research). 1,116 automated tests passed in each zone; no device-level or clinical outcome claim.

### v307 — Return to the same parked thought after opening its saved note

- Reproduced leaving Paused & parked through **Open saved note**: the full entry opened in its list (or Focus for a priority), but there was no route back to the row being reviewed.
- **Back to Paused & parked** now restores the exact reviewed row without marking it reviewed. If it was reviewed, deleted, or replaced, focus goes to the Parked thoughts heading. The button stays available after following an opened idea into Short-term, and the original Focus task returns behind the sheet only if its identity and day are still valid. No data format changes or new priority actions.
- Five tests cover list and Focus routes, movement across lists, identity replacement, and midnight. Full suite: 1,121 in each zone. This follows the existing design principle of leaving the next action visible when returning from an interruption, not a claim about real-world outcomes.

### v308 — Keep long Paused & parked lists manageable

- The sheet previously opened every open pause and parked thought at once. Each section now reveals 20 at a time, reports how many are shown, and focuses the first row just revealed. Returning from either kind of note preserves both expanded sections; if edits shift your exact return item beyond the current window, it can appear separately without rendering everything between.
- Notes remain in their original order. Mark all reviewed still covers the full parked collection (the sheet says so), and navigation or showing more does not mark anything. Older pause actions have task-specific accessible names and Back returns to the same task. No data format, priority, notification or capture changes.
- Synthetic 45+45 collection: 90 initial task/thought rows → 40; showing more in one section did not change the other. Five new tests cover batching, return state, whole-list review, stale hidden items, and a shifted return. 1,126 passed in both America/New_York and UTC. This is a row count, not iPhone performance.

### v309 · Open Long-term without building closed idea pickers
A synthetic collection of 40 goals and 600 saved ideas created 24,000 candidate option nodes before anyone opened Idea references. The picker now builds its options on first expansion, including when reopened after linking. Existing links, sorting, topics, missing-reference messages and backup data stay unchanged. Closing and reopening the same picker keeps its unsaved selection; the closed picker cannot submit it. This reduces work before choosing what to do rather than adding a new view (see the existing COGA rationale in Research). Two regression tests; 1,128 tests passed per zone.

### v310 · Keep the goal context when reviewing an idea
A linked archived idea used to lose Back to goal when restored, and opening a reference out of Goal overview dropped the filtered overview. Back now follows the exact goal identity, restores its references and focus, and survives restoring the idea. If the goal was completed it reopens in Done; if replaced it never opens the replacement. No automatic task, deadline or plan changes. Four scenario tests cover restored, replaced, unlinked and completed entries; 1,132 tests passed in each zone.

### v311 · Put the next timed appointment in Fresh start
Same-day appointments previously led with the first saved record, even after its scheduled arrival passed. The first card now shows the nearest upcoming timed appointment, then an untimed date if no arrival remains. Arrival and leave cues are explicit; a different appointment whose leave time is sooner still gets its own Time window. Earlier arrivals remain reviewable, not marked missed or done. Back keeps the same appointment in focus if the ordering changes, without mounting more than six extra rows. Five new scenarios, 1,137 passing tests per time zone. This is a prioritization of date visibility, not of tasks.

### v312 · Carry appointment order and timing into Today and its copy
Today now uses the same arrival order as Fresh start for today's important dates: next timed arrivals, untimed dates, then elapsed arrivals. Copy today’s plan keeps that order and includes the appointment's arrival and, if different, leave time. An overnight leave line includes its previous date and a time-zone label. Invalid/absent times are not invented. The preview and clipboard still use identical text, and no dates or plans are written. Three new regressions; 1,140 tests passed per zone.

### v313 · Skip repeated ASCII folding while showing a deep Search match
Profiling long notes found that Search re-normalized each simple character while mapping the folded match to the original excerpt. Single ASCII code units now take the fixed-length path; whitespace runs and non-ASCII clusters keep their original mapping. Exact accented wording, emoji, duplicate context and result order stay intact. In a mixed synthetic note, ASCII single-character normalizations fell from 599 to zero. The full suite passed 1,141 tests in each time zone.

### v314 · Protect Weekly experiment history if its storage cannot be read
A failed read or invalid JSON used to look like a new experiment, and an unfamiliar log row could be dropped by the next write. The experiment now distinguishes empty, temporarily unreadable and damaged/unsupported records. Unreadable data offers Retry; damaged data additionally offers an exact local recovery copy. Saves recheck the original bytes and never overwrite a newer tab or a damaged record. The valid existing format and explicit delete remain unchanged. Five new regressions; 1,146 tests passed per zone.

### v315 · Recover offline with a retained app copy

A simulated cold launch with no active cached home, one complete older release, and no network rejected with “Offline.” The worker now uses the explicitly storage-compatible v314 copy for its exact home, checking the older release marker and matching references and the availability and media types of its five core assets. Incomplete, mixed and unapproved older copies are rejected; normal healthy live delivery still works, including when the network supplies a newer home. This is not a data rollback, new cache, settings screen or storage migration. It cannot help after the browser clears all copies. Tests model the worker and Cache Storage; physical iPhone and actual cache eviction remain unverified.

### v316 · Make capture feedback distinguishable and quieter

Two split items with the same date used identical visible checkbox labels and relied on an extra description. Each label now identifies the line number and is linked to the corresponding full captured line. Oversize capture exposes the existing limit as a field error; shortening clears it. The draft status region now updates on actual status transitions, not every ordinary keystroke. No extra tap, chosen deadline, data format or auto-priority was added. Regression tests cover both unchecked matching dates, text-limit recovery and unchanged status updates. Explicitly reviewed v315 as data-compatible for the missing-shell fallback.

### v317 · Recognize a draft whose save already succeeded

Reproduced a capture that committed its entry but failed to clear the draft: reload returned the old text as an ordinary draft. If cleanup fails, retain only the saved IDs and creation identities in this tab's recovery metadata. On resume, verify every saved record still exists and matches the draft text, and offer opening the original item. A stale tab has to reload saved entries first. No duplicate is automatically created, no draft is automatically deleted, and there is no metadata write on normal capture. If both the receipt and cleanup fail, the immediate warning remains, but a later reload cannot prove a match. Tested single, split, replaced identity, independent tab, and failed save. v316 remains a compatible offline fallback.

### v318 · Return to the priority after checking its goal

Today’s linked goal button already opened the right goal but had no scoped return. The goal card now offers Back to Today’s priority and restores focus to the exact launcher or task card. A removed, replaced or rolled-over priority returns to the current priorities heading. A stale tab checks the latest revision before opening. The existing milestone edit guard also applies to this return; saved edits are not replayed, and opening/back never writes either plan. Tests cover the exact route, stale revision, source replacement, removed goal, midnight and unfinished milestone text. v317 is data-compatible for offline fallback. Phone-width Chrome is separate from VoiceOver.

### v319 · Refresh arrival order when you return to Today

Reproduced a noon appointment staying above a later commitment after the app resumed at 12:05. A same-day resume now recalculates the existing arrival order, retaining the original cards and moving around any focused card rather than detaching it. A plan copy preview uses current arrival order when opened or reopened. An already-open preview stays as shown until deliberately refreshed, and clipboard bytes remain exactly what was previewed. No changes to dates, manual priorities, data format or backup. Tests include clock advance, unchanged focused node, preview before and after reopen, and zero writes. A previous v318 copy remains data-compatible.

### v320 · Keep arrival order current while Today stays open

The visible clock already updated each appointment's departure cue, but a passed arrival stayed above an upcoming one until focus or visibility changed. Sync both on the same existing tick; recalculate order only after an arrival boundary or on return. Keep the exact active control, do not reorder a previous day's Today snapshot, and never write priorities or entries. v319 remains data-compatible for offline fallback. Native iPhone suspension and VoiceOver are not covered by the clock simulation.

### v321 · Keep your place when a linked goal changes in another tab

A Today priority's goal shortcut correctly rejected stale entries, but loading them sent the user to the top of Today. Restore focus to the same launch control after a successful load. If the goal changed identity, focus the surviving task card. If the task is gone, replaced or no longer on today's plan, focus the current priorities heading. A read failure offers the normal Retry loading entries path; it does not masquerade as empty storage. Nothing opens automatically and no note or plan writes happen on retry. v320 is data-compatible offline.

### v322 · Show a manageable number of What fits matches

A 65-task synthetic list rendered every matching action at once when Include unplanned tasks was enabled. Show 20 initially and append up to 20 more per action, reporting the count. The same selection algorithm, visible order and match totals remain. Distinguish a clipped match even if its similar sibling is in a later batch. Return from temporary Focus to the exact revealed match and keep the chosen window and expanded notes; a clock refresh restores the focused surviving choice. There is no new storage, setting or priority selection. Closing-window conflicts and the existing deadline review are separate and unchanged. v321 remains data-compatible offline.

### v323 · Reload a stale backup preview without reselecting the file

Another tab may save an item while a backup is being reviewed. When a mismatch is detected at confirmation, replace Import with an in-context Load latest entries action; a local read failure offers Retry instead. Either action recomputes the preview from the same parsed backup and focus returns to the updated preview. It never imports automatically. If nothing remains to import, close the preview with the existing skipped result. An ordinary save failure still leaves the prior preview intact. No file, format, plan or entry changes on reload; v322 is compatible for offline fallback.

### v324 · Preserve the Focus clock when task storage is unavailable

Startup previously deleted the timer if it could not find the associated task in memory, even when a failed or partial task read was the reason it was missing. Rendering now hides a clock whose task cannot be found and never deletes its saved bytes. A successful retry can show the stored clock again. An explicit task completion can end only the exact clock the app had loaded, after the task save succeeds; another tab’s changed timer is left alone. Normal End timer and Pause still use their existing checks. v323 remains data-compatible offline.

### v325 · Keep unreadable routine progress recoverable

A malformed saved run looked ready to start over, while an unknown action counted as a reviewed step. Routines now distinguish either case from a fresh or valid run. Download the selected routine with its previous progress for recovery; it is not a normal transferable routine template. Clearing requires a separate checkbox and only resets that run, preserving its template and all other runs. The existing saved-data comparison prevents a stale clear from erasing a newer run. No changes to priorities, deadlines, data format or normal routine exports. v324 remains data-compatible offline.

### v326 · Show tomorrow’s appointments with the times needed to plan

The existing Plan tomorrow obligations listed appointments in entry order and gave no arrival or departure times. Timed dates now start in arrival order; untimed ones retain input order. Saved preparation and leave times are shown only when they are separate steps, with Today or an exact date when a step falls before the appointment day. The current yearly occurrence uses its saved time. The first two important dates remain visible; others stay available under the existing disclosure. No priorities, tasks or calendar copies change. v325 is data-compatible offline.

### v334 · Return to the exact More tools choice

Back from importing a task, comparing choices or captures, reviewing deferrals, or viewing conversation topics now returns to and reveals the original More tools row rather than resetting focus to the drawer heading. Nested conversation lists, file previews, comparisons and deferral review keep their existing first Back destination. A direct entry via Weekly review retains its previous route. No new controls, storage changes or changes to Close/Escape. v333 is data-compatible offline.

### v338 · Keep folded morning lists small
- Today no longer builds hidden extra-goal or unfinished-priority cards. Open either section for the first 15, then reveal up to 15 more in the existing order; focus moves to the first newly shown card. Capture, dates and the manually chosen plans are unchanged.
- For a milestone or Focus return, mount a single late source goal if needed, not the intervening cards. Reviewed date changes, another tab adding earlier rows, a deleted/hidden source, no duplicate reveal, and same-day carry-forward. No data format or offline compatibility change.
- Five new tests reproduce the old behavior and pass with the fix, including stale paging after midnight. Full gate: 1,224 tests in each of America/New_York and UTC. Published review is separate from simulated Node checks.

### v339 · Recover unsaved edits after reload
- The existing Resume edit action now restores unfinished ordinary edits, including task cues, estimates and idea topics, after a same-tab reload. No new actions or prompts on the happy path and no draft content in entry storage or backups. Closing a tab can still clear the draft.
- Drafts bind to item ID, creation time and editable baseline. A conflicting saved edit remains intact; the older text is available to copy. Save, Cancel or reverting to the original clears that draft. Storage failures keep the editor usable and disclose reload limitations; failed cleanup never replays an old write.
- Six new synthetic tests cover recovery and clearing, changed and replacement items, failed save, blocked session storage, cleanup failure and malformed records. 1,230 tests per time zone; browser QA is a separate seeded fixture.

### v340 · Keep a crowded week usable
- Next 7 days no longer constructs folded task deadlines on startup. Expanding shows the first 15 extra task deadlines; Show more reveals up to 15 in date order and focuses the first added card. Tomorrow’s deadlines and all appointments remain mounted, visible and in the same order.
- Closing returns focus from a hidden card to the disclosure. Reopening reuses the cards. Adding or swapping a later deadline and undoing a swap keep the loaded slice without changing dates or the Tomorrow plan.
- Five new tests cover bounded reveal, appointment order, close/reopen, exact return from manual priority selection, midnight and swap/Undo. 1,235 tests per zone. Data, backups and optional notification behavior unchanged.

### v341 · Carry preparation and departures into the copied plan
- Copy today’s plan still shows the exact text that will go to the clipboard. It now includes saved preparation times. After today’s own appointments and deadlines, it shows future arrivals that need preparation or departure today, in preparation order, without repeating them under later dates.
- A passed leave cutoff gets an explicit past-time label rather than an instruction. A past arrival is shown as scheduled, not as proof of attendance. Untimed dates stay untimed; no duplicate leave time when there is no travel or buffer.
- Five new synthetic tests cover overnight timing, prepared-in-advance arrival, passed cutoffs, no redundant cues, and stable exact copy as time moves. 1,240 tests per zone. No storage, priority, calendar-export or reminder changes.

### v342 · Find a deadline immediately after moving it
- A task re-dated from Today into the folded part of Next 7 days used to disappear and send focus back to the section heading. The app now opens the weekly section, displays the first 15 extra deadlines plus the exact moved task, and returns focus to its date control. A destination already visible does not open the fold.
- The extra card is held in chronological position alongside existing appointments. Revealing the rest never duplicates it. The saved deadline is the only intentional write; the identity and display pin do not change priorities, reminder delivery, storage format or backups.
- Four new tests cover hidden and visible destinations, failed persistence, date-order and same-day paging. 1,244 tests per zone. Physical iPhone date-picker behavior remains unverified.

### v343 — recover goal next-step wording after a reload
Long-term and Today already preserved unsaved next-step wording on navigation, but a reload lost it. Reuse their shared draft and identity guards with session storage. Keep an intentional clear in Long-term, retain drafts after failed saves, preserve the saved version on conflicts, and give an explicit warning when tab recovery is unavailable. This adds no plan slots, saved entry fields, or backup changes. The cue is a design hypothesis about reducing re-entry after an interruption, not measured clinical or user benefit. Six regression checks cover recovery, a separate tab, explicit clearing, conflicting/replacement goals, failed writes, and Today Cancel; native iPhone behavior is not asserted.

### v344 — keep a selected deadline available after interruption
An ordinary deadline date already followed a task across lists but was lost on reload. Same-tab recovery now preserves the absolute date (including a Tomorrow shortcut chosen before midnight), without writing an entry. A changed date or repeat rule requires a fresh choice; a replacement task gets no prior draft. Explicit Save or Cancel clears recovery, while a write failure retains it. The one-at-a-time overdue review stays separate. Six tests cover the behavior; native date picker and installed iPhone reload remain unverified.

### v345 — turn Tomorrow’s obligations into navigable items
Tomorrow's deadlines and appointments were readable but required a separate search or list visit to open. Existing saved-item navigation now opens each directly and returns to the same visible button, with the plan disclosure as a safe fallback after a move or midnight. Keep the first two obligations per group and reveal the rest 15 at a time, focusing the first newly revealed button. No extra plan slot, automatic prioritization, storage changes, or new menu. This applies COGA guidance on recognizable context and clear returns; not an efficacy claim.

### v346 — fix a real-browser overflow failure caught in release verification
The v345 Node harness returned an array for childNodes but Chrome returned a NodeList. Use the standard lastChild property to focus the first newly rendered obligation. v345 passed VM tests, but its live overflow check failed; v346 supersedes it. Added a targeted assertion rather than weakening the existing interaction tests.

### v347 — clarify elapsed overnight cues in Plan tomorrow
Tomorrow previously phrased an already missed preparation or leave time as a current instruction. Label each elapsed cue separately, retain the arrival, and update the text without rebuilding or moving the focused appointment. Open or resume refreshes immediately; the existing app clock handles same-day boundaries while the plan stays open. Nothing is marked missed or complete automatically, and priorities stay manual. This complements Today and its copied plan without adding another reminder.

### v348 — keep a crowded calendar day scannable
Week at a glance and Browse by month share a bounded day list rather than mounting every action at once. Selecting a day with 43 obligations initially builds 15 rows, then adds 15 at a time and moves focus to the first new button. Existing item order and day counts are unchanged. Returning to the same date or switching Dates only preserves that day's revealed range; selecting another day starts with its first batch. No changes to priorities, deadlines, appointments, or stored data. These are synthetic DOM counts, not measured phone timing.

### v361 · Verify an important date right after saving it
A date months away can be buried in Later dates even immediately after Save. Today now confirms the saved day and offers a one-tap route to the exact Important dates entry, not a text match. Back to Today returns to that shortcut. Open/Back is read-only, stale copies ask to reload, and saving from the agenda still focuses the saved card. No new stored field, no change to either priority plan. Two synthetic regressions cover identical appointments and an item deleted in another tab.

### v362 · Keep the full date agenda usable
The Important dates filter was still rendering every appointment even after the Today calendar and Short-term tasks were bounded. Reuse the Short-term window for the date agenda, ordered by the actual upcoming occurrence (including yearly dates), with room for five recent past dates when both groups are crowded. Show more preserves order and focuses the first newly visible date. A distant new or moved date and an explicit calendar target remain focused even beyond the ordinary batch. Undo archive returns to the restored date. Follow-up: check the live synthetic 75-date fixture; iPhone scroll/timing remains unmeasured.

### v363 · Recover an interrupted departure plan
The departure sheet previously lost every unsaved field when closed or reloaded. Session-only drafts retain arrival, preparation, travel and buffer, scoped to the exact appointment. Dates, yearly rollover and saved timing changes are compared before reopening. If they differ, the current saved values stay visible until the draft is explicitly reviewed or discarded. Preview recalculates against the current appointment; no entry writes occur before Save. Failed storage or writes are surfaced without discarding typed values. Four regression tests cover overnight recovery, conflict, save failure, replaced identity and blocked storage. No new backup fields or notification changes.

### v364 · Edit a workspace without leaving Focus
An existing workspace now has a direct edit action alongside its working link. Back and Save return to the original control, or the Focus heading if the workspace was cleared; the deeper Task tools route remains available. Read the full selected idea before linking, including where similar dictated notes diverge. An archived or missing saved reference is disclosed without showing archived text and stays attached unless another reference or None is explicitly chosen. Four synthetic regressions verify navigation, exact wording, no writes on preview, priority stability and missing-reference preservation.

### v365 · Don’t open a saved page without its scripts
A selectively missing script left the current cached HTML looking usable, masking both a usable compatible predecessor and an informative network response. Apply the existing shell and dependency checks to the active fallback too. Healthy matching network loads still do not look up cache. When activating, retain the newest complete older asset set instead of trusting its HTML alone; if none is complete, retain one partial set for surviving requests from already open clients, but do not launch from it. Only the specifically approved predecessor can supply rollback navigation. Install-time digest checks are unchanged. The mock service worker covers missing assets and mixed-version shells; actual iPhone cache eviction has not been simulated.

### v366 · Load full goal cards in batches
The compact overview was bounded, but the default Long-term list still built every editor. Mount the first 20 full cards and reveal 20 at a time. Jump, Search, Today and linked-item returns can open the exact off-window goal without expanding unrelated cards. Returning from the goal’s linked task or reference preserves the prior full-card range. Show more does not discard unsaved milestone wording. Goal order, previews, next steps, storage schema and priorities remain unchanged.

### v367 · Keep an unfinished milestone
The previous release protected an open milestone editor by blocking list expansion. Real edits now have a separate, per-goal session draft that survives refresh and can move with the user across goal batches and Today. Keep draft and go back is explicit; Save and Discard retain their existing meanings. A changed saved milestone remains visible until the older wording is explicitly reviewed, and reaching a milestone does not silently apply the draft. Replacing a reached milestone still preserves history. Drafts are outside exports and do not write the goal or plans. Tests cover same-session reload, conflict, Today return, expansion and storage refusal.

## v368: clearing a reached milestone keeps its record

Synthetic review found that blanking a reached milestone removed its only completion record even though replacing it kept one. The explicit Clear and keep in history option now preserves the title and recorded date in existing history; if that history is unreadable, the app keeps the original entry and draft. Plain Save still clears without adding history. Clearing an unreached milestone still creates no completion. Historical removal remains a separate explicit action. No changes to priorities, backup schema, or capture.

## v369: open a past milestone from Search

A Search result already showed matched historical wording but still opened the generic goal card with history folded. The same Open item action now focuses the matching row when it can identify one, including on completed goals. Search ranking is unchanged; words across different milestones still find the goal but do not imply an exact row. Stale storage requests a reload, and navigation writes nothing. Reuses the existing focus and Search return design informed by W3C COGA guidance; no new menu or clinical claims.

## v370: close-time cues travel with the morning plan

The copyable plan now includes actionable closing windows in cutoff order, even when the actual deadline is beyond the next week. Uses the same validated window as Today, including prior-day start, passed start and later local cutoff. The clipboard still copies the exact preview; crossing a time boundary asks the user to review before copying. Priorities and entries are unchanged. Externalizing the existing cue follows the previously documented COGA and prospective-memory guidance; no effectiveness claim.

## v371: see what a skipped backup copy would leave behind

The existing comparison now recognizes five previously silent differences: appointment timing, task closing windows, Inbox review dates, completion notes, and past milestone history. Shows bounded, side-by-side excerpts; damaged timing/history is called out without quoting invalid values. Identical nested records still compare equal. The existing device copy wins, no merge or data format change.

## v372: corrupt cached scripts no longer shadow the exact network request

The worker already checked core asset media types when choosing a saved shell, but an individual request still returned an unusable cached script or stylesheet. Both current and retained versions now ignore cached error responses and mismatched media types for those exact core URLs. Healthy cached assets and other offline files are unchanged. Network recovery does not borrow another cached release or overwrite cache contents. Native Home Screen corruption recovery is not claimed.

## v373: follow-up edits survive an interruption

The existing Waiting on a reply editor restores its three exact draft fields in the same browser session. A newer saved follow-up remains visible until the user explicitly reviews the older draft; resolving requires saving or discarding unfinished changes. If tab storage fails, typed wording remains in memory with a reload warning. Save keeps the deadline, priority and original return path. Reminders and backup schema are unchanged. Avoiding re-entry follows the existing cognitive-offloading design, not a clinical claim.

## v374: return from goal editing to the same morning goal

Today’s existing Edit goal and Choose next step actions now share the return behavior already used by milestones. The same goal and launcher regain focus, including after save, expansion, or a new day; if the exact origin is gone, the goals heading takes focus. Old saved bytes cannot launch a stale editor. Existing drafts and three manually chosen priorities are unchanged.

## v375: keep unfinished closing-time edits

Last chance to act remembers its day, time and duration in the same browser session. A changed window or deadline shows saved values before explicit draft review; an out-of-range date still cannot save. Back is read-only, clear requires resolving the draft, and an unavailable tab store warns about memory-only recovery. Shared local draft handling preserves the existing follow-up format.

## v376: find a task by the reply you remember

Local Search now matches the saved person or item and arrival action on an open follow-up. A matched follow-up gets a check-in label and returns through the existing item and Back path. Exact task titles still rank first. Drafts, malformed records and completed tasks with old waiting fields do not appear from waiting words alone. This is a cue-based retrieval improvement, not automatic prioritization or a notification.

## v377: refresh the open follow-up list after midnight

On local midnight or foreground resume, an already-open read-only review moves newly due replies to Check now. It keeps expanded groups and restores the selected task even if the task moved beyond the first batch of its new group. This is not a background nudge. It does not interrupt an editor, write any entries, or bypass the stale-storage guard.

## v378: identify related ideas before replacing a link

Task tools → Related note numbers lookalike option labels and folds the selected full note, with its line breaks, under Read selected idea. An archived or missing linked idea stays linked unless the user chooses something else and saves. Choosing automatic suggestions explains that it removes the specific link. Changing the picker and changing it back does not write or reset a dismissal, and a stale tab cannot save its selection. The linked idea and priority plans are not edited.

## v379: safer prerequisite choices

Keep completed, missing and unlinked prerequisites selected until the user explicitly chooses a replacement or No prerequisite. Same-looking candidate names are numbered and their exact wording can be read before committing. A circular choice warns before Save and remains unsavable; a stale tab cannot change the relationship. The predecessor, task dates and priority plans are unchanged.

## v380: see which saved work cues differ in a backup

Compare now explains finish cues, backup opportunities, workspace starting points, unit progress and transferred reference text. Long wording shows the region where it differs; malformed fields are described without quoting them. The comparison does not show working URLs, change backup structure, or overwrite a kept entry.

## v381: keep copied appointment instructions current

If an already-open Today preview crosses a preparation, departure or arrival boundary, Copy checks the order and wording before using the clipboard. Visible changes refresh the same preview and require a second explicit action. A failed clipboard attempt cannot select stale fallback text. The unchanged one-click path, closing-window check, day check and saved-entry check remain. No priority selection or entry writes.

## v382: load the evening review only when opened

Today still shows the full count and keeps completed priorities distinct, but builds no completion rows while the review is folded on a fresh render. A group shows twenty at a time and focuses the first newly revealed item. Large reviews put Open Done first, without changing completion history, priorities, or Undo.

## v383: stay with the overdue task review

Mark done and continue now returns focus to the same review rather than the page-level Undo. The review offers Undo for the named task, including a repeat created by completion; its action is tied to the current review and the actual last completion. Next task, completion failure, and Undo keep their place. No change to ordinary Done or priority selection.

### v384 — Keep completion Undo through an unrelated overdue deadline edit

In the one-at-a-time overdue review, moving or clearing the next task's date silently removed Undo for the task just completed. The existing named Undo remains in the review through that unrelated save. It still reverts only the completion, including its untouched generated occurrence for a repeat, without reverting the different task's date or writing any new priorities. No new control or persistent field. Two synthetic regressions reproduced the missing control and now assert exact stored rows after Undo for ordinary and repeating tasks.

### v385 — Update visible Fresh start cues without moving the list

Fresh start used to freeze “get ready,” leave, arrival, and closing-window labels at the time it opened. Visible cues now update in place at scheduled boundaries and on foreground return. An arrival with no preparation or travel gets one time instead of three. Appointment order, focused button, disclosures, and the three manual priorities are kept; actionable suggestions are reselected when Fresh start is reopened. No entry or notification writes. Simulated tests exercise preparation elapsed, leave elapsed, arrival elapsed and closed windows.

### v386 — Refresh an open Fresh start for the new day

A phone returning to an already-open Fresh start could show yesterday's appointment until a choice was tapped. The read-only morning sheet now rebuilds once when the local day changes, including on foreground return. It keeps the exact obligation in focus if still shown (including a task that moved into overdue); otherwise it focuses the updated due section. It keeps Back and Close focus on those controls, and leaves editors and manual plans alone. If saved entries have changed elsewhere, the existing Load latest warning wins. Three synthetic tests distinguish a vanished appointment, a surviving overdue task, and a concurrent tab update.

### v387 — Review a single capture deadline that changed while away

An open quick-capture draft used to silently replace the visible “due tomorrow” date on foreground resume. When the same text now produces a different date, the button asks to review the exact replacement before it enables a save. If a weekday suggestion expires, focus returns to the unchanged draft when the now-hidden button was focused. Normal Inbox capture, unchanged fixed dates, split review, and manual planning remain independent. Three synthetic checks cover changed relative dates, expired weekday focus, and one-tap save for unchanged dates.

### v388 — Find the right long-term goal without opening lookalikes

Jump to a goal now filters the full saved wording in longer lists, so a distinctive phrase beyond the clipped title can find a deep goal. It labels ambiguous options separately, previews exact wording and a saved milestone, mounts the first 60 options with more on request, and keeps an explicitly selected goal visible while the filter changes. Going to a distant goal still mounts just that extra full card; it neither writes tasks nor chooses priorities. Two red-to-green synthetic checks cover matching deep accented text, clipping, the selected result surviving a filter, and exact open/focus.

### v389 — Keep your goal preview while reviewing a long list

Revealing more full cards or loading changes from another tab reset the selected goal even though the filter survived. The picker now reuses the same staged preview pattern as manual planning, but is not day-bound. It restores the selected ID, exact note, milestone and an opened full-note disclosure only when the saved goal still matches. Changed or replaced goals require a new choice. Go clears the pending preview only after navigation is allowed; there is no stored preference, plan change or automatic navigation. Tests cover reveal, read-only navigation, unchanged records after loading updates, and rejecting a replaced selection. Design rationale: [W3C COGA, Let Users Go Back](https://www.w3.org/TR/coga-usable/design_guide.html#let-users-go-back-pattern) supports retaining context rather than asking users to repeat it; this is not a clinical effectiveness claim.

### v390 — Don’t start an outdated goal step

Today’s goal Focus launcher previously checked only the in-memory goal and task. A synthetic second-tab edit let the old launcher open and remember a replaced step. Before it starts Focus, it now checks the saved entry snapshot, with the existing Load latest control for changed or unreadable storage. Loading selects nothing automatically; focus returns to the same goal’s current launcher, its card, the relevant folded list, or the section if the goal is gone or ambiguous. Current data still takes one tap, and neither manual plan changes. The Dec 21 reassessment is recorded in Backlog. Two independently identified next priorities were stale goal work at morning re-entry and preserving both originals during a repeated primary-storage recovery; this release addresses only the former.

### v391 — Resume capture safely after two distinct damaged versions

When a different recovery copy already existed, the app correctly refused to replace it but could neither download it separately nor resume writing. Recovery now offers every distinct known original separately, with stable numbered filenames. An explicit action preserves the current raw snapshot in a bounded second slot, verifies the copy, and leaves the primary entries and draft unchanged. The second slot uses an exclusive [Web Lock](https://www.w3.org/TR/web-locks/) across tabs; [Safari added support in 15.4](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/). If unavailable, only downloads are offered. Only a later deliberate save can proceed, and only while that exact original is still preserved. Quota failure, a changed primary, an unreadable recovery slot, or a distinct third snapshot cannot replace an original. The legacy first-recovery rule and backup format are unchanged. This is a local repair workflow, not automatic backup or a promise to survive browser eviction.

### v392 — Reuse planning indexes between list switches

A three-view tour rebuilt the same prerequisite graph and repeated-task membership even though no task changed. The support layer now reuses those indexes for the same entries array. A successful save or explicit reload receives a fresh array, so changed links, completion and generated series use current record identities; a time-zone change also recomputes the date-sensitive graph. Timer, focus, privacy and presentation state still refresh as before. No stored formats, offline use or manual priorities change. Three red-to-green tests cover navigation, save and load, and an unsuccessful save.

### v393 — Find which chosen priority advances a long-term goal

Today’s goal preview previously said its next step was on Today without identifying the position or how to reach the task. It now replaces that part of the passive schedule with **Next step: Today priority N** when the exact linked task is already picked. The control focuses that task card, preserving the direct Focus route, Tomorrow and deadline cues, and compact layout. It does not choose, reorder or start work. Current day, exact task, current order, and saved-state checks prevent jumping through stale or ambiguous choices. This addresses the Dec 21 morning re-entry hypothesis without adding another plan view; no clinical or real-world time benefit is established.

### v394 — Prepare Weekly Review labels only when they appear

Weekly Review already kept large groups folded, but opening it still formatted dates for every qualifying completion and obligation. Captions now format when the three top rows or a requested batch mount; date groups, sorting, counts, exact Back/focus, accessibility labels, and offline behavior are unchanged. No entries, priorities or preferences are written. Two synthetic regressions cover initial formatting, exact batch size, remaining counts, captions and focus.

## v395 · Recover the same Search result after another tab changes it

Ordinary results opened stale notes while progress, historical and waiting hits already checked storage. Every saved-entry hit now checks before opening. The existing Load latest entries button reuses the result return mechanism, keeping the search, filters and expanded list intact; it focuses the same item, a nearby match, or the search box. This does not automatically open or save anything. New regression coverage includes a changed expanded result, a vanished match, a failed reload, a new query and a duplicate legacy ID. Native iPhone behavior is not measured.

## v396 · Change your mind when tomorrow is full

Choosing a replacement used to require committing a removal before even previewing the new task. The existing Plan tomorrow panel now offers an explicit swap: choose the incoming and outgoing items, review their exact notes as needed, and confirm once. The new item takes the outgoing rank; Today, deadlines, and both original items stay intact. Undo only applies to the same saved snapshot and planning day. No new settings, inferred priorities or backup fields. Synthetic regressions cover cancel, midnight, second-tab conflicts at both confirmation and Undo, and plan-date capacity.

## v397 · Keep the extra time window useful after a closing time

Fresh start used to update the closed caption but leave the next still-open window hidden until reopening the sheet. It now advances the extra window in place for a closing task that is not due today, skips windows elapsed while away, and never duplicates an obligation retained elsewhere in the sheet. A focused replaced control moves to the new control; all other controls stay put. Stale storage blocks the change without writes, and older click callbacks cannot open the replacement. Due-today tasks, missed departures and the final closed caption still remain visible in their existing review paths.

## v398 · Plan around notes that come back tomorrow

The planner used today's Inbox visibility to decide what could be picked tomorrow, so an item due to return then could not be planned without bringing it back early. Both Add and Swap now offer the exact returning note with a clear label, leave its review date intact and keep later notes out of the picker. Existing plans made before a review date continue to override that conflicting deferral. Backup capacity counts saved target days as before; no format change or migration.

## v399 · Keep priority actions attached to one saved item
- A synthetic legacy collection with shared entry identifiers reproduced four unintended multi-record writes: adding a returning note, moving a Today priority to Tomorrow, reordering Tomorrow, and removing Tomorrow. Keeping the original stored records takes precedence over choosing a rank.
- Add, Move, Remove and Put first now reject a shared target identifier with a status message. Other unique entries are still usable; ranking a valid target updates only records participating in that visible order. Existing identifiers, dates, overlays and backups are not migrated.
- Acceptance: no writes for all four reproduced cases; selecting a distinct item still works; existing Tomorrow returning-note and swap behavior passes.

## v400 · Open a planned note and return to the same place
- Tomorrow’s picked notes previously offered reordering and removal, but only a separate due/date row provided navigation. Reused saved-note and return navigation in the chosen-priority list, including the deferred shelf. The note remains set aside, and neither plan changes.
- The opener requires the current day, exact visible record, unique identifier, and matching disk snapshot. Explicit reload does not replay an open. Back distinguishes a priority from a second deadline launcher for the same task, and falls back to the plan heading after rollover.
- W3C cognitive accessibility guidance supports making existing actions findable and retaining place; this is not evidence of health benefits. One explicit action replaces manually finding a note in another list.

## v401 · One completion action cannot change two saved records
- Reproduced five ambiguity cases with existing legacy rows: deadline completion, restoring a completed task, creating the next repeat, yearly date archive, and recording a linked goal step. Multiple rows could change or an Undo receipt could refer to the wrong row.
- These paths now reject shared identifiers before saving; Repeat Undo checks both occurrences and writes by exact record. No migration, deletion, or changes to valid backup formats. Unique IDs in the same collection remain usable. Unrelated ID-based editing and batch filing are separate audits.
- Independent review found a legacy text link to a separate long-term goal could also be completed as a task. Completion now verifies that the linked record is a task, while legacy display and records remain unchanged.

## v402 · Classify deep prerequisite chains once per snapshot
- A new 2,000-task same-goal chain reproduced repeated chain walks during graph construction and task-state queries. v392 reused graphs across unchanged renders but did not address the cost after a real saved change.
- Classify circular paths iteratively, caching each canonical visited record for this immutable graph snapshot. Legacy noncanonical duplicate rows and proposed link checks retain the original walk; explicit trace remains unchanged. Completed/missing/foreign prerequisites and active goal semantics stay unchanged.
- Verified 150 seeded mixed collections against the v401 reference for all dependency states, exact unlock ordering and proposed link checks; tested long acyclic and circular chains with bounded reads and no stack recursion. A new graph after completion sees the updated prerequisites.
- Synthetic desktop benchmark, Node v24.24.0, 2,000 tasks, 5 samples: build plus all state queries 574.68 ms → 4.39 ms median; prerequisite reads 4,011,993 → 13,995. Neither a typical workload nor an iPhone performance measurement. No changes to plans, data formats, or UI.

## v403 · Keep Inbox filing and shelf return attached to the exact record
- Synthetic tests showed both batch-filing modes moved an unselected same-ID Idea despite a one-note receipt. A separate case confirmed that Bring back now cleared both set-aside rows.
- Count identifiers across the entire saved collection rather than visible candidates. Ambiguous batch rows stay readable, get distinct control IDs and a plain-language explanation, and cannot be selected. The actual write maps exact selected records. Unchanged unique choices survive explicit reload; newly ambiguous choices are removed, not replayed. Distinct records in the same collection still file and Undo normally. Shelf return now checks uniqueness and changes the exact record only.
- No automatic ID repair, new menus, dependencies, migration or change to Today/Tomorrow priorities. Ambiguous note access outside these two workflows remains a separate audit. The finding is from synthetic legacy data, not evidence that anyone’s own entries were affected.
