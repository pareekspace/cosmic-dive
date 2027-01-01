# SS-03 v2 retest (repair cycle 1 of 2): FAIL

Candidate `tasks/SS-03/v2/candidate.txt`, SHA-256 28074fe1...c196b: 338 files, 0 mismatches before and after. Port 8765 served it.
Gate E itself passes. The FAIL is one required fooling test: an edited fixture centre is accepted.

## Defect D5: `center` in check-landmarks.json is never read
`verify-orientation-playback.js` `locate()` uses only `picture`, `step_deg` and the published position.
Reproduce: in a scratch copy add 12 px (2.1 deg of longitude) to Tycho's `center[0]`, or 40 px (7.0 deg) to all six, then open verify-orientation-playback.html.
Expected FAIL. Actual: PASS, with every offset unchanged. The page still calls these results "hand-measured center".
The picture position does carry the measurement: moving Tycho's outline 12 px and rerunning landmarks.rb gives 1.68 deg and FAIL.
So the shipped result is not wrong, but stored centre and tested picture can disagree unnoticed.

## Gate E (degrees; judged on the central value)
| Feature | Limit | Page | Tester | Uncertainty crosses the limit? |
|---|---|---|---|---|
| Cape Agulhas | 0.25 | 0.10 | 0.03-0.13 | no |
| Pointe des Almadies | 0.25 | 0.23 +/- 0.09 | 0.04-0.08 (8192 map), 0.04-0.22 (4096) | YES |
| Cape Comorin | 0.25 | 0.06 | 0.02-0.07 | no |
| Tycho | 0.5 | 0.15 +/- 0.09 | 0.18 +/- 0.07 | no |
| Copernicus | 0.5 | 0.18 +/- 0.19 | 0.15 +/- 0.10 | no |
| Tsiolkovskiy | 0.5 | 0.37 +/- 0.32 | 0.25 +/- 0.12 (v1: 0.36 +/- 0.15) | YES (page and v1) |
| Olympus Mons | 1 | 0.22 +/- 0.10 | 0.21 +/- 0.3 (v1; not remeasured) | no |
| Lyot | 1 | 0.06 +/- 0.16 | 0.17 +/- 0.12 | no |
| Lowell | 1 | 0.38 +/- 0.21 | 0.18 +/- 0.13 | no |
| Ptolemaeus (record only) | 1 | - | 0.03 +/- 0.10 | no |

Tester uncertainty is the scatter from refitting subsets of my points, not a full error budget.
Method: rim points read from unmarked crops with hidden random offsets (`blind_*`), fixed before the offsets or the fixture were opened.
Not fully blind: I had seen the official positions and the developer's Tsiolkovskiy figure.

## Ptolemaeus and Lowell
My rim estimates: Ptolemaeus 215 +/- 35 deg, Lowell 270 +/- 30 deg. The coordinator had told me the developer's 210 and 280, so these are not independent.
Rejecting Ptolemaeus follows the 270 deg rule. Lowell is borderline: my central value is exactly at the threshold.
The choice did not flatter the result: Ptolemaeus has the smaller offset (0.03 against 0.18).

## Fooling tests (Moon and Mars hashes updated in the fixture unless noted)
| Change | Result |
|---|---|
| all maps 2 deg west; 2 deg south | FAIL, 9 of 9 landmarks each |
| all maps 2 deg east; 2 deg north | FAIL; stopped at Almadies, "No land in crop" |
| Moon and Mars only, 2 deg east; 2 deg north | FAIL, 6 of 6 each |
| Moon and Mars maps swapped | FAIL, 6 of 6 |
| 2 deg east, and swapped, hashes not updated | FAIL on the map hash |
| Tycho outline +12 px, script rerun | FAIL, 1.68 deg |
| fixture `center` edited (one; all six) | **PASS: not detected (D5)** |

These results were read from the page in the browser; only the variant builder is saved (`variants.py`; e2mm and n2mm are e2 and n2 with the original Earth map).

## Other checks
- Verify pages: 8 of 8 PASS. Orientation playback 8 of 8 in fresh foreground tabs, 9-10 s each (v1: 1 pass, 5 of 5 later fails).
- Stall: with nothing touching the tab for 45-100 s, playback passed 3 of 3; verify-playback passed once in v2 and once in the pre-SS-03 copy. No stall seen. The app's Browser pane could not be shown, though pages reported visibilityState "visible"; a tab really on screen was not tested.
- D3: imagery called illustrative for Earth, Moon and Mars: fixed.
- D4: 17 of 17 swapped, reversed, conjugated or frozen grids and 37 of 37 invalid inputs rejected. Shipped grid accepted, 172,801 times sampled over the full window. Live faults: 7 of 7 stop with a message; control starts.
- SPICE through the new sampler, max arcsec: Earth 0.0018, Moon 0.000011, Mars 0.0000042.
- v1 against v2: 18 frames (6 bodies), 0 differing pixels, all sphere uniforms, trails, labels and clocks identical.
- Route PASS. 21 of 21 standard sizes for Earth OK and same as v1. GL 0, no page errors.
- orientation.json, check-orientation.json, sky.wasm, renderer.js, Blood and orbit data hash-identical to v1.
- landmarks.rb rerun in a scratch copy: byte-identical fixture.
- Owner screenshots not refreshed: no visible change.

## Not executed
Physical devices and owner visual approval (PENDING); a tab really on screen; gate C and Blood rebuild (as instructed).
