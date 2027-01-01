# SS-04B v1 independent test: FAIL

Candidate `4c47cb887e80347322750436461414103307761f5be2e7631c52a871b0a2237a`; all 408 hashes matched before and after.
The orientation science passes. The verdict is FAIL because one mandatory page fails at the assigned 2x density.

## Defects (both in the check page; no visible product fault was found)
1. `public/verify-orientation-playback.js:425`, from `seamLine` (candidates of latitude -30, 0, 30). At 2x the page
   stops with "Visible map edge": Saturn 11.4 against its limit of 8. Three of three runs. The SS-04A page passes at 2x.
   Cause: at 2x the page's camera stays farther out, so Saturn's ring covers the latitude 0 crop. With ring drawing
   disabled in a scratch copy, the 2x column values equal the 1x ones (0.7), so the map edge itself is not visible.
2. The automatic-gradient self-check in the same file ("Seam test missed a visible map edge"). With defect 1 skipped in a scratch copy,
   the page still fails at 2x: Uranus reads 0.0 (18 or more expected), so the test cannot detect an edge there at 2x.

At 1x this page passes, but verify-earth-playback fails at 1x, so the suite does not pass in full at any single density tried.

## Gates A to D
Arcseconds, max / RMS; limit 0.01. Production sampler with public/sky.wasm. 432 withheld, 49 shared knots, 2 endpoints.
D is the worst orthonormality or determinant error; limit 1e-12. C does not apply to Earth or the Moon (not IAU-formula frames).

| Body | Gate | Withheld | Shared | Endpoints |
|---|---|---|---|---|
| Earth | A | 5.463e-04 / 2.609e-04 | 1.709e-10 / 7.529e-11 | 2.744e-11 / 2.729e-11 |
| Earth | B | 1.793e-03 / 1.532e-03 | 1.733e-03 / 1.532e-03 | 1.515e-03 / 1.514e-03 |
| Earth | D | 1.78e-15 over 5,482 matrices | | |
| Moon | A | 1.073e-05 / 7.449e-06 | 6.891e-11 / 3.671e-11 | 2.958e-11 / 2.767e-11 |
| Moon | B | 1.073e-05 / 7.449e-06 | 7.242e-11 / 4.113e-11 | 5.741e-11 / 5.664e-11 |
| Moon | D | 4.44e-16 over 5,482 matrices | | |
| Mars | A | 4.208e-06 / 1.290e-06 | 1.562e-10 / 7.089e-11 | 4.580e-11 / 4.138e-11 |
| Mars | B | 4.209e-06 / 1.296e-06 | 3.002e-06 / 8.304e-07 | 5.007e-11 / 4.068e-11 |
| Mars | C | 3.792e-06 / 1.259e-06 | 1.013e-06 / 5.331e-07 | 9.132e-07 / 6.495e-07 |
| Mars | D | 2.00e-15 over 5,482 matrices | | |
| Mercury | A | 7.739e-07 / 5.349e-07 | 8.242e-11 / 4.803e-11 | 6.584e-11 / 5.032e-11 |
| Mercury | B | 7.739e-07 / 5.336e-07 | 1.149e-10 / 4.934e-11 | 9.724e-11 / 7.023e-11 |
| Mercury | C | 7.744e-07 / 5.390e-07 | 2.828e-08 / 1.568e-08 | 2.739e-08 / 2.312e-08 |
| Mercury | D | 4.44e-16 over 5,482 matrices | | |
| Venus | A | 1.231e-08 / 4.673e-09 | 8.300e-11 / 4.617e-11 | 3.974e-11 / 3.489e-11 |
| Venus | B | 1.292e-08 / 5.255e-09 | 1.171e-08 / 5.413e-09 | 5.877e-09 / 5.856e-09 |
| Venus | C | 1.146e-08 / 4.471e-09 | 3.528e-09 / 1.867e-09 | 2.396e-09 / 1.735e-09 |
| Venus | D | 4.44e-16 over 5,482 matrices | | |
| Jupiter | A | 1.201e-05 / 3.489e-06 | 2.032e-10 / 7.506e-11 | 9.442e-11 / 7.088e-11 |
| Jupiter | B | 1.441e-05 / 4.429e-06 | 1.201e-05 / 4.456e-06 | 9.435e-11 / 7.123e-11 |
| Jupiter | C | 9.279e-06 / 3.517e-06 | 3.664e-06 / 1.922e-06 | 3.149e-06 / 2.284e-06 |
| Jupiter | D | 2.00e-15 over 5,482 matrices | | |
| Saturn | A | 7.204e-06 / 3.060e-06 | 1.715e-10 / 6.523e-11 | 5.228e-11 / 4.653e-11 |
| Saturn | B | 9.605e-06 / 3.464e-06 | 6.003e-06 / 3.092e-06 | 5.155e-11 / 4.551e-11 |
| Saturn | C | 6.796e-06 / 2.572e-06 | 3.617e-06 / 1.912e-06 | 1.748e-06 / 1.236e-06 |
| Saturn | D | 2.00e-15 over 5,482 matrices | | |
| Uranus | A | 6.603e-06 / 2.057e-06 | 2.416e-10 / 1.021e-10 | 1.496e-10 / 1.424e-10 |
| Uranus | B | 6.603e-06 / 2.411e-06 | 6.003e-06 / 2.426e-06 | 1.350e-10 / 1.276e-10 |
| Uranus | C | 5.194e-06 / 1.844e-06 | 1.889e-06 / 9.774e-07 | 1.749e-06 / 1.577e-06 |
| Uranus | D | 2.44e-15 over 5,482 matrices | | |
| Neptune | A | 6.395e-06 / 3.158e-06 | 1.515e-10 / 7.542e-11 | 8.129e-11 / 6.493e-11 |
| Neptune | B | 6.552e-06 / 3.176e-06 | 3.002e-06 / 1.050e-06 | 7.737e-11 / 6.267e-11 |
| Neptune | C | 6.981e-06 / 3.075e-06 | 1.917e-06 / 9.406e-07 | 1.311e-06 / 9.347e-07 |
| Neptune | D | 2.44e-15 over 5,482 matrices | | |

