# SS-07 v3 independent test

**PASS**, with three fault runs undetected (below). 31 Dec 2026. Candidate `f07a6cbe8d407b822a4dc233ed924892e96c6fb8ef223fa510afcf1bef79669c`; 709 files match [before](hashes.txt) and [after](final-hashes.txt).

Command, from the repository root: `zsh tasks/SS-07/v3/test/parallel.sh`, 14:10 to 14:37. [Summary](summary.txt): 70 of 70 jobs ran, none failed, so nothing was repeated.

## Results
- Offline: [raw](raw.txt) 316,673 and [engine](engine.txt) 23,109 checks; [rebuild](rebuild.txt) 15 of 15 identical; [Blood](blood.txt) 9+1+2 tests and both WASM files identical; [Gaia sample](check_sample.txt); [day one](dayone.txt). Counts equal those of SS-07 v2 and SS-06B v2.
- [Pages](browser/): all 17 at 2x, and Earth playback at [1x](browser/earth-playback-1x.txt) with 0 failures. The two that failed on v2, [playback](browser/playback.txt) and [planets-playback](browser/planets-playback.txt), pass. Weeks 915 cases plus 18 live distances, 36 labels and picks, 36 occlusions.
- [Interaction](interaction.txt) 203, [edges](edges.txt) 116, [keyboard](keyboard.txt), [drops](drops.txt) 107, [messages](messages.txt) 32, [viewer](viewer.txt) 51, [HTTP](http.txt), [late label](late-mobile.txt), [dock](dock/dock.txt), [route](route/route.txt) without GL errors, [hidden markers and picking](shots/). All 256 display combinations leave the physical values bit-identical.
- [Budgets](budget.txt), run alone: week 6.3 ms, seek 4.6 ms, sampling 0.025 ms, frames at most 16.8 ms (p95); startup at most 832 ms; heap 50 MB. The [budget page](browser/budget.txt) also passes.
- Startup: [80 of 80 alone](startup-alone.txt), [360 of 360 concurrent](startup.txt), although 17 loads lost a connection. Slowest 1.5 s.
- Console: only the missing favicon and errors that the tests cause on purpose, the same as in v2.

## Planted faults: 177 of 180 runs detected
- Diagnostics match the planted faults; none is a crash. The eight `new-behind` faults now fail on "occlusion" at the planted week. `marker-13.8` on the playback page fails on "Phobos missing ring", which is its ring-width check.
- **Undetected: `arrival-late`** on ephemeris and clock, known since SS-06B.
- **Undetected: `f5-trail-next` on the playback page.** The fault changes trails from day 1 on; that page checks trails on day 0 only. The ephemeris page does detect it. SS-06B v2 had the same result. In SS-07 v2 it only seemed detected, because the page failed earlier on the missing note. RUN.md names only `arrival-late`.

## Seen by eye
All eight sizes in [visual](visual/), 320x568 to 1440x900: text readable, no controls overlapping, focused bodies clear, the note legible. Cosmetic: the note is 10 px; the search hint is cut off at 320, 360, 375 and 800 px; at 1440x900 the large title Enceladus is pale over bright Saturn (its facts have a backing).

## Gaps in the runner
- It did not test the note in True scale, or contrast. I added [note.mjs](note.mjs), run after the suite: [36 checks pass](note.txt). The note is right in both modes at all eight sizes. Over pure white, contrast is 14.6 for fact values and 7.2 for the note. The grey fact names and the title were not measured.
- It left out `shots.mjs`, which SS-06B v2 ran. Run afterwards: [text](shots.txt) equal to SS-06B v2.
- Contract items otherwise covered. The note lies over the lower edge of the date, day or slider hit areas, but lets clicks through (`pointer-events:none`).

## Limitations
Touch is emulated. Headless Chrome 159 on one Mac (M5). Most jobs ran five at a time; budgets and startup did not.
**NOT RUN:** owner walkthrough, physical phone, Safari.
