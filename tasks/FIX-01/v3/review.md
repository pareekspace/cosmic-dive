# FIX-01 v3 independent review

**APPROVED** for the owner's decision, on source and final evidence. No blocking finding. 1 Jan 2027.
Candidate `eba2646f7a61f620428e0c4e843eca1ffb0c70b0e301204f3c657187ec30b335`, recomputed before and after the evidence review: 714 files, no mismatch.

Amit still has to accept the open points listed at the end.

## Final evidence, read from the raw files
- **One complete run.** Started 11:41:57, ended 12:16:44, candidate hashes right before and after. 102 of 102 jobs ran, none with a nonzero exit.
  No output in the suite's files is older than the start, so nothing from the two aborted starts was counted.
- **Results.** I searched the raw outputs for failures myself and found none. Case counts of the pages and scripts equal v1, except clock (54, was 52) and controls (90, was 85), which gained checks.
- **Limits.** The runners equal v2 and v1 apart from the differences listed under "Checks and faults". Frame interval p95 is 16.8 ms in all three runs and the budgets, against 20 ms; longest interval 33.3 ms against 100.
- **Faults.** 194 of 194 end in FAIL, as they should. No old fault is missing, and the first 90 characters of all 193 old diagnostics equal v1. All seven FIX-01 faults fail at the check meant for them.
- **The edit of `mutants.py` weakens nothing.** Only the search text changed. The planted code is the same, and the fault is still caught by the slider check, with the time on the wrong day.
- **The created folders** only hold output. In the second start every job that failed did so because a folder was missing (ENOENT).
- **The v1 typing log is explained.** I agree with both causes: whole-second rounding, and a click on the Earth that opens a modal dialog.
  The v1 log fits: wrong field values begin only after the first "click" way of leaving. With both corrected, all 120 typed-date checks pass. The five failures left are explained by the evidence and are not application faults, except finding 1.
- **`typed.mjs` is sound.** Real keys and mouse, expected times computed without the application, clock watched on every frame. It shares only the browser driver. It fails on SS-09 v2 and on three planted faults.
  It also shows v1 finding 1 fixed with a real click in Chrome.
- **Refusal after Next day:** the tester's finding 1 is my finding 1. I add that a loading or failure message is hidden too. Minor; it follows the recorded 8 s rule.

### Corrections to the tester's report, none affecting the verdict
- **17 jobs failed in the second start, not twelve** (`aborted/run2/parallel.txt`). All 17 were repeated in the accepted run.
- The reload case in `typed.mjs` chose x60 but the browser came back with the defaults, x600. It shows that button, note and rate agree after a reload, not that a choice is restored. The three history-back cases do show that.
- "AC power throughout" rests on a record at 11:23, the runner's check at its start and the steady frame times. The later battery level is not in a file.

Limitations and NOT RUN items are otherwise stated honestly.

## Source review
I read the differences from SS-09 v2 and ran the clock and date code of `explorer.js`, with the real `createClock`, on stubs in Node. No browser.

## The five findings of v1

| v1 finding | State | Basis |
|---|---|---|
| 1. Pause starts playback | Fixed | Node: valid date, refused date, and a date in a week not loaded. All end paused; the last still loads and arrives |
| 2. Reason lost while a week loads | Fixed | Node: reason for 8 s, then "Loading…", then the earlier date arrives |
| 3. Second refusal vanishes early | Fixed | Node: still there 2.5 s after the second refusal, past the first one's 8 s; gone at 8 s |
| 4. Window change applies a half-typed date | Fixed in the code | Node, with the field still the active element. A real window change was not tried by me or the tester |
| 5. Slider drops the chosen day | Fixed | Node: 5 Feb at 02:00 arrives. One remaining path, finding 2 below |

## Findings, all minor, none blocking

1. **New since v1: an old refusal hides newer messages for up to 8 s.** `explorer.js:190`, `:230`. Confidence: high (Node).
   - Scenario: leave the field with 1 May 2028, then press Next day. The clock moves, but "No data for 1 May 2028" stays. If a week then loads or fails, that message is hidden until the 8 s end.
   - It comes from the repair of v1 finding 2. The later message does appear, and the clock is right throughout.
   - Remedy: clear the refusal and its timer when the user makes another choice (Now, day buttons, slider, Play).
