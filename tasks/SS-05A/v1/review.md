# SS-05A v1 — independent review
Candidate `1eaf23ed67ae136a2773dea19729904728296919b833ce7930470bc0314a1906`, all 453 hashes verified.
**Verdict: APPROVED, pending tester evidence.** No blocking defect. Browser pages were read, not run, by the reviewer.

## Checked by the reviewer
- Changed since SS-04B v2: only ARCHITECTURE.md, EXPLORER.md, index.html, explorer.js, mars.js, orientation.js, plus new files.
- Offline rebuild in a separate copy, no contact set: both JSON files and neutral.png byte-identical.
- Own Python Hermite/slerp against the raw Horizons responses (maxima):

| Moon | Parent-relative mm | Limit | Sun-centered mm | Limit | Axes, arcsec (limit 0.01) |
|---|---:|---:|---:|---:|---:|
| Io | 420.2 | 837 | 420.2 | 840 | 0.000007 |
| Europa | 38.4 | 85.1 | 38.4 | 88.1 | 0.000010 |
| Ganymede | 3.87 | 10 | 3.99 | 13 | 0.0000008 |
| Callisto | 0.26 | 10 | 0.49 | 13 | 0.0000003 |

- Radii and models match pck00011 (IAU 2015). Horizons longitude is west-positive for Io; the Y-axis query confirms a right-handed frame.
- "Moving" check (limit 1e-3), two-body estimates: Mimas 1.9e-4, Enceladus 8.6e-5, Miranda 8.0e-5, Triton 4.6e-6,
  Nereid at periapsis 7.9e-8, Iapetus 2.7e-8. Safe for all later moons; the "under 0.02%" comment is right.
- Earth, Moon, Mars and planet conditions in orientation.js and mars.js are the same after the refactor.
- One seek (all positions and rotations, 13 oriented bodies) takes about 0.012 ms in Node; growth to 21 moons is not a concern there.
- Verification page: limits equal the record; a moon without a limit fails; references are separate responses, checked by
  hash; empty sets and a blind comparison are refused. Midpoints share the production response but are withheld.
- Dock choice acceptable: an empty search lists every moon, name and ID work, and Jupiter's labels appear on zooming out.
- UI and documents: selection, neutral surface, rotation model, arc distances (2 and 5 million km) are truthful.

## Low, not blocking
1. public/verify-planets.js:1 and public/verify-orientation-playback.js:3 (also verify-orientation.js:3 and pages using
   `mars.js?v=4`) keep old version tags although mars.js and orientation.js changed. A reused browser cache could test the
   old modules. Remedy: tester uses a fresh cache now; update the tags with the next change.
2. public/explorer.js, showInfo: `radiusSource` is only checked to be a string and is inserted as HTML. It is the project's own
   same-origin file, so not exploitable today. Remedy: accept only the known source text in mars.js.
3. acquisition/satellites.py:47: the User-Agent task label is fixed to SS-05A. Remedy: a neutral label before SS-05B fetches.
   A fetched response that fails validation is discarded, so its evidence is lost; keeping it as `.rejected` would help.

## Preferences
- The satellite JSON has no version tag, like planets.json.

## Left for SS-05B and SS-05C
Mainly data: entries in satellites.py, mars.js (solution, distance bounds), orientation.js (pole, spin) and
verify-satellites.js (limits). Text to change: Nereid has no rotation model, but the About text says the outer planets'
moons use IAU 2015 models. EXPLORER.md is written for Jupiter only. Mimas's spin varies by up to about 6e-4 of its rate
over its precession cycle, so its expected rate must be taken near this date (margin 1e-3).

## Pending
Tester evidence on this candidate: full regression suite, satellite numerical and playback pages, layout at 2x, flight route,
zero GL errors. Owner visual, physical-device and other-browser gates remain pending.

## Final evidence check, 2026-12-31
**Final verdict: APPROVED** on `1eaf23ed67ae136a2773dea19729904728296919b833ce7930470bc0314a1906` (453 hashes matched again).

- [Tester evidence](test/README.md) covers the mandatory suite and every acceptance item: Blood tests and identical WASM rebuilds, all
  12 verify pages at 2x, sky (100,000 rows, eight views, zero misses), flight route with no GL errors, negative tests,
  existing bodies identical. Headline position, orientation, negative-test and browser figures match the result files.
- The layout page passes at the required 2x density. Its 1x failure is the known baseline one, with the same 343 failures.
- check_sample.py was not run and is not claimed; no Gaia file changed.
- The Sun-centered Callisto maximum is 0.40 mm in the tester's run of the production sampler and 0.49 mm in my own sum
  above, which uses a different calculation. Both are far below 13 mm.

Rulings on the tester's observations:
1. **Narrow screens: follow-up task (SS-07), not blocking.** Search, focus, tracking and trails work at 375 px, and Callisto is
   reachable by search and dock. The record does not require a whole orbit on screen. The comment at
   public/explorer.js:90-91 is inaccurate there; correct it in SS-05B.
2. **Dock overflow: documented limitation, layout in SS-07.** Every new moon was reached by scrolling and pressed, and search reaches
   all bodies. Saturn's seven moons will make it longer, so SS-05B must repeat this check.
3. **1 km knot error: documented limitation, follow-up in SS-06B.** The runtime check is for swapped or malformed tracks, which it refuses.
   The candidate hashes, byte-identical rebuild and verify page protect this data. SS-06B's per-file SHA-256 must be checked
   in the viewer before use, including a test with one slightly altered knot.

Owner visual review, physical devices and other browsers remain pending, not passed.
