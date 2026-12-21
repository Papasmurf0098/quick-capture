# Browser layout checks (synthetic data only)

Open [the isolated capture fixture](https://papasmurf0098.github.io/quick-capture/tests/browser/capture-layout.html). It loads the published build into a 320 CSS px sandboxed frame with disposable in-memory stores. The live app’s saved notes are not accessible. Reloading this fixture resets the test data. Do not promote it as the app or use it for real work.

1. Note the displayed build, browser, frame size, and time. Open New capture, type “Pick up poster board,” and check whether Save to Inbox is fully visible and how far you have to scroll. Compare document viewport and scroll widths to detect horizontal overflow. Save once, then verify exactly one item appears in Inbox.
2. Open New capture and enter two lines: “Print the sample due tomorrow” and “Bring a blank folder”. Open Review separate items. Check which element gets focus, verify the optional date starts unchecked, check it, cancel the review, and verify both exact lines remain in the draft and focus returns to the review button.
3. Repeat at 300 CSS px frame height using the fixture button; record which controls remain visible without vertical scrolling. This is a reduced-height layout stress check, not a simulation of the iOS keyboard.
4. On a real iPhone only, repeat typing and native dictation in a disposable test installation; test the actual keyboard, larger text, and VoiceOver separately. A desktop result does not verify those cases or WCAG conformance.

For dark-theme QA, append `?scheme=dark` to the fixture URL. This activates the published dark palette inside the isolated frame without changing system settings. Verify the normal app follows the actual device scheme separately; the forced palette does not test browser chrome or the launch screen.

For a repeatable larger-text stress check, add `?text=200` (combine with `&scheme=dark` if useful). This sets the document root to 32 CSS px given Chrome’s default 16 px, doubles rem-based type, and keeps the frame’s CSS width fixed. It does not double hard-coded px sizes, replace browser text resizing or emulate iPhone Dynamic Type. Start in the normal-height frame, test New capture and split review, Today’s dates and priorities, then Plan my day. Record computed root and capture field size, client and scroll width, first focused element, and any clipped control. Recheck at standard text size so fixes do not hurt the ordinary layout.

For the backup navigation check, add `?inbox=30` (or `?inbox=30&text=200`) to load 30 synthetic Inbox notes in the disposable store. From Today, open Plan my day → Display & privacy → Go to backup tools. Check focus and scroll at the Backup tools heading, then press Tab and check focus moves to Export backup; neither action should open a file. Confirm the Inbox count remains 30. Test a synthetic file selection separately; this is not a native iPhone Files or VoiceOver test.

For Fresh start morning review, add `?scenario=ready`. This isolated scenario shows one due follow-up, one returned Inbox note and a future item in both queues. Open Plan my day → Fresh start → Ready to check; each route should count one ready action. Follow-ups opens Check now, with Back to the same shortcut. Returned Inbox notes opens Today’s existing Review Inbox and focuses the returned note. Check zero selected priorities before and after. Only the isolated fixture is seeded.

For a repeatable backup preview check without selecting device files, open `?scenario=backup-compare&text=200`. Use **Load synthetic backup**, verify the displayed file name and one difference in Compare, then cancel and use **Load malformed sample**. Each button builds a fixed synthetic File inside the isolated frame; it cannot test the native Files picker and reads no real file. Confirm only if testing writes into the disposable fixture.

For the urgent capture check, append `?scenario=capture-swap&text=200`. Save a synthetic thought, open **Start or plan saved item → Swap into Today**, and choose the second slot. Expand **Read full note for selected outgoing priority** and check that the final line is “Use the blue folder.” Confirm, check that only Today’s second slot changes, then **Undo swap** and verify focus returns to the swap action. Do not use the production notes store.

For extra same-day obligations use `?scenario=fresh-due&text=200`: Plan my day → Fresh start → More due today. Confirm that two extra items are folded initially, the expanded list shows the second appointment and deadline only, and the second deadline opens its existing task without choosing a priority.

For large Inbox filing use `?scenario=filing-window&text=200`: open Inbox → File several, select a note, then Show 30 more. The list grows from 30 to 60 of 65 and the first new field takes focus without losing the original selection. Reveal the final five and cancel; the original Inbox still contains 65 synthetic notes.

The filing-window fixture also contains “Synthetic café receipt” at position 64. In File several expand Find a note, enter “cafe receipt,” and open the matching row. Confirm the row takes focus, the first regular selection remains checked, and Cancel preserves all 65 synthetic Inbox notes.

For a capture whose draft cleanup previously failed, open `?scenario=capture-cleanup&text=200`. Resume draft, verify the already-saved message, then open the existing item. Inbox should still contain exactly one item and the draft should remain until a deliberate discard or save. This fixture seeds the post-failure state in memory; storage removal failure itself is simulated in Node.

For a priority linked to a goal, open `?scenario=priority-goal-return&text=200`. Open the linked goal and use Back to Today’s priority. Verify the same goal launcher is focused and Today remains 1/3.

For long folded Today lists use `?scenario=today-folded-window&text=200`. Extra goals and unfinished priorities start folded. Expand each to get 15 cards, then reveal 15 more, checking focus on the first new card. Open the milestone of a goal in the second batch, return to the exact launcher, and verify the Today count remains 0/3.

Use `?scenario=today-week-window&text=200` to test a crowded Next 7 days. Tomorrow’s task and the appointment should be visible when the extra dates are folded. Reveal the initial 15 and the next 15, verify the appointment remains in date order, and check focus on the first newly added card. No personal entries are involved.

## Real browser offline upgrade rehearsal (local and synthetic only)

The hosted frame above deliberately does not register a service worker. To test a real service worker, use a disposable browser profile on the same computer as this loopback-only fixture. Never use your real entries, import your own backup, or clear data on the live GitHub Pages origin. The helper serves only the checked-in app files from the two Git revisions you choose. It is not a production dependency.

Use two consecutive versions (this example uses v349 and v350). Choose a fresh, unused local port.

```sh
phase="$(mktemp)"
printf 'first\n' > "$phase"
node scripts/offline-rehearsal.cjs 1dd65eb 723bf9d "$phase" 41783 &
fixture=$!
# Open http://127.0.0.1:41783/quick-capture-rehearsal/ in a local browser.
# Change the phase only at the corresponding step below.
```

1. Open the fixture, capture “Synthetic blue folder,” and check Inbox has one item. In Chromium's Application tools, verify a worker controls the test page and the v349 cache contains the app files. Use ordinary reloads; a hard reload can bypass the worker.
2. Run `printf 'next\n' > "$phase"`. Use the Application tools’ **Update** for the fixture's service worker. Wait for the new worker to activate and verify the v350 cache exists. Reload. Confirm the Inbox still has the original synthetic entry and no priorities were added.
3. Run `printf 'down\n' > "$phase"`. The loopback server stays up but responds 503 for app files. Ordinary reload should open v350, and a new synthetic capture should save once. This checks an HTTP outage in a real browser, not radio-off iPhone behavior.
4. Run `printf 'blank\n' > "$phase"`. In the browser's Cache Storage tool, delete **only** the `index.html` record inside the v350 cache for this test origin. Leave v349 untouched. Ordinary reload should recover using v349, with both synthetic notes still present. The server supplies a successful blank response on purpose; the fallback comes from the worker, not the fixture server. Check the served document's release metadata if needed.
5. Stop the server with `kill "$fixture"; rm -- "$phase"`; close the test profile. Record browser/version, both app versions, each pass/failure and the Inbox count. Do not extrapolate this check to Safari, a real installed iPhone, or full storage eviction.

The local HTTP fixture and its phase changes are tested separately from the browser procedure. Cloud browser access to the computer's loopback port was unavailable during development; no real-browser upgrade or offline recovery result has been recorded for this procedure yet.

With `?scenario=short-midnight&text=200`, open Short-term, select **With a deadline**, and use the synthetic footer button **Simulate returning after midnight**. The former due-today item should become overdue and the other should become due today. Repeat after reloading the fixture, this time with the deadline editor open; the clock shifts, but the editor stays open. Close it and use the button again for the refreshed list. This controls only the fixture clock, not the device clock.

With `?scenario=linked-task-window&text=200`, open Long-term and expand **Open linked tasks · 65**. The first 20 rows appear, and **Show 20 more linked tasks** reveals the next 20. Open task 32 and use **Back to goal**. Check the range is still 40 rows and task 32 is focused. No priority is picked.

### Search reload after a second-tab edit (synthetic)

Open `capture-layout.html?scenario=search-reload&text=200`. In Search, find `receipt`. Use the synthetic footer control to simulate a saved edit, then tap the blue-folder result. Check that Search remains open and focuses **Load latest entries**. Reload and confirm the red-folder result has focus, the query and filter remain, and no item opens before explicitly activating the updated result.
