# Research and product decisions

Quick Capture is a personal organization tool, not a treatment or diagnostic instrument. No app efficacy, ADHD symptom change or user behavior has been measured.

| Evidence | What it supports | Application and limit |
| --- | --- | --- |
| [Solanto et al., adult ADHD randomized trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC3633586/) and [Cochrane review](https://pmc.ncbi.nlm.nih.gov/articles/PMC6494390/) | Structured time management, organization and planning can be useful within clinician-led programs; certainty varies. | Maintain one capture surface, explicit user-picked priorities and a concrete next step. These trials do not validate any app interface. |
| [Gilbert, cognitive offloading experiments](https://pmc.ncbi.nlm.nih.gov/articles/PMC4448673/) | External reminders helped people handle delayed intentions in experimental tasks. Generalization to everyday work is limited. | Keep capture immediate, retain exact dictated lines, and let people resurface chosen notes without automatic priorities. |
| [Leroy and Glomb, ready-to-resume experiments](https://pubsonline.informs.org/doi/10.1287/orsc.2017.1184) | A short return plan mitigated observed attention-residue effects in the tested situations. | Keep an optional pause line and the first step close to where the user resumes. A reduction in app taps is testable; mental effort in everyday use is not measured. |
| [Gollwitzer and Sheeran, implementation-intention meta-analysis](https://doi.org/10.1016/S0065-2601(06)38002-1) | An if–then plan can help people act on an intention. | Reuse existing start cues rather than create a mandatory prompt, and never infer what someone's priorities should be. |
| [W3C cognitive accessibility guidance](https://www.w3.org/TR/coga-usable/) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Familiar labels, optional steps, recognizable navigation and visible focus reduce avoidable barriers. AA target sizing generally uses 24 CSS px with exceptions. | Use short distinct labels and 44 CSS px primary controls as a product goal. Test focus and narrow layout. This is not an accessibility-conformance claim. |
| [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/) | Installed web apps remain subject to storage quotas and possible eviction. | Treat export as a separate recovery channel; do not promise local storage is a backup or that installation syncs anything. |

## Product patterns, not evidence

[Apple Reminders](https://apps.apple.com/us/app/reminders/id1108187841) shows quick entry with optional details. [Things date handling](https://culturedcode.com/things/support/articles/4001304/) separates deferred and actionable work. Quick Capture keeps immediate local capture and explicit review dates; neither another app's UI nor native reminder features are treated as available in this PWA.

## Not yet validated

No evidence that the selected batch tools improve emotional regulation, reward sensitivity, burnout, hyperfocus, habit formation or time estimation in practice. Avoid streaks and interruptions. Validate offloading, task switching and recovery with synthetic comparisons first; use opt-in hardware evaluation for dictation and VoiceOver.

- **Calendar reflow and legibility:** [W3C Understanding WCAG 2.2 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) explains 320 CSS px and reflow without loss of content/functionality, with exceptions for meaningful two-dimensional layouts. Quick Capture keeps the normal calendar and offers a one-column alternative for the same pending dates. This is an accessibility design decision, not a claim of WCAG compliance or ADHD outcomes.

### Closed-app daily nudge: platform feasibility (December 18)

**Requirement:** once a day, and only when items are waiting, while keeping Quick Capture local-only on GitHub Pages with no server or native installation. An in-app return date, app icon badge or unconditional alert is not the requested notification.

- [WebKit: Web Push on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) and [Meet Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/): Home Screen apps can request push permission through user interaction. Declarative delivery can display an incoming message without a running service worker; it does not schedule the message on the phone. Both routes rely on receiving a push. GitHub Pages alone cannot send one at the right time based on private local entries.
- [WebKit: Periodic Background Sync request](https://bugs.webkit.org/show_bug.cgi?id=204117): do not base a dependable iPhone schedule on this browser feature. A local timer in an open page or service worker is not evidence of closed-app execution at a set time.
- [Apple: Shortcuts personal automations](https://support.apple.com/guide/shortcuts/add-automations-apdfbdbd7123/ios) and [Run JavaScript on Web Page input requirements](https://support.apple.com/guide/shortcuts/apd218e2187d/ios): a Time of Day trigger can run automatically, but the documented webpage script action requires an active Safari webpage supplied through the share sheet. This does not establish unattended access to the saved Home Screen app's local Inbox. An unconditional reminder to open the app is possible as a separate choice; do not label it conditional.

**Decision:** no new permissions, timer, off-device copy or reminder setup. Keep the existing Today Inbox review count and date-based Review later as in-app cues. Their value is a design hypothesis, not evidence of reminder efficacy. No device test was performed. Revisit only if a verified local closed-app mechanism becomes available or the constraints change explicitly.

### Larger print and narrow screens

[W3C Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) addresses enlarging text up to 200% without losing information or functionality. [W3C Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) addresses avoiding unnecessary two-dimensional scrolling at narrow effective widths, including 320 CSS px for vertically scrolling content with exceptions. Quick Capture's optional browser fixture combines a larger root with a 320 px viewport as a stress check; these are not the same success criterion, the fixture is not a browser zoom conformance test, and pixel-based fonts may not resize.

### Keyboard and navigation reliability

[WebKit report 324380](https://bugs.webkit.org/show_bug.cgi?id=324380) documents a macOS Web App case where a composition-confirming Enter is exposed with keyCode 229 but isComposing false. The synthetic capture test replays those flags without claiming native input-method testing. Quick Capture leaves those events to the input method, not to its save or dismiss shortcuts. [W3C ARIA Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) recommends a stable name for controls using a pressed state; Quiet view keeps its wording and reports the existing on/off state. [W3C COGA](https://www.w3.org/TR/coga-usable/) informs cutting unnecessary navigation while keeping an explicit Back path.

### Dec 20 evidence check: resume and recovery
- [W3C COGA usable-content guidance](https://www.w3.org/TR/coga-usable/) supports recognizable context, reversible actions, and clear recovery. It is design guidance, not proof of conformance or clinical efficacy.
- [Gilbert (2015), original experiments](https://pmc.ncbi.nlm.nih.gov/articles/PMC4448673/) found that external cues assisted delayed intentions in structured tasks; the association with a naturalistic task was weak. Use a cue near the existing action, not more prompts by default.
- [Leroy & Glomb (2018), original study](https://pubsonline.informs.org/doi/10.1287/orsc.2017.1184) studied ready-to-resume plans under anticipated time pressure. Preserving a short resume cue is a reasonable design application; the study did not validate this app or identify effects for a diagnosed population.
- Product inference: prioritize reliable recovery, exact return context, and testing current cues before adding duplicate reminders. Keep deadlines visible and priority choice manual.

### Keeping the next action in place

[W3C cognitive accessibility guidance on important actions](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o2p01-site-important/) and [manageable content](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o5p03-manageable-quantity/) support visible next actions and short review surfaces. [Things’ compact Today and Upcoming views](https://culturedcode.com/things/support/articles/4001304/) and [Todoist’s Today view](https://www.todoist.com/help/todoist/get-started/plan-your-day-with-the-today-view-UVUXaiSs) are product comparisons, not clinical evidence. Quick Capture keeps manual priorities and the existing one-at-a-time overdue review; v383 places the exact Undo there rather than copying bulk rescheduling or creating another view. Reduced reorientation is a design hypothesis; only synthetic focus and writes were measured.

### Dec 21 · Promote the active cue without adding a plan
[W3C COGA](https://www.w3.org/TR/coga-usable/) supports retaining a user’s place; [Gilbert’s prospective-memory experiments](https://pmc.ncbi.nlm.nih.gov/articles/PMC4448673/) support external cues as design rationale. [Solanto et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3633586/) evaluated a clinician-led structured intervention, not an app. [Things’ Today/Upcoming guide](https://culturedcode.com/things/support/articles/4001304/) is a product example, not clinical evidence. Candidate: clarify which already-chosen priority advances a goal while keeping the direct Focus route and explicit manual planning. No symptom, retention or effectiveness claims.

### Dec 21 · Place and feedback in planning
[W3C COGA](https://www.w3.org/TR/coga-usable/) supports findable controls and avoiding memory-dependent navigation. [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) informs announcing a blocked action without stealing focus; [redundant entry](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html) is a useful lens for resuming an existing review. [Leroy and Glomb](https://pubsonline.informs.org/doi/10.1287/orsc.2017.1184) motivates testing explicit return cues, not claims about ADHD symptoms. These sources guided engineering hypotheses; available synthetic checks demonstrate mechanics only.
