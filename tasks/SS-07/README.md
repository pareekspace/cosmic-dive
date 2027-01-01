# SS-07 — Visual interaction, controls and scale
Status: ACCEPTED by Amit as technically complete, with known limitations, 2026-12-31 (candidate v3) · Amit authorized start 2026-12-31 after accepting SS-06B v3 with the retry defect. Two repair cycles maximum.
Baseline: SS-06B v3 34f2173e (708 hashes matched). Tester and reviewer audited before implementation.

## Scope
- **Playback:** play/pause; speeds ×1, ×60, ×600 (default), ×3,600 and ×86,400; slider for the day as now; previous and next day.
  Speed changes never move the clock. All speeds keep one deterministic clock and wait visibly for a missing week.
- **Date:** the SS-06B picker and Now, large enough for touch. Opens at 29 Dec 2026 as now (owner question, unchanged).
- **Moon filters:** show or hide moons per planet system, including our Moon and Mars's; hides marker, label, trail and dock entry.
  Search still finds a hidden moon, and focusing it shows it again and says so. Default: all shown.
- **Scale:** bodies are always drawn at their true size. "Enhanced visibility" (default) adds marker rings; "True scale" removes them.
  No physical position or radius is ever changed. The difference is explained in the control and in Sources.
- **Trails:** on/off. Keep the definition (the TDB calendar day).
- **Inspector:** units and source links as now. Keyboard and screen-reader names for every new control.

## Layout defects to fix
1. 1x density: playback panel about 4 px taller, so narrow and short windows lose the clear framing
   (verify-earth-playback at 1x: 252 failures on SS-06B v2 unless the final test says otherwise; target 0).
2. Dock overflow has a hidden scrollbar: show that more entries exist, and keep the focused body in view.
3. Moon labels must not lie under the zoom buttons (Dione at 567x698).
4. Facts text readable over a bright planet (Enceladus over Saturn, 1440x900, start time): contrast at least 4.5:1.
5. Windows up to 580 px high hide the facts, so Earth's lower-accuracy label must stay visible there.
6. Wide orbits (Callisto at 375 px, Nereid): the opening view need not fit them, but say how to see the rest.
7. New controls must fit at 360x640, 375x812, 567x698, 1024x768 and 1440x900 without covering the focused body or each other.

## First, from the SS-06B v3 review
1. Medium, index.html:7,14: the page can reload endlessly if sessionStorage can be read but not written while a script or style keeps
   failing. Reload only if the count reads back; test it.
2. Low, EXPLORER.md:122: name the unprotected cases (stalled connections, loss of index.html, other pages).
3. Low, explorer.js:50: a style lost after startup must not suppress clock messages.
4. Low, index.html:13: without `responseStatus`, a 404 script causes three reloads.

## Test gaps to close (each shown to fail on a planted fault)
- Live distance text, read before the body is selected again (explorer.js:138, verify-weeks.js:184).
- Moon labels, picking moving markers and occluded markers in weeks 6 and 12, all outer systems.

## Acceptance
- Every body: search, focus, tracking through playback, resize, speed and mode changes, and return to Gaia.
- Every combination of filters, trails and scale mode leaves positions, radii, rotation and light bit-identical.
- Coverage, waiting, error and lower-accuracy states shown correctly with every control, at both ends and across seams.
- Touch targets at least 44x44 CSS px for new and changed controls; keyboard operation of each; emulated touch reported as emulation.
- Camera stable at planetary and stellar scale. Screenshots at the five sizes, looked at by the tester.
- Existing assertions no weaker. All limits, data files, the data manifest and Gaia files unchanged. Entire mandatory suite at 2x,
  and verify-earth-playback at 1x with zero failures.
- Owner walkthrough, physical phone and Safari stay pending; report them as not run.
Excluded: data, coverage, Blood and renderer changes, new textures, publication.

