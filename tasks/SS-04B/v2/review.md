# SS-04B v2 review (pending tester evidence)
Candidate `206b518e3923e6329a15e1ed8431439818206e20a5720a635c74c542bdc541f4`; all 408 file hashes match.
**Verdict: APPROVED, pending the tester's full suite on this exact tree.** No blocking defects.

The manifests differ from v1 in exactly the four stated files. Viewer, renderer, orientation data and limits are
unchanged, so the v1 findings on them still hold ([v1 review](../v1/review.md)). I ran no browser page. Margins quoted
below come from the developer's logs (three runs at each density) and need the tester's confirmation.

## (a) Ring geometry: correct
`ringCovers` (`verify-orientation-playback.js:210-225`) uses eye = -(basis x center), the renderer's `-c`. Its crossing
s = h/(h - n.pole) is the renderer's `tr` as a fraction of the distance to the surface; 0 < s < 1 matches `tr>0 && tr<enter`.
Pole and radii (1.15, 2.36) are parsed from renderer.js, which draws no ring shadow on the globe. The test covers 1.8 degrees
around a 1.5 degree crop. With no clear crop, `check(clear, ...)` stops the page with a named error.

## (b) Four placements: sound
Shifts of 0 or 1 device pixel on each axis put every neighboring pixel pair in one 2 x 2 block at least once, at any density.
The crop reads the shifted origin back from the GPU. Keeping the darkest and brightest residual can only
increase the measured line. The self-check detects all six bodies at 1x and 2x.

## (c) Unrequested changes: accepted, no relaxed limit
- Latitudes and contrast order: chosen from the map file, light and geometry, never from rendered brightness.
  The order favors places where the known fault is most visible, so it makes the test more sensitive.
- 8-bit rounding: applied only to the expected value, from the map file and known shade. It removes a known display error and
  cannot absorb an edge: unlit Mercury still reads about 79 with the fault, against 2.8 to 3.5 without.
- `SEAM` is still 8 and is applied the same way. As in v1, each body is checked at one latitude and time, not along the whole edge.

## (d) SEAM comment (`:291-295`): honest
It says the threshold is empirical and was set after the first measurements. Its margins match the logs: 2.8 and 3.5 (Mercury);
43.8 (Uranus, 1x) and 23.9 (Saturn, 2x).

## (e), (f) v1 findings and disclosure: resolved
EXPLORER.md and the fixture's rule now say tracing was not fully blind, and the threshold is disclosed. In the fixture only
the `mercury` text changed; all features are identical, and `landmarks.rb` reproduces the file byte for byte.

## Low, optional, no new candidate needed
`tasks/SS-04B/gazetteer/fetch.py:1-2` still describes only the intended blinding. The task record gives the facts.

Pending: tester suite; owner visual, physical-device and other-browser gates. The 1x earth-playback failure is a confirmed
existing SS-04A defect assigned to SS-07; it must stay reported, not counted as passed.

# Final verdict: APPROVED
Checked against the [tester's evidence](test/README.md), whose verdict is PASS. All 408 candidate hashes still match.

**Coverage.** Saved results exist and pass for all ten verify pages at 2x, orientation-playback three times at 1x and at 2x, Blood
tests (9 / 1 / 2) with identical WASM rebuilds, gates A to D, negative tests, offline rebuild, sky (100,000 rows, eight views,
zero misses), and the flight route with zero GL errors. I viewed the Saturn and Venus-inspector screenshots. Gate, landmark
and map-edge numbers that I sampled match the result files.

**Saturated crops (`public/verify-orientation-playback.js:253`): acceptable documented limitation, not blocking.** The page is a
regression test for the automatic-gradient fault, which it detects on all six planets at both densities. The tester's extra runs at
latitudes +45 and -45, which can show brighter lines, read at most 0.25 on the clean product for Jupiter and Saturn. This is direct evidence at
those crops, not along the whole edge. Whoever next changes this page should prefer unsaturated crops. Until then the page
alone does not exclude a brighter line on Jupiter, or on Saturn at 1x.

**check_sample.py: not required.** The record's suite does not list it, AGENTS.md ties it to catalog work, and every Gaia, catalog
and atlas file in the manifest equals SS-04A. It was not run and must not be reported as passed.

**Corrections to the tester's report (no candidate change, no rerun):**
1. Medium: rows left over from v1 follow the gates A to D table, including "orientation-playback | FAIL at 2x". They contradict the v2 results
   and should be removed. The 1x earth-playback failure should stay, marked as confirmed on v1 and not rerun.
2. Low: "bright lines of 20 levels read 15 to 20" should be 12.5 to 20 (`seam/alt2,-45.txt`, Saturn: 12.52). Still above 8.

**Open:** 1x earth-playback fails (existing SS-04A defect, SS-07). Owner visual, physical-device and other-browser gates are pending.