Raw responses: all 54 pass my own parser (target, center, ICRF, geometric, TDB, every epoch, longitude sense, provenance).
Offline rebuild: both JSON files byte-identical. Venus and Uranus turn backward at every step, the others forward.
Saturn's ring pole is within 0.0020 deg of its map pole. Earth, Moon and Mars tracks and sampled matrices equal SS-04A.
Position data, position sampler, WASM and renderer are byte-identical to SS-04A.

## Negative tests
240 cases, 239 rejected. The one accepted is a 1% Moon rate error, exactly on the existing Moon tolerance (`public/orientation.js`,
margin .01); not one of the required cases and unchanged from SS-04A. Shape checks also accept a constant longitude offset
on any body; gates A to C catch that, the runtime does not.

## Gate E
Sizes and positions match the saved Gazetteer records. My own reading of the rim centers, from crops moved by a seeded offset:
Debussy 0.12 deg and Hokusai 0.15 deg from published (page: 0.21 and 0.07; limit 1). I knew the published coordinates, so this
was not fully blind. Kuiper's rejection is fair: only a rayed bright patch about 2.7 by 3.4 deg, no rim, published diameter 1.46 deg.

Displaced maps ([sweep](shift.txt)): the 2.6 deg self-check is acceptable. It is needed only because the self-check demands that every
feature fail; the page fails if any one does. Debussy rejects +1.2 deg of longitude (1.00 deg on the surface) and -1.6 (1.33), and accepts -1.2.
Interpolating, westward shifts are caught from about 1.2 deg on the surface, slightly beyond the limit plus uncertainty (1.10), because of
the 0.21 deg offset already present. Hokusai alone catches shifts only from about 2 deg of longitude. Only longitude shifts were tried.

## Mandatory suite
| Check | Result |
|---|---|
| Blood science / explorer / atlas | 9 / 1 / 2 passed; rebuilt sky.wasm and atlas.wasm identical |
| planets, planets-playback, earth, earth-playback, orientation, playback, mars, sun, sky at 2x | PASS |
| orientation-playback | FAIL at 2x, PASS at 1x |
| earth-playback at 1x | FAIL, with output identical on SS-04A: the existing defect is confirmed |
| Sky | 100,000 rows, eight nonempty views, zero misses |
| Flight route, ruler, drag, zoom, refocus, pick, ID search, catalog record, play and pause | PASS, zero GL errors |

The only console error outside the failures is a missing favicon. Labels for all bodies, overview and Sources match the record
([text](browser/text.txt)). I viewed screenshots of the six planets, Jupiter at 2 h, the overview and the Venus inspector: tilts, rings and lighting look right.

Pending, not passed: owner visual review, physical devices, other browsers. Tested only in headless Chrome on this Mac.
The acquisition/check_sample.py catalog check was not run; it was not in this assignment.

## Evidence
[gates](gates.txt), [negative](negative.txt), [blood](blood.txt), [browser](browser/). Scripts: gates.py, sample.mjs, pages.mjs, app.mjs,
mercury.py; instrumented-playback.js is the scratch copy used for the diagnosis.
