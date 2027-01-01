# SS-05C v1 — independent review
Candidate `0f4a70f3c01ff4163879aa499d5e12c94c16b531a4a09b86897bdb7907bd6d97`, all 532 hashes verified.
**Verdict: APPROVED, pending tester evidence.** No blocking defect.

## 1. The three gaps are closed
Each fault was put in a scratch copy, at 2x density. The unchanged candidate passes both satellite pages.

| Fault | Result |
|---|---|
| Reference axes removed | Both pages FAIL, "lacks axes, or has invented ones" |
| Io's marker hidden after 50,000 s | FAIL, "Io marker/trail 108" |
| Markers shown behind their planet | FAIL, "Io marker/trail 0" |
| Titan's label moved 300 px | FAIL, "no label beside its marker" |
| Nereid's position frozen | FAIL, "Nereid marker/trail 36" |
| One trail scaled by 1% | FAIL, "Europa marker/trail 0" |

**Two more checks are missing, both inherited from SS-05A, not new:**
- Medium: verify-satellites-playback.js never compares a moon's displayed radius. With every satellite radius doubled the page passes.
  The candidate is right: explorer.js still uses the cube root of the product of the kernel's axes, and I checked the axes.
  Remedy: compare the radius fact with that value from the data.
- Low: with the sunlight on the outer moons reversed the page passes. Remedy: check the `light` value on the GPU against the Sun's direction.

Close both at the start of SS-06B, which rewrites this data path.

## 2. Changed assertions
All at least as strict as before.
- Marker width within 0.01 px of 14: a hidden marker has width 0, so nothing new passes.
- Motion now starts when the marker shows, must still show 600 s later, and keeps the 0.02 px limit, for Nereid as well. Before, it could read old
  coordinates of a hidden marker.
- Camera turns for Uranus repeat every check from the new side. Each moon must have had its label and marker tested.
- The 156 px label steps equal the explorer's list, and a skipped step needs a reason. No exemption goes beyond the explorer's rules.
- Fault tests now demand a real change and the viewer's own message.
- verify-planets-playback.js: 13 zoom steps for Neptune, because its arc now starts at 5 million km. The assertion is unchanged.

## 3. Science
Offline rebuild without a contact: all eight files and the texture byte-identical. Every raw header names ura184_merged or nep098_merged
for moon, planet and Sun. Own check, maxima over all 3 and 5 minute rows:

| Moon | From planet, mm | Limit | From Sun, mm | Limit | Axes, arcsec (limit 0.01) |
|---|---:|---:|---:|---:|---:|
| Miranda | 310.7 | 620 | 311.7 | 628 | 0.0004 |
| Ariel | 44.7 | 89.7 | 45.7 | 97.7 | 0.000002 |
| Umbriel | 8.36 | 17.5 | 9.30 | 25.5 | 0.000001 |
| Titania | 0.71 | 10 | 1.86 | 18 | 0.0000005 |
| Oberon | 0.17 | 10 | 2.01 | 18 | 0.0000005 |
| Triton | 2.81 | 10 | 4.61 | 20 | 0.000013 |
| Nereid | 0.006 | 10 | 2.86 | 20 | none |

- Poles and rates match the kernel on this date, with negative spins for all six. Each spin axis agrees with the orbit's direction,
  and +X faces the planet within 3 degrees.
- Nereid: a conic from the start state gives 1.402 to 9.632 million km, which agrees with the documented 1.40 to 9.63. The bounds are sound.
  I read the 8,761 hourly SS-06A rows: 1.401 to 9.628. They are only in a scratch folder, not in the project cache.

## 4. Nereid
Unrotated in data, sampler, GPU and all texts. Four kinds of invented rotation are refused, and the real viewer refuses one too.

## 5. Self-consistent reversed orbit
Acceptable now as a documented limitation. It needs a deliberately rewritten file, and the check page tests the sense of motion against
separate references. No extra check here. SS-06B must verify each file's SHA-256 in the viewer and test this very fault.

## 6. Text
21 moons, the selection statement, rotation wording and arc distances (Jupiter 5, Saturn 9, Uranus 2, Neptune 5 million km) are correct.

## 7. For SS-06B: assumptions of one fixed 24 h grid
- mars.js: start epoch 2461403.5, 600 s step and 145 knots in two validators; exact one-day query addresses and raw file names; first state
  must equal the snapshot; `position` counts from the start of the array; `combine` uses one step and one duration for planet and moons.
- orientation.js: `COUNT`, `STEP`, start epoch and duration; sign continuity only inside one file, so week boundaries need a check;
  the neighbor test depends on the step; one predicted-EOP label for the whole span, while Earth changes on 26 March 2027.
- **orientation.js fixed poles will refuse correct data.** Over 13 weeks the kernel's pole leaves the 0.2 degree limit for Mimas from day 7.5
  (up to 2.5 degrees), Miranda from day 49.5 and Tethys from day 59. Expected poles must follow the date; do not just widen the limit.
  The Moon and Earth were not included in this calculation and need the same check.
- explorer.js and index.html: slider maximum, one duration for all, the "24 h" and "29 Dec" texts, trails and arcs built once from whole tracks,
  and `system.far`, which would change from week to week with Nereid's distance.
- Check pages: 290 trail numbers, 86,400 s, five fixed knots.

## Pending
Tester evidence for the full suite, dock at three sizes, flight route and GL errors. Owner visual, physical-device and
other-browser gates remain pending.

## Final evidence check, 2026-12-31
**Final verdict: APPROVED** on `0f4a70f3c01ff4163879aa499d5e12c94c16b531a4a09b86897bdb7907bd6d97` (532 hashes matched again).

- [Tester evidence](test/README.md) covers the mandatory suite and every acceptance item on v1. The figures I compared match the result files, and
  its results are dated after the manifest. The 1x layout failure, the 1% Moon rate error and check_sample.py (not run, not claimed) are stated openly.
- **Correction to section 1 above.** I listed "Markers shown behind their planet: FAIL" as closed. That holds only for Io, the one moon the
  page meets behind its planet. The tester showed that the same fault passes for Enceladus and Triton, and that no Uranus moon is behind the
  planet in those views. My single case did not support the general claim. Gap 2 is closed for hidden markers, not for wrongly shown ones.
- **Not blocking.** The product was checked directly for all four systems on this candidate: 303 moon epochs behind the planet, marker hidden each
  time, no disagreement. SS-05B had the same gap, so this is no regression.
- **Condition for SS-06B:** close it first, together with the radius and light gaps. The page must bring at least one moon of each system behind its
  planet, count such cases, fail when the count is zero, and fail on the fault for all four systems.

Owner visual review, physical devices and other browsers remain pending, not passed.
