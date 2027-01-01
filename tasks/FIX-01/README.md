# FIX-01 — Speed control after history back, typed dates
Status: v3 in `public/`, accepted by Amit Pareek with known limitations, 2027-01-01: tester PASS, reviewer APPROVED · Amit asked for both fixes on 2027-01-01, after signing off Milestone 1 on SS-09 v2.
Dependency: SS-09 v2 `d78099ef42dcddf5ac6f4174efa00a48e6d9ae66ed19cdf926c410b41bcede82`. Findings 1 and 2 of [SS-09](../SS-09/README.md).

## Scope
Allowed files: `public/explorer.js`, `public/index.html`, `public/verify-clock.js` (stronger checks only), EXPLORER.md, AGENTS.md (the small gaps noted in SS-09), `tasks/FIX-01/`.
Excluded: data, Blood/WASM, other application behaviour, old cache tags of check pages, all limits, commits and publication.

## Changes
1. **Speed and scale note:** both are read from the controls at the start, so a choice that the browser restores is the one in force.
2. **Typed dates:** digits wait for Enter or for leaving the field. Until then the clock neither moves nor writes into the field. Escape restores the date of the clock.
   A refused date no longer moves the clock; if the field is left, the reason stays for 8 seconds. Up and down arrows, the calendar and phone pickers apply at once, as before.
3. **Documents:** four pinned kernels, not three; the download of Blood's pinned packages. Where to get the Blood toolchain is still not documented.

## Acceptance
- [ ] Typed dates with real keys reach the typed date from every start of the SS-09 test; the clock stays still while typing, and after a refused date.
- [ ] After history back to a page built again, speed, button and note agree with the controls.
- [ ] Each fix has a check that fails on its planted fault; no existing assertion or limit weaker.
- [ ] Entire mandatory suite on the final candidate; independent tester and reviewer verdicts on the same digest.

## Candidate v1
`dbf92793484be820f7b305f6b37c07e7caf744ecaaab741205d8f40c09ccb405`: [files](v1/candidate.txt), made with `ruby tasks/FIX-01/candidate.rb`. [Procedure](v1/test/RUN.md),
with one old comparison that can no longer run. [Replaced files of SS-09 v2](baseline/) are kept for comparison.

## Developer checks
controls.mjs: 85 checks pass; the accepted explorer.js fails it. verify-clock: 52 cases pass (44 before); all six new faults detected by the matching check. Keyboard, playback and weeks pass.

## State of v1, 2027-01-01
- **Reviewer: [CHANGES_REQUIRED](v1/review.md).** Typing a date during playback and then clicking Pause starts playback again; four minor findings.
- **Tester: no verdict.** Amit had the test stopped. The [suite](v1/test/summary.txt) had finished: every job ran, no fault undetected, counts as in SS-08 v1,
  but the frame limit FAILED in the budget, budget page and all three performance runs: 33.4 ms against 20 ms. The Mac was on battery, at about 10%, while AC power is a test condition.
  The tester's single [rerun](v1/test/own/rerun/) of these five jobs, same limits and still on battery but with Chrome's Energy Saver off, passes (16.8 ms).
  So Energy Saver, not the application, explains the miss. That rerun does not replace a complete run on AC power.
- The tester's own typing checks were stopped early and report failures ([log](v1/test/own/run.log)). Already setting the start date fails there, by under 1 s of rounding,
  which points to their script; not settled. They contradict controls.mjs, which passed in the suite, so v2 must resolve this.

## Candidate v2, repair cycle 1 of 2
`e8706f42235dd8e1cac1ace7475960469bd268f17ee9485d89d7dbd4f3867acc`: [files](v2/candidate.txt). Amit asked to finish within about 5 minutes, so only focused checks ran. All five review findings are corrected:
Pause does what the button said when it was pressed; a refusal keeps its reason while a week loads and for its own 8 s; losing only the window's focus does not apply
a half-typed date; the slider sets the time on a chosen day that is still loading.

**Developer checks, passed:** clock (54 cases), playback, loading, earth-, planets- and satellites-playback pages; interaction 203, edges 116, messages 32, note 36, data faults 18, keyboard;
20 of 20 fresh starts; [controls.mjs](v2/test/controls.mjs) [90 checks](v2/test/controls-dev.txt) with real keys and a real click on Pause; 7 of 7 planted faults, one for Pause.
Findings 2 to 5 have a check but no planted fault.

**NOT RUN on v2:** the whole mandatory suite, performance and budgets, the other pages, independent tester and reviewer. The stopped tester's failing typing log on v1 is not explained.
The [runner](v2/test/parallel.sh) for it is ready and refuses to start on battery.

## Candidate v3, 2027-01-01
`eba2646f7a61f620428e0c4e843eca1ffb0c70b0e301204f3c657187ec30b335`: [files](v3/candidate.txt). v2 plus the rename to Cosmic Dive that Amit asked for: names in `index.html`, `explorer.js`, `coverage.html`
and the project documents, and the explorer.js cache tag. This widens the allowed files by `public/coverage.html`, README.md, ARCHITECTURE.md and DATA-LICENSES.md, names only. No change in behaviour.
Amit asked to finish FIX-01: whole suite, independent tester and reviewer on this digest. [Procedure](v3/test/RUN.md).

**Verdicts, same digest:** tester [PASS](v3/test/README.md): 102 of 102 jobs, 194 of 194 planted faults detected, frame p95 16.8 ms on AC power; 377 own checks pass.
The v1 typing log is explained: the script was at fault. Reviewer [APPROVED](v3/review.md). Two starts of the suite were aborted for runner faults; 17 jobs had failed in the second, not twelve as the test report says.

**For Amit to accept:** the four minor findings in the review; no planted faults for v1 findings 2 to 5, so that acceptance line is only partly met;
Safari, Firefox, physical phone, owner walkthrough and dayone.mjs NOT RUN.

## Owner decision: ACCEPTED, 2027-01-01
Amit accepted v3 `eba2646f` with the limitations listed above. Publication is a separate decision.
