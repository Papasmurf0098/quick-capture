# Quick Capture: next session

## Verified product baseline
- [v304](https://github.com/Papasmurf0098/quick-capture/pull/133) was verified live at merge f9c22e3; Pages 50572666519. A synthetic old backup restored a task selectable in Tomorrow in phone-width Chrome. It does not migrate already-saved rows or guess at blank links.
- [v305](https://github.com/Papasmurf0098/quick-capture/pull/134) verified live at merge 5f9b868 (Pages 50575412878). Synthetic backup preview went from 118 to 40 ms in desktop Node, not on iPhone.
- [v306](https://github.com/Papasmurf0098/quick-capture/pull/135) verified live at merge b8fab3e (Pages 50577982518). Phone-width Chrome verified carrying a Focus trial into Pause, without retyping or changing priorities.
- [v307](https://github.com/Papasmurf0098/quick-capture/pull/136) verified live at merge 84be462 (Pages 50580416370). It restored the exact parked row after opening its saved note in phone-width Chrome.
- [v308](https://github.com/Papasmurf0098/quick-capture/pull/137) verified live at merge 6df1824 (Pages 50583001892). Paused and parked review initially mounts 20 per section; Chrome verified exact return with 90 samples.
- [v309](https://github.com/Papasmurf0098/quick-capture/pull/138) verified live at merge 3998e67 (Pages 50585740741). Idea choices load when the user opens that goal’s references; linking passed in phone-width Chrome.
- [v310](https://github.com/Papasmurf0098/quick-capture/pull/139) verified live at merge 72115bb (Pages 50588132852). Back after restoring an idea restored the exact reference and overview filter in phone-width Chrome.
- [v311](https://github.com/Papasmurf0098/quick-capture/pull/140) verified live at merge b1839d4 (Pages 50590813060). Fresh start shows the next arrival, separates earlier leave cutoffs, and leaves priorities unchanged.
- [v312](https://github.com/Papasmurf0098/quick-capture/pull/141) verified live at merge 6d8aee0 (Pages 50593448161). Today and its copy preview keep appointment order and explicit times.
- [v313](https://github.com/Papasmurf0098/quick-capture/pull/142) verified live at merge 55e9ef4 (Pages 50596121161). Deep Search keeps original accented excerpts and distinguishing context; 1,141 tests per zone.
- [v314](https://github.com/Papasmurf0098/quick-capture/pull/143) verified live at merge 308851c (Pages 50598563381). Damaged Weekly experiment history stayed in recovery after Retry in phone-width Chrome. 1,146 tests per zone.
- [v315](https://github.com/Papasmurf0098/quick-capture/pull/144) verified live at merge 0efb4c0; Pages 50601496981. Simulated missing shell recovered from v314; 1,150 tests per zone. Native installed mode remains unverified.
- [v316](https://github.com/Papasmurf0098/quick-capture/pull/145) verified live at a9cd477 (Pages 50604257817). Same-date split items had distinct unchecked labels in phone-width Chrome; 1,153 tests per zone.
- [v317](https://github.com/Papasmurf0098/quick-capture/pull/146) verified live at aad612d (Pages 50607051444). The original note opened without duplicating it or discarding its draft in phone-width Chrome. 1,157 tests per zone.
- [v318](https://github.com/Papasmurf0098/quick-capture/pull/147) verified live at 79810c6; Pages 50609994508. Chrome restored the linked-goal launcher at Today 1/3, Tomorrow 0/3. 1,162 tests per zone.
- [v319](https://github.com/Papasmurf0098/quick-capture/pull/148) verified live at a3f4ccf (Pages 50613003303); 1,165 tests per zone. Chrome verified order and copy preview at phone width.
- [v320](https://github.com/Papasmurf0098/quick-capture/pull/149) verified live at 2c1f0d9 (Pages 50615876447); 1,167 tests per zone. Existing clock refreshes the arrival order; foreground clock boundary simulated, published layout checked in phone-width Chrome.
- [v321](https://github.com/Papasmurf0098/quick-capture/pull/150) verified live at 079293c (Pages 50618769897); 1,172 tests per zone. Phone-width Chrome restored exact focus after a synthetic cross-tab edit.
- [v322](https://github.com/Papasmurf0098/quick-capture/pull/151) verified live at 7d480ec (Pages 50621619847); 1,175 tests per zone. Phone-width Chrome revealed 5 more matches and returned to the exact choice from Focus.
- [v323](https://github.com/Papasmurf0098/quick-capture/pull/152) verified live at 2eb972b (Pages 50624679737); 1,178 tests per zone. Synthetic backup moved from 2 new to 1 on reload without reselecting; Cancel verified in phone-width Chrome.
- [v324](https://github.com/Papasmurf0098/quick-capture/pull/153) verified live at b09e8e6 (Pages 50627530160); 1,183 tests per zone. Simulated startup read failure preserved a running clock in phone-width Chrome.
- [v325](https://github.com/Papasmurf0098/quick-capture/pull/154) verified live at 82d7a24 (Pages 50630597881); 1,186 tests per zone. Phone-width Chrome verified that clearing synthetic unreadable progress required confirmation and kept the template.
- [v326](https://github.com/Papasmurf0098/quick-capture/pull/155) verified live at a7dc694 (Pages 50633766189); 1,188 tests per zone. Phone-width Chrome verified arrival order and prior-day times in Plan tomorrow.
- [v327](https://github.com/Papasmurf0098/quick-capture/pull/156) verified live at 6bb20cd (Pages 50636970821); 1,189 tests per zone. Phone-width Chrome verified overnight departure times and the original details sheet.
- [v328](https://github.com/Papasmurf0098/quick-capture/pull/157) verified live at b67ce0a (Pages 50640187646); 1,191 tests per zone. Phone-width Chrome verified 5→10/26 closing windows, focus on the first revealed control, and 20/26 deadline conflicts.
- [v329](https://github.com/Papasmurf0098/quick-capture/pull/158) verified live at 0a0a046 (Pages 50643412452); 1,193 tests per zone. Phone-width Chrome verified 26 closed windows folded into one action and all revealed on request.
- [v330](https://github.com/Papasmurf0098/quick-capture/pull/159) verified live at 5dec895 (Pages 50646602270); 1,195 tests per zone. Phone-width Chrome revealed 26 of 26 due cards and verified focus on the first added card.
- [v331](https://github.com/Papasmurf0098/quick-capture/pull/160) verified live at 7fd5a3d (Pages 50649890140); 1,197 tests per zone. Phone-width Chrome verified a timer for a different task could not be replaced without confirmation.
- [v332](https://github.com/Papasmurf0098/quick-capture/pull/161) verified live at b9cbbfb (Pages 50653043270); 1,198 tests per zone. Phone-width Chrome distinguished synthetic notes and restored typed minutes on switching back.
- [v333](https://github.com/Papasmurf0098/quick-capture/pull/162) verified live at f937988 (Pages 50656089229); 1,200 tests per zone. Three keyboard return paths passed in narrow Chrome at 200% root text.
- [v334](https://github.com/Papasmurf0098/quick-capture/pull/163) verified live at f9a461c (Pages 50659546704); 1,206 tests per zone. All five More tools returns restored the original visible control at 320 CSS px and 200% root text in Chrome.
- [v335](https://github.com/Papasmurf0098/quick-capture/pull/164) verified live at 5313d48 (Pages 50662834086); 1,209 tests per zone. At 320 CSS px and 200% root text in Chrome, exact note and two retained choices were verified with Today unchanged.
- [v336](https://github.com/Papasmurf0098/quick-capture/pull/165) verified live at 6a5217e (Pages 50665974361); 1,215 tests per zone. Phone-width Chrome previewed 2,501 synthetic entries and canceled the preview. Native Files remains untested.
- [v337](https://github.com/Papasmurf0098/quick-capture/pull/166) verified live at a075993; Pages 50669195902, 1,219 tests per zone. Phone-width Chrome confirmed Save step & focus adds one unplanned linked task and restores the exact launcher.
- [v338](https://github.com/Papasmurf0098/quick-capture/pull/167) verified live at ab40a08; Pages 50672397868. Chrome confirmed 0 → 15 → 30 cards per opened section and the exact milestone return. 1,224 tests per zone.
- [v339](https://github.com/Papasmurf0098/quick-capture/pull/168) verified live at a9687a7; Pages 50675393701. Phone-width Chrome with seeded values verified exact ordinary-edit recovery and copy-only conflict. 1,230 tests per zone.
- [v340](https://github.com/Papasmurf0098/quick-capture/pull/169) verified live at e370b3a; Pages 50678469842. Narrow Chrome verified Next 7 days at 5→20→35→5 total visible cards, with the same appointment order and expected focus. 1,235 tests per zone.
- [v341](https://github.com/Papasmurf0098/quick-capture/pull/170) verified live at 9338980; Pages 50681653173. Narrow Chrome verified two overnight departures and all saved cues in preparation order, without duplicates. 1,240 tests per zone.
- [v342](https://github.com/Papasmurf0098/quick-capture/pull/171) verified live at 57fc2b8 (Pages 50684767313). Narrow Chrome verified exact date focus after moving a deadline beyond the initial Next 7 days window. 1,244 tests per zone.
- [v343](https://github.com/Papasmurf0098/quick-capture/pull/172) verified live at 62931d0 (Pages 50687930567). Automated same-tab reload recovery and narrow Chrome navigation verified goal next-step drafts. 1,250 tests per zone.
- [v344](https://github.com/Papasmurf0098/quick-capture/pull/173) verified live at 61394b6 (Pages 50691141178). Ordinary deadline selections remain unsaved until explicit confirmation. 1,256 tests per zone.
- [v346](https://github.com/Papasmurf0098/quick-capture/pull/175) verified live at 24b5556 (Pages 50694477177); supersedes v345’s browser-only overflow bug. Narrow Chrome verified 15→30 extra rows, exact return, and no plan changes. 1,261 tests per zone.
- [v347](https://github.com/Papasmurf0098/quick-capture/pull/176) verified live at 7f42991 (Pages 50697298340). Passed overnight preparation and departure were shown separately from the upcoming arrival at phone width in Chrome. 1,264 tests per zone.
- [v348](https://github.com/Papasmurf0098/quick-capture/pull/177) verified live at c4b5610 (Pages 50700575404). Crowded Week and Month lists open in batches; narrow Chrome verified the exact Month return. 1,267 tests per zone.
- [v349](https://github.com/Papasmurf0098/quick-capture/pull/178) verified live at 1dd65eb (Pages 50703907797). Same-session draft recovery passed in Node; narrow Chrome checked exact wording after switching lists. 1,270 tests per zone.
- [v350](https://github.com/Papasmurf0098/quick-capture/pull/179) verified live at 723bf9d (Pages 50707168665). 1,272 tests per zone. Phone-width Chrome confirmed normal launch; fallback passed in worker simulation.
- [v351](https://github.com/Papasmurf0098/quick-capture/pull/181) verified live at 43d2921 (Pages 50713969722). Phone-width Chrome kept an open editor at synthetic midnight, then refreshed the groups on safe return. 1,277 tests per zone.
- [v352](https://github.com/Papasmurf0098/quick-capture/pull/182) verified live at 696b596 (Pages 50717168014). Phone-width Chrome verified review date recovery across lists and Cancel. 1,281 tests per zone.
- [v353](https://github.com/Papasmurf0098/quick-capture/pull/183) live at 59b19a5, Pages 50721107381. Phone-width Chrome verified 20→40 linked task rows and exact return; 1,284 tests per zone.
- [v354](https://github.com/Papasmurf0098/quick-capture/pull/184) live at fe995fe, Pages 50724330425. Phone-width Chrome checked the final detour note and explicit clear; simulated reload verified in 1,288 tests per zone.
- [v355](https://github.com/Papasmurf0098/quick-capture/pull/185) live at ebac6c6, Pages 50727591293. Phone-width Chrome verified Pick up here deadline and exact Back; 1,291 tests per zone.
- [v356](https://github.com/Papasmurf0098/quick-capture/pull/186) live at 60c3aec, Pages 50731279732. Synthetic Cancel and restore checked in phone-width Chrome; 1,294 tests per zone.
- [v357](https://github.com/Papasmurf0098/quick-capture/pull/187) live at 1e204c5, Pages 50734864457. Weekly workspace reuse confirmed at phone width in Chrome; 1,296 tests per zone.
- [v358](https://github.com/Papasmurf0098/quick-capture/pull/188) live at 8778c78, Pages 50738557222. Exact saved-draft replay blocked and new wording saved at phone width; 1,298 tests per zone.
- [v359](https://github.com/Papasmurf0098/quick-capture/pull/189) live at d59738b, Pages 50742374501. Exact next repeat and Undo verified at phone width; 1,300 tests per zone.
- [v360](https://github.com/Papasmurf0098/quick-capture/pull/190) live at c395d2e, Pages 50746778141. Same-session important date recovery passed in Node; Chrome verified three seeded fields and explicit Save at phone width. 1,303 tests per zone.
- [v361](https://github.com/Papasmurf0098/quick-capture/pull/191) live at 81c369b, Pages 50750863631. Phone-width Chrome verified exact new date and Back at 200% text; 1,305 tests per zone.
- [v362](https://github.com/Papasmurf0098/quick-capture/pull/192) live at 70cb4a2, Pages 50755197815. Chrome 320px at 200% text verified batches 30→60→75 and focus; 1,309 tests per zone.
- [v363](https://github.com/Papasmurf0098/quick-capture/pull/193) live at 799a6f1, Pages 50759578563. Narrow Chrome verified opening and saving all four staged fields; 1,313 tests per zone.
- [v364](https://github.com/Papasmurf0098/quick-capture/pull/194) live at 9966d73, Pages 50764250884. Narrow Chrome verified preview, save and exact focus return; 1,317 tests per zone.
- [v365](https://github.com/Papasmurf0098/quick-capture/pull/195) live at cc3b9cb, Pages 50769210925. Narrow Chrome verified normal capture; partial-cache recovery is simulated. 1,320 tests per zone.
- [v366](https://github.com/Papasmurf0098/quick-capture/pull/196) live at 81e7f6a, Pages 50774385318. Narrow Chrome verified 20 → 21 via Jump and 41 via Show more; 1,325 tests per zone.
- [v367](https://github.com/Papasmurf0098/quick-capture/pull/197) live at 6f512de, Pages 50779429568. Phone-width Chrome verified keep-and-return; 1,330 tests per zone.
- [v368](https://github.com/Papasmurf0098/quick-capture/pull/198) live at 09c3212, Pages 50784898610. Phone-width Chrome verified clear-and-keep with a dated history row; 1,333 tests per zone.
- [v369](https://github.com/Papasmurf0098/quick-capture/pull/199) live at 1fceb04, Pages 50789638922. Chrome verified exact history focus and Search return; 1,337 tests per zone.
- [v370](https://github.com/Papasmurf0098/quick-capture/pull/200) live at 501ca39, Pages 50794727237. Narrow Chrome verified closing windows for an otherwise empty preview; 1,341 tests per zone.
- [v371](https://github.com/Papasmurf0098/quick-capture/pull/201) live at 31a1c9f, Pages 50799705857. Phone-width Chrome verified synthetic milestone-history comparison and Cancel; 1,344 tests per zone.
- [v372](https://github.com/Papasmurf0098/quick-capture/pull/202) live at 7666847, Pages 50804780520. Narrow Chrome verified startup and capture; 1,347 tests per zone; cache damage was simulated.
- [v373](https://github.com/Papasmurf0098/quick-capture/pull/203) live at 2e7da56, Pages 50810375656. Chrome verified three draft fields after Back; 1,352 tests per zone.
- [v374](https://github.com/Papasmurf0098/quick-capture/pull/204) live at 599fe3b, Pages 50815365025. Narrow Chrome verified next-step save and exact Today focus; 1,356 tests per zone.
- [v375](https://github.com/Papasmurf0098/quick-capture/pull/205) live at f3b3096, Pages 50821395007. Narrow Chrome verified all three staged fields after Close; 1,360 tests per zone.
- [v376](https://github.com/Papasmurf0098/quick-capture/pull/206) live at ba6e337, Pages 50826918350. Narrow Chrome at 200% text found 22 of 44 synthetic follow-ups and returned to the exact Search result; 1,363 tests per zone.
- [v377](https://github.com/Papasmurf0098/quick-capture/pull/207) live at 25477a2, Pages 50833497426. Narrow Chrome verified expanded-row editor and exact Back at 200% text; 1,367 tests per zone. Rollover was simulated.
- [v378](https://github.com/Papasmurf0098/quick-capture/pull/208) live at d223de5, Pages 50839302971. Narrow Chrome verified archived-link default, both numbered options and exact saved note at 200% text; 1,371 tests per zone.
- [v379](https://github.com/Papasmurf0098/quick-capture/pull/209) live at a9390a9, Pages 50845159247. Narrow Chrome verified keeping the completed link initially and previewing and saving the exact second task; 1,376 tests per zone.
- [v380](https://github.com/Papasmurf0098/quick-capture/pull/210) live at f9201ad, Pages 50851443031. Narrow Chrome at 200% text verified all five backup differences and unchanged storage after Cancel; 1,379 tests per zone.
- [v381](https://github.com/Papasmurf0098/quick-capture/pull/211) live at 0c47c8e, Pages 50855600524. Narrow Chrome verified the overnight cue order and manual priority; clock rollover and clipboard failure were simulated. 1,382 tests per zone.
- [v382](https://github.com/Papasmurf0098/quick-capture/pull/212) live at 6b42aa9, Pages 50857380769. Narrow Chrome verified 0 folded rows, 21 on open and 41 after one reveal with exact focus; 1,384 tests per zone.
- [v383](https://github.com/Papasmurf0098/quick-capture/pull/213) live at 2a19c34, Pages 50863066654. Narrow Chrome verified next-item focus and exact local Undo; 1,388 tests per zone.
- v384 keeps that completion Undo when a different overdue item is rescheduled or cleared. Verify Pages and the overdue-review-undo phone-width flow.
- Developer-only offline rehearsal serves two exact releases on local loopback with normal, 503 and blank phases. HTTP fixture verified; [browser procedure](tests/browser/README.md#real-browser-offline-upgrade-rehearsal-local-and-synthetic-only) awaits a browser on the same computer. No app release bump.
- v303 makes Fresh start show the soonest closing window; missed overnight leave times for future-date events are folded separately while the arrival is upcoming. It does not change priorities.
- v302 defers building folded progress history; exact note Search was verified in phone-width Chrome. v301 keeps the opt-in Last opened cue tied to the original task and protects recent cues from an older tab’s Forget action. Local task data and backup format are unchanged.

## Resume here
1. Re-read remote main, inspect changed code/docs and open work, and run both local test gates:
   - `TZ=America/New_York node --test tests/*.test.cjs`
   - `TZ=UTC node --test tests/*.test.cjs`
   - `node scripts/update-offline-digests.cjs --check`
2. See the latest [decision audit](BACKLOG.md#dec-20-decision-audit-v303). v304 addresses the new blank-ID backup import case. Re-exported recovered entries retain their usable internal IDs. Already present legacy blank rows are not a migration target. Do not guess links from an empty ID.
3. Next distinct checks: native Files synthetic restore, installed offline upgrade, VoiceOver and keyboard, and actual Files timing. Node profiling is documented in Metrics. Do not claim physical iPhone, Dynamic Type, Files or offline upgrade verification from desktop fixture results.
4. Keep one-tap capture, static GitHub Pages, no backend, locally stored records and up to three manually chosen Today priorities plus a separate Tomorrow plan. Ready to check is an in-app cue only; conditional daily notification remains unresolved.

## History and architecture
[Implementation](IMPLEMENTATION.md) · [Release log](IMPROVEMENT_LOG.md) · [Metrics](METRICS.md) · [Research](RESEARCH.md) · [Roadmap](ROADMAP.md). The [complete earlier handoff](https://github.com/Papasmurf0098/quick-capture/blob/39616abffd969f4fd44562e3b20c3f07f160605d/NEXT_SESSION.md) remains in Git. Keep this file a current checkpoint rather than copying every release into it.
