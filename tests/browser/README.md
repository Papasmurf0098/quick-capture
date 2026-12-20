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
