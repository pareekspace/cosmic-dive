# FIX-01 v3 independent test

**PASS.** 1 Jan 2027. Candidate `eba2646f7a61f620428e0c4e843eca1ffb0c70b0e301204f3c657187ec30b335`; all 714 files match before, [after the suite](final-hashes.txt) and [after my own checks](own/end-hashes.txt).

## Conditions
MacBook with M5, macOS 27.3.1, built-in display, headless Chrome 159.0.8154.113, Node 26.15.1 ([details](conditions.txt)). **AC power** throughout, battery charging from 17% to over 31%, Low Power Mode off.
The owner's own Chrome stayed open. Nothing else heavy ran; my own checks ran after the suite.

## Commands
- `caffeinate -i zsh tasks/FIX-01/v3/test/parallel.sh`: the accepted run, 11:41:57 to 12:16:44. [Summary](summary.txt).
- After it, with a local server: `own-diagnose.mjs`, `typed.mjs`, `own-dates-fixed.mjs` (desktop and phone), `own-reload.mjs`, `own-loading.mjs`.

## The suite was started three times
Both stops were faults of the test runner. The application was not touched and no limit was changed.
1. Stopped before any job ([log](aborted/summary.txt)): `mutants.py` still looked for the slider line as it was before v2, so `f5-slider-day` could not be planted. I updated the search text in `mutants.py`; the planted fault is the same.
2. Twelve jobs had failed when I stopped it ([logs](aborted/run2/)), all with ENOENT: the folders `browser`, `dock`, `shots`, `visual` and `route` did not exist, and the runner does not create them.
   I created them and repeated the **whole** suite instead of the twelve jobs.
3. Complete and clean. No single job was repeated.

The developer's runner was therefore never run in this form before. It should create its folders itself.

## Results
| Item | v3 | Before |
|---|---|---|
| Jobs | 102 of 102 ran, 0 nonzero exits, 0 failures | v1: 5 failed |
| Planted faults | **194 of 194 detected**, no timeout or crash; the 193 old diagnostics equal v1 (first 90 characters) | v1 193, SS-08 187 |
| New fault | `gap-pause-toggles`: "Pause after typing" | |
| Raw, engine | 316,673 and 23,109 checks pass | equal |
| Rebuild, Gaia sample | 15 of 15 files identical; sample matches | equal |
| Blood | 9, 1 and 2 tests pass; both WASM files identical | equal |
| Pages | 17 at 2x, Earth playback at 1x, budget page: pass. Clock 54 cases | v1 52 cases, budget page failed |
| controls | 90 | v1 85 |
| interaction, edges, drops, viewer, note, messages | 203, 116, 107, 51, 36, 32 | equal |
| stress: navigation, moons, scale, data, play, hour | 293, 27, 23, 18, 11, 5 | equal |
| keyboard, HTTP, route, dock, shots, late-mobile, moon picking, occlusion | no failure | equal |
| Startup | 80 of 80 alone, at most 0.83 s; 360 of 360 concurrent, at most 1.37 s; 2 lost connections recovered | v1 23 loads lost a connection |
| Slowest start at 5, 10, 20, 50 Mbit/s | 28.9, 15.0, 7.7, 3.4 s | equal within 0.4 s |

| Performance, worst | Value | Limit |
|---|---:|---:|
| Frame interval p95, three runs and budget | **16.8 ms** | 20 |
| Longest interval | 33.3 ms, run 2, flights | 100 |
| Week load, seek, sampling p95 | 5.9, 4.8, 0.025 ms | 50, 150, 0.5 |
| Startup data | 1.27 MB | 1.5 |
| JS heap | 42.8 MB | 150 |

The frame limit that v1 missed (33.4 ms) is met on AC power. This agrees with Energy Saver on battery as the cause.

## The v1 tester's failing typing log: the script was at fault
[Evidence](own/diagnose.txt), reproducible with `own-diagnose.mjs`. Two faults:
1. **Rounding.** The page shows whole UTC seconds, rounded down. The script added 69.184 s and was up to 1 s low, so every "set" check failed.
2. **A dialog.** To leave the field it clicked at 700,330, which is on the Earth. That opens the object details, as intended. Behind this modal dialog the field cannot take the focus, so all later keys were lost.
   Before that click the same keys work, and after closing the dialog they work again.

With only these two corrected ([script](own-dates-fixed.mjs), [log](own/fixed-run.log)), all 120 typed-date checks pass on desktop and on the emulated phone. Five of 208 later checks still fail, the same on both:

| Failure | Cause |
|---|---|
| Two: playback goes on after a typed date | Wrong expectation. Choosing a date pauses; `ephemeris.js` says so and is unchanged since SS-09 v2 |
| Two: typed while loading | Script. After Enter the focus is still in the year part, and it typed a full date there. A plain date field without the application gives the same 2027-12-29. Going back to the day part first works, and loading does not write into the field ([evidence](own/loading.txt)) |
| One: the reason stays after Next day | True, see finding 1. The script itself marks it INFO |

`own-reload.mjs`, unchanged: 87 checks pass.

## My own check
[typed.mjs](typed.mjs), [result](own/typed.txt): **377 checks pass**, twice. Real keys and mouse; the expected UTC text is computed without the application, and the clock is read on every frame while typing.
- 29 pairs of start and target dates, left with Enter, Tab, Shift+Tab or a click. The clock stays still while typing; the time of day is kept.
- Refused: one day before and after coverage, 1 May 2028 and 30 February, each with Enter, Tab and a click. The clock does not move.
- Playback at x600, x3,600 and x86,400, typing a valid or refused date, then a real click on Pause: stays paused. Also half a date, the keyboard, and Play after typing while paused.
- History back to a rebuilt page at x1, x3,600 and x86,400, and one reload: speed, button and note agree, and the measured rate is within 0.1%.

It can fail ([runs](own/sensitivity.txt)): 92 failures on SS-09 v2, 8 with `pause-toggles`, 2 with `note-start`, 9 with `field-overwritten`.

## Name
Cosmic Dive shows in the [title and header](own/name-explorer.jpg), the [About panel](own/name-about.jpg) and the link on [coverage.html](own/name-coverage.jpg). The old name is in none of these pages. The browser title of coverage.html, "Gaia DR4 · Sampling audit", never had it.

## Findings, none blocking
1. **Minor.** The reason for a refused date can outlive its use. Type 1 May 2028, click elsewhere, then press Next day within 8 s: the day changes, but "No data for 1 May 2028" stays until the 8 s are over. This follows the recorded 8 s rule; the owner may prefer to end it at the next action.
2. **Test runner.** The two faults above. The copies in v3 are usable now only because the folders exist.

## Limitations
- Headless Chrome on one Mac; its frame intervals do not prove what a display shows. Phone and touch are emulated.
- Day-first field order only. Month-first was not tried. The native calendar was not opened.
- Findings 2 to 5 of the v1 review have checks in controls.mjs but no planted fault.

**NOT RUN:** physical phone, Safari, Firefox, owner walkthrough, dayone.mjs (see RUN.md).