2. **Slider after Play on a date that is still loading goes back to the old day.** `explorer.js:216`. Confidence: high (Node).
   - Scenario: type 5 Feb (not loaded), press Play, then move the slider before it arrives. The time is set on the day shown, and 5 Feb is dropped.
   - The `!clock.playing` test is needed for playback that waits at a week boundary. Remedy: remember that the wait came from a chosen date.
3. **The slider thumb jumps back while a chosen day loads.** `explorer.js:179`, `:216`. Confidence: high for the value (Node); its look during a drag was not seen.
   - Each move redraws the slider with the old time, so repeated arrow keys do not add up. The last move is the one applied.
   - From the last day shown at 24:00, a slider value of 86,400 gives 00:00 of the day after the chosen one. It stays inside coverage.
4. **A press without a click leaves `wanted` set.** `explorer.js:213-214`. Confidence: high for the state (Node), low that anyone meets it.
   - Mouse, touch and pen set it again with the next press. Keyboard clicks have `detail` 0, ignore it and clear it. So dragging off, a cancelled touch and a right click are harmless.
   - Only a click with `detail` of 1 and no pointerdown, which some assistive software might send, could do nothing once. Remedy: clear it on `pointercancel` and when the pointer is released elsewhere.

## Paths traced
- **Ends of coverage:** slider and typed dates stay inside 0 to the end; no RangeError found. The last day at 86,399 s arrives.
- **States:** Enter, Escape, leaving, window change, refusal and load failure leave no `typing`, `pending` or `held` set wrongly. Leaving clears them all.
- **Timer:** `refused` is set only in `chooseDate`, which clears the old timer first.
- **Speed and ring note:** read from the controls at the start and on change, as in v1.

## Checks and faults
- **Nothing weaker found.** `verify-clock.js` only gains checks; 54 cases is 44 plus the ten added. `controls.mjs` keeps every v1 check.
  Against SS-08 v1, the runners differ in paths, labels, job order, six jobs at a time instead of five, smaller fault groups and the AC power condition. No limit changed.
  The slider fault in `mutants.py` was rewritten for the new line and still removes the day.
- **dayone.mjs is not run**, as RUN.md says. It must not be listed as passed.
- **Seven FIX-01 faults: sound in design.** All were built: each target text occurs exactly once, and the named clock check observes what is removed. All seven were detected in the final run.
- **Findings 2 to 5 have a check but no planted fault**, as the record admits. By reading, each of the four checks would fail on the v1 code.
  The record's acceptance line "each fix has a check that fails on its planted fault" is therefore met only for the two original faults and finding 1. Amit should accept this gap or ask for the faults.
- The window check sends a blur event to the focused field; it does not switch windows.
- No check covers findings 1 and 2 above.

## Rename, documents and scope
- **Names only: proven by hash.** Putting the old name back, and the old cache tag in `index.html`, reproduces the v2 hash of all eight files changed since v2.
- "Sidereal" remains only in PROGRESS.md, where it describes the rename, and in `tasks/` and cached JPL responses as the name or the astronomical term. I did not open the cached files.
- EXPLORER.md matches the behaviour: Enter, leaving, Escape. It does not mention that changing windows keeps a half-typed date; harmless.
- PROGRESS.md still says v2 is in `public/` and is not part of the candidate. Update it after the decision.
- **Scope as recorded.** Against SS-09 v2 nine files differ, all allowed by the record. No file added or removed; data, WASM, renderer and atlas are identical. The four baseline files have the SS-09 v2 hashes.

## Not verified
- A real window change, the native calendar, month-first field order, Safari, Firefox and physical phones. Touch is emulated.
- I did not repeat the suite or open a browser; I judged its raw output.

## For Amit
1. Accept that v1 findings 2 to 5 have checks but no planted fault, so that acceptance line is only partly met.
2. Accept the four minor findings above, or ask for a further change, which needs a new candidate and a new complete run.
3. Decide on the pending checks: physical phone, Safari, Firefox and a walkthrough.

After the decision: update PROGRESS.md, which still names v2, and let the runner create its own folders.
