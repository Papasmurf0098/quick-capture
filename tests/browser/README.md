# Browser layout checks (synthetic data only)

Open [the isolated capture fixture](https://papasmurf0098.github.io/quick-capture/tests/browser/capture-layout.html). It loads the published build into a 320 CSS px sandboxed frame with disposable in-memory stores. The live app’s saved notes are not accessible. Reloading this fixture resets the test data. Do not promote it as the app or use it for real work.

1. Note the displayed build, browser, frame size, and time. Open New capture, type “Pick up poster board,” and check whether Save to Inbox is fully visible and how far you have to scroll. Compare document viewport and scroll widths to detect horizontal overflow. Save once, then verify exactly one item appears in Inbox.
2. Open New capture and enter two lines: “Print the sample due tomorrow” and “Bring a blank folder”. Open Review separate items. Check which element gets focus, verify the optional date starts unchecked, check it, cancel the review, and verify both exact lines remain in the draft and focus returns to the review button.
3. Repeat at 300 CSS px frame height using the fixture button; record which controls remain visible without vertical scrolling. This is a reduced-height layout stress check, not a simulation of the iOS keyboard.
4. On a real iPhone only, repeat typing and native dictation in a disposable test installation; test the actual keyboard, larger text, and VoiceOver separately. A desktop result does not verify those cases or WCAG conformance.

For dark-theme QA, append `?scheme=dark` to the fixture URL. This activates the published dark palette inside the isolated frame without changing system settings. Verify the normal app follows the actual device scheme separately; the forced palette does not test browser chrome or the launch screen.