## Execution contract
Developer owns public/index.html, explorer.js, explorer.css, load.js, related UI modules, verify-weeks.js and related browser checks, EXPLORER.md.
Keep physical disks rendered, remove filtered moon overlays and picking. Preserve exact SS-06B data/clock, time conversions,
frames, reference independence, endpoint ownership, withheld samples and all budgets per [contract](../SS-06B/README.md).
Day steps are ±86400 s clamped to coverage. Keep opening epoch. Bound startup waits and reloads. Include Deimos at 1024×768,
667×375 and 800×360 short windows and phone ruler. Check 256 display combinations.
For N=1..3 run ruby tasks/SS-07/candidate.rb > tasks/SS-07/vN/candidate.txt and shasum -a 256 on that list.
Tester adapts [v3 runners](../SS-06B/v3/test/) in vN/test only. Run zsh offline.sh TEMP (raw, rebuild, engine,
check_sample, Blood tests/build comparisons), node budget.mjs alone, pages.mjs (all 17 including loading at 2x and Earth playback 1x),
startup.mjs (360 concurrent-load starts and 80 alone, zero failures), drops, messages, viewer, HTTP, dayone,
route, dock, late-mobile, moonpick, behind, occlusion, faults, mutants*.py and SS-07 acceptance above.
Record exact invocations, results and screenshots there. Separate review in vN/review.md after evidence.
Verdicts and the owner decision are under Candidate v3 below.

## Candidate v1
[709 files](v1/candidate.txt), SHA-256 `3e9d6c385d55781496c4e17dae78fe25b717553b67bd5e59e6586f0789c07b54`.
Changed EXPLORER.md, public/{index.html,explorer.js,explorer.css,load.js,verify-weeks.js}, added candidate.rb.
Pre-freeze 1× developer checks passed Earth playback after fixing 124 blocked Now hits at 568 px,
satellites playback, weeks and loading. Subsequent mobile label adjustment included in v1.

**v1 [tester FAIL](v1/test/README.md), [review CHANGES_REQUIRED](v1/review.md).** Repair 1 of 2 covers undersized hit areas, short-screen clearance, moon restoration notices hidden by clock status and reliable keyboard operation of selectors. All 256 combinations, 29 bodies, Earth playback 1× and 2× passed. Full suite deferred to repaired candidate.

## Candidate v2 · repair 1
[709 files](v2/candidate.txt), SHA-256 `ab635c0695cd39878ea973501c1bc19841089ad0664999330d6b40bec5d784fc`.
Only public/{index.html,explorer.js,explorer.css} changed from v1. Enlarged targets, adjusted framing and dock spacing,
separated the restoration notice and added keyboard handling. Developer 1× Earth and satellite playback passed.
Full command: `zsh tasks/SS-07/v2/test/combined.sh` from repository root. [Review](v2/review.md).

**v2 FAIL** in the [full run](v2/test/parallel.txt): verify-playback (the "Marker rings, not to scale" note had left the playback panel) and
verify-planets-playback (Saturn now opens nearer, so the fixed 7 zoom steps stop short of its arc). Everything else passed; the eight
"behind" faults were caught only by a crash of the planted code. The Codex run stopped during startup at 13:45; the same candidate was resumed with parallel.sh.

## Candidate v3 · repair 2 of 2
[709 files](v3/candidate.txt), SHA-256 `f07a6cbe8d407b822a4dc233ed924892e96c6fb8ef223fa510afcf1bef79669c`.
Changed from v2: the note is back in the panel, in free space so no height is added, and says when the rings are off (index.html, explorer.css, explorer.js);
Saturn takes 8 zoom steps in verify-planets-playback.js, limits unchanged; one sentence in EXPLORER.md.
[Procedure](v3/test/RUN.md). **[Tester PASS](v3/test/README.md)**: 70 of 70 jobs, 177 of 180 planted fault runs detected
(`arrival-late` twice and `f5-trail-next` on the playback page are missed, as in SS-06B). Grey fact names computed at 7.5:1 or better over white.

**v3 [review](v3/review.md): CHANGES_REQUIRED.** Asked to authorize a third repair or accept the main finding as a limitation,
Amit chose on 2026-12-31 to accept it. No v4. Known limitations of v3:
- **Medium:** each file has 10 s in all, including queueing, with no retry (load.js:17,23). Startup asks for about 12 MB of maps at once,
  so on slow connections (about 5 Mbit/s by arithmetic, not measured) the explorer can stop with "Timed out loading…". SS-06B only started late.
- **Low:** a click on the visible disk of a filtered moon can select a Gaia star behind it (explorer.js:494).
- **Low:** "True scale, no marker rings" shows while label dots remain (explorer.js:468).
- **Low:** load.js changed but kept its old cache tag, so a returning browser may use the old file.

The reviewer's verdict stands as written; this is an owner decision, not a reviewer approval. **Amit accepted SS-07 v3 as technically complete on 2026-12-31.** Owner walkthrough, physical phone and Safari stay open.
