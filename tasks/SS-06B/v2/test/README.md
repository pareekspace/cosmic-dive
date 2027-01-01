# SS-06B candidate v2: independent test
31 Dec 2026. Manifest `424f174aec2b2cc9dcb5d9921ab5f753590280bfc3ce9c187d4fae8d39183c6f`, equal to the README entry. 705 files match before and after (`hashes.txt`).

## Verdict: FAIL, on startup only
The assignment makes the startup fault a gate if v2 is worse than the baseline. With three browsers on the server AGENTS.md documents, it is.

| Server, load | v2 failed | baseline failed |
|---|---|---|
| Alone, Python | 0 of 40 | 0 of 40 |
| Alone, WEBrick on 8765 | 0 of 40 | not run |
| Three browsers, WEBrick on 8765 | 0 of 120 | not run |
| Three browsers, Python, first runs | 10 of 120 | 4 of 240 |
| Three browsers, Python, balanced order, fresh servers | 19 of 360 | 8 of 360 |

- Balanced runs: one-sided Fisher p = 0.024. All Python runs with three browsers: 29 of 480 against 12 of 600, p = 0.0005. Loads that run together are not independent, so the true p values are larger.
- Failed requests show ERR_CONNECTION_RESET or ERR_SOCKET_NOT_CONNECTED, for maps and for catalog files. The images themselves are not damaged.
- The user sees "The source image cannot be decoded." (sometimes "Failed to fetch"). The dock is built, but the first frame is never requested, so the page stays unusable until it is reloaded.
- `public/renderer.js:115` decodes with no retry; `public/explorer.js:506` waits for every map and `:507` starts drawing only after that. renderer.js is byte-identical to the baseline, so the weakness is old. Why v2 meets it more often is not established. Both start the catalog and all maps at once. v1 was not measured, so this may date from v1.

## Everything else passed
1. **verify-weeks**: 915 cases pass. 101 of 101 own faults fail (`mutants2.py`, `w1.txt`, `w2.txt`): stale after week 0, stale after week 6 and wrong value, for positions in all eight systems, rotation, light, trails, arcs, markers and text. Most stale-position faults are stopped first by the light check, because light is derived from the position.
   All 8 faults in the page itself fail (`mutants3.py`, `w3.txt`): a skipped body, marker or visit, a double count, and references that stand still. References equal withheld raw rows (`raw.txt`); trails and arcs use the page's own interpolation of the week files.
   The staleness guard compares with week 0 and the previous week only; other stale weeks are caught by the value comparison.
2. **Messages**: 32 checks pass (`messages.txt`): catalog ending before, during and after a clock error, a failed catalog, star search, missing star record, retry, Play, errors in turn.
   After the clock recovers, an older message that was waiting is shown, for example "Unavailable: dr4/info18.txt". That is the design.
3. **14 Feb and 29 Mar 2027, all four outer systems** (`shots/moonpick-*`, `shots/behind-*`): labels within 0.005 px, markers picked paused and while playing, markers hidden behind the planet with no disagreement and no pick through the disk.
   Screenshots: Saturn on 29 Mar and Earth on 27 Mar at full size, the rest as thumbnails. Night side, clouds and ring shadow look right. Seen by eye, not measured.
4. **Mandatory suite**: raw audit 316,673 checks; engine 23,109; rebuild 15 of 15 identical; Blood and both WASM; check_sample.py; all 16 pages at 2x; viewer, HTTP and day-one checks; route without GL errors; dock at three sizes.
   v1 faults repeated: 46 runs, same outcomes as in v1, including three that pass (`arrival-late` twice, `f5-trail-next` on the playback page).
   1x earth-playback FAILS with 252 layout failures; the baseline has 315 and none is new (`layout-1x.txt`). The page stops there, so its later checks ran only at 2x.
   Budgets alone: week 6.2 ms, seek 6.5 ms, sampling 0.025 ms (p95), frames 16.7 ms, startup at most 742 ms, heap 44 MB.

## My own errors, corrected
- A Chrome of mine was left open during the first budget run; the budgets above are from a repeat with none open.
- The first startup comparison used different server programs; the table keeps them apart.
- First Neptune run for 14 Feb had too few cases (camera too near); repeated from farther out. I also lowered the minimum number of picks in the script from 6 to 5.
- The first message script expected a catalog message that startup had already cleared.

## Not run
Owner visual review, physical devices and other browsers: pending. Startup under load on WEBrick or with v1 as the comparison.
