# SS-04B — All remaining planet orientations
Status: ACCEPTED by Amit on 2026-12-31, visual and device gates open (v2, one repair cycle used) · owner authorized 2026-12-31. At most two repair cycles.
Dependency: SS-04A v1 `d4c34680` ([record](../SS-04A/README.md)), the regression baseline.
Lead: developer; independent tester and reviewer.

**Objective:** Mercury, Venus, Jupiter, Saturn, Uranus and Neptune turn on the shared TDB clock through the
existing SS-03 engine: one Blood slerp, one sampler, one grid (145 knots, 600 s, 2026-12-29 to 30 TDB).

**Allowed paths:** acquisition/orientation.rb, new cache/jpl/orientation-{199,299,599,699,799,899}-*.json,
public/{orientation.json,check-orientation.json,orientation.js,explorer.js,index.html}, public/verify-orientation*,
public/verify-planets-playback.js (only where it asserts the old fixed-map wording), landmark fixture and script,
EXPLORER.md, ARCHITECTURE.md, tasks/SS-04B/.
**Excluded:** positions, trails, camera, Gaia, Blood science, new dates, moons, controls. Existing Earth, Moon and Mars
raw responses, tracks and limits must stay byte-identical or unchanged.

## Science
- Source: Horizons API 1.2 body-fixed +X, +Y (90 E), +Z axes, geometric ICRF, as in [SS-03 research](../SS-03/research.md).
  Probe of 2026-12-31: Horizons is west-positive for 199, 599, 699, 899 (enter 90 E as -90) and
  east-positive for 299, 799. The independently queried Y = Z x X check must still catch a wrong sign.
- +Z is the IAU north pole. Spin about it is negative for Venus and Uranus and positive for the others.
- Expected rates (deg/day, cached pck00011): 199 6.1385108, 299 -1.4813688, 599 870.5360000,
  699 810.7939024, 799 -501.1600928, 899 541.1397757 plus its nutation term. Plausibility checks only.
- Labels: Mercury IAU model. Venus: solid-body rotation, but the map shows atmosphere, so it is illustrative.
  Jupiter, Saturn, Uranus, Neptune: adopted IAU rotation convention, not a solid surface or cloud motion;
  map longitude is illustrative. Owner accepted these labels 2026-12-31.
- Saturn's rings and latitude mapping already use its IAU pole; map and rings must stay aligned.

## Fixed limits (never loosen)
| Gate | Limit, each planet |
|---|---|
| A. Withheld Horizons at 180 s (432), 49 shared knots, both endpoints | 0.01" |
| B. SPICE with cached pck00011, same epochs | 0.01" |
| C. Independent recomputation from published IAU terms | 0.01" |
| D. Orthonormality and abs(det - 1) | 1e-12 |
| E. Mercury map landmarks (its map shows a real surface) | 1 deg |

Gate E features, fixed before measuring, using USGS Gazetteer positions: the first two in the order
Kuiper, Debussy, Hokusai, Degas, Tolstoj whose rim or centre can be identified on the local map before the published
point is drawn. Record every rejection and its reason; never reject for offset. No longitude gate for the other five.
If gate B fails because the two sources use different IAU models, stop and report; do not change the limit.

## Acceptance
- [ ] Earth, Moon, Mars results unchanged; positions bit-identical to SS-04A.
- [ ] Malformed, missing, swapped or time-reversed tracks rejected per body; no extrapolation or fallback.
- [ ] Forward/backward scrub, pause/resume, epoch orientation, spin direction, tilted poles, texture seam.
- [ ] Inspector, overview and Sources text state each body's actual model and labels.
- [ ] Full suite on the final candidate: Blood tests, verify-{planets,planets-playback,earth,earth-playback,
  orientation,orientation-playback,playback,mars,sun,sky}.html, flight route, zero GL errors, screenshots.
- [ ] Owner visual, physical-device and other-browser gates recorded as pending, never passed.

## Candidate v1
[Manifest](v1/candidate.txt), 408 files, SHA-256 `4c47cb887e80347322750436461414103307761f5be2e7631c52a871b0a2237a`.
Reproduce with `ruby --disable-gems tasks/SS-04B/candidate.rb`.
Developer notes for review: Kuiper rejected before measuring (no identifiable rim or center); Debussy and Hokusai used.
The published coordinates of both were displayed by a search before tracing, so tracing was not fully blind.
The Mercury displaced-map self-check uses 2.6 deg because 2 deg barely failed for Hokusai.
Layout page: run at 2x pixel density. At 1x it fails identically on SS-04A (existing defect, moved to SS-07).

**v1 verdicts, 2026-12-31:** tester [FAIL](v1/test/README.md), reviewer [preliminary APPROVED](v1/review.md).
Numerical gates, rebuild, landmarks, other pages, Blood tests and flight route passed. The check page
verify-orientation-playback.html fails at 2x density: Saturn's ring crosses a map-edge crop, and the edge self-check
does not detect Uranus. No visible product fault was found. Limits unchanged; v2 to follow.

## Candidate v2 (repair cycle 1)
[Manifest](v2/candidate.txt), 408 files, SHA-256 `206b518e3923e6329a15e1ed8431439818206e20a5720a635c74c542bdc541f4`.
Test page, disclosure text and page runner only; viewer, renderer and orientation data unchanged from v1.
Causes: Saturn's ring covered a crop; Uranus's map edge lay between 2x2 GPU pixel blocks, so the self-check drew no line.
Beyond the assigned repair: more crop latitudes, contrast ordering, and 8-bit rounding in the expected brightness.

**v2 verdicts, 2026-12-31:** tester [PASS](v2/test/README.md), reviewer [APPROVED](v2/review.md), full mandatory suite on v2.
Six new planets: at most 0.000015" from Horizons, SPICE and the IAU terms (limit 0.01"), software agreement only.
Mercury landmarks by the tester's own reading 0.12 and 0.15 deg (limit 1).
Limitations, accepted by the reviewer:
- The map-edge test misses an edge *brighter* than the map on Jupiter, and on Saturn at 1x, where its crops are saturated
  white. It detects the fault it targets on all six planets; the tester saw no such edge in the viewer.
- A 1% error in the Moon's rotation rate is accepted by an older tolerance, unchanged here.
- Landmark tracing was not fully blind.
Not run: check_sample.py (no Gaia file changed); 1x layout page on v2 (known failure, confirmed on v1, in SS-07).
Owner visual review, physical devices and other browsers remain pending.
