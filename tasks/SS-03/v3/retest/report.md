# SS-03 v3 final retest (repair cycle 2 of 2): PASS

Candidate 1d0f71da...ec410: 338 files, 0 mismatches before and after. By manifest hash only ARCHITECTURE.md, EXPLORER.md and public/verify-orientation-playback.js differ from v2, so gates A, B, C, regressions, layout and route carry over from v1 and v2 and were not repeated.

## D5 fixed
Each edit was made alone in a scratch copy and run through the full page (`variants3.py`, `runv.html`, `variants.json`).

| Edit | Result |
|---|---|
| Tycho center +12 px; all six centers +40 px | caught |
| Lyot center 1 px; Copernicus center 0.1 px | caught |
| Lowell, one outline point 2 px; Olympus outline 3 px | caught |
| Tsiolkovskiy, one picture sample +30 levels; Lyot picture replaced by Lowell's | caught |
| Tycho radius +0.05 deg; Lowell map hash; Lowell removed | caught |
| Tycho published longitude +1.36 deg | caught by the limit (0.84 deg) |
| **Tycho published longitude +0.3 deg** | **not caught**: PASS, offset falls 0.15 to 0.09 |
| **All six uncertainties set to 0.01** | **not caught**: PASS |
| **Tycho outline +1 px, script rerun** | **not caught**: PASS at 0.26 deg (disclosed; a self-consistent remeasurement) |

Setting all six published positions to the measured centers failed, but only because Lowell's latitude change disturbed the outline arithmetic. The page does not check positions against the Gazetteer.
All six shipped positions match a record in tasks/SS-03/gazetteer/ exactly (`published.txt`; Lowell from mars-replacement-order.json, since features.json has no Lowell).

## Picture bound, 15 of 765 (`bound.js`, `bound.json`; the page's own code and this browser's decoder)
| Feature | Shipped | 1 px shift, weakest of 8 directions | Smallest rejected shift, px (range over directions) |
|---|---|---|---|
| Tycho | 5.1 | 132 | 0.08-0.09 |
| Copernicus | 4.3 | 77 | 0.12-0.18 |
| Tsiolkovskiy | 5.6 | 126 | 0.07-0.10 |
| Olympus Mons | 4.4 | 38.9 | 0.27-0.38 |
| Lyot | 4.6 | 62 | 0.14-0.20 |
| Lowell | 3.8 | 50 | 0.17-0.22 |

The bound is 2.7 times the worst shipped value and 2.6 times below the weakest 1 px shift. Any shift of 0.38 px (0.07 deg) or more was rejected in the 8 directions tried, small against the 0.5 and 1 deg limits. The separation is wide enough. The old bound of 6 left almost no room above 5.6. One altered sample is noticed from 16-19 levels. Other browsers' decoders were not tested. Center edits are caught from 0.001-0.007 px.

## Pages and maps
- Orientation playback 5 of 5 in fresh tabs, 9-10 s. Offsets unchanged from v2: 0.10, 0.23, 0.06, 0.15, 0.18, 0.37, 0.22, 0.06, 0.38. The other seven verify pages pass.
- On screen: executed. The app reported the pane displayed and this tab shown, before and after. Nothing touched the page for 40 s; it passed in 9 s, at 61 frames per second afterwards. I cannot tell whether another window covered the app.
- Displaced maps, 2 deg east, west, north, south, with hashes updated: all fail at the fixture check. Earth only, same four: all fail at the capes. Moon and Mars 2 deg east with the fixture regenerated to match: 6 of 6 landmarks fail. Swapped maps fail, with and without updated hashes.

## Remaining, no repair cycle left
- Low: published positions and uncertainties in the fixture are not checked by the page. Shipped positions are correct.
- Gate E is judged on central values. Uncertainty crosses the limit for Almadies (0.23 +/- 0.09 of 0.25) and Tsiolkovskiy (0.37 +/- 0.32 of 0.5). EXPLORER.md says so.

## Not executed
Physical devices and owner visual approval (PENDING); other browsers.
