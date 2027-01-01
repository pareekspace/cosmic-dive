# SS-06B developer notes
Developer's own results, 31 Dec 2026. Not an independent verdict. The tester and reviewer decide.

## Interrupted work, checked first
Every response was parsed again offline (no contact set, so nothing could be fetched): API signature, solutions, frame, units, every
epoch and row count. 144 responses, all complete. Nine use an Earth orientation file and name `eop.261229.p270327`: six Earth-axis tables, both
Moon-from-Earth tables and TDB-UTC. Horizons names no such file in Earth-from-Sun or Moon-axis tables; if one were named, another file would be refused.

Count, against about 139 planned: 1 TDB-UTC, 29 weekly tracks, 29 withheld, 21 moons from the Sun, 6 Earth axes (3 at 60 min, 3 at 439 min),
50 axes (+X and +Z of 25 bodies) and 8 +Y. My check first stopped wrongly at Earth from the Sun, so one was requested twice: 145 requests.
The 178 earlier responses are byte-identical. Cache grew by 58 MB.

## Files
- New: `acquisition/ephemeris.py`; `public/{ephemeris,time,sha256}.js`; `public/ephemeris/` (manifest 45,958 bytes, 13 files of 1,219,888 bytes);
  `public/check-ephemeris.json` (2.2 MB, tests only); `public/verify-tools.js`; pages `verify-ephemeris`, `verify-clock`, `verify-budget`.
- Changed: `public/{mars,orientation,explorer}.js`, `index.html`, all solar-system check pages, EXPLORER.md, ARCHITECTURE.md.
- Unchanged: Blood sources, both WASM files, renderer.js, explorer.css, Gaia files, one-day data and `check-*.json`.
- Manifest SHA-256 `5936577aad213aeee484cd17cdcf67a984fdf8727161c2b05784ec2a2668f566`; two builds gave the same bytes.
- **Fixtures only now:** `earth.json`, `mars.json`, `planets.json`, `orientation.json`, `satellites-*.json`. The viewer reads none of them.

## Accuracy over 13 weeks (`verify-ephemeris.html`)
Withheld vectors every 439 minutes: 299 rows per body, 8,671 in all, 8,026 off a knot. 6,279 more from the Sun. Worst error / limit per group:

| Group | Worst | mm (limit) |
|---|---|---|
| Mercury, Venus, Earth, Mars | 0.12, Mars | 0.120 (1) |
| Moon | 0.09 | 0.90 (10) |
| Phobos, Deimos | 0.48, Phobos | 9,584 (20,000) |
| Jupiter to Neptune | 0.29, Neptune | 2.86 (10) |
| Jupiter's moons | 0.50, Europa | 42.9 (85.1) |
| Saturn's moons | 0.51, Mimas | 2,594 (5,100) |
| Uranus's moons | 0.50, Umbriel | 8.78 (17.5) |
| Neptune's moons | 0.28, Triton | 2.81 (10) |

RMS limits (half) hold for the six planets that have them. Velocity, where limited: worst ratio 0.16, Moon (0.0016 of 0.01 mm/s). Without a limit: Phobos 49,
Mimas 13, Enceladus 3.4, Io 2.2 mm/s, the rest below 2.

Rotation against Horizons, at least 129 non-knot epochs per body: worst 0.0048" Mimas, 0.0036" Miranda, 0.0023" Tethys, 0.0006" Moon, 0.0005" Earth
(limit 0.01"). Earth against the ITRF93 kernel: 0.015" in 289 rows to 27 Mar (limit 0.1"). **27 to 30 Mar has only the same-source check.**

Edges: 12 seams, positions, velocities and quaternions (sign too) bit-identical from both sides, 312 rotations; both ends; 24 times just outside a week and
9 outside coverage refused; 34 seeks equal direct loads; eviction and return bit-identical. Knots kept from the first day are bit-identical for positions and Earth's rotation.
Other rotation changes its source from Horizons to SPICE, as decided: up to 3e-11 per quaternion component on planets, none on moons.

## "First" items, each shown to fail (edited copies of the viewer; the page must FAIL)
| Item | Cases | Faults, all caught |
|---|---|---|
| 1. Moon radius | 18 | stated 1% too large; drawn 1% too large, all moons and Nereid alone |
| 2. Light on moons | 18 | the planet's direction; start direction kept; reversed |
| 3. Marker behind planet | 124: Jupiter 35, Saturn 55, Uranus 15, Neptune 19 | shown through each of the four planets, and by a self-check at each case |
| 4. Dated poles | 24 | neighboring week of Mimas refused 24 of 24; wider margin; poles fixed at the first date refuse correct data |
| 5. One-day assumptions | review section 7 | all replaced |

Neighboring weeks of Tethys and Miranda pass the pole check (their poles move less than the margin in a week). Only the hash refuses them.

Fourteen more code faults were tried: week ownership, hash skipped, manifest hash skipped, no cancel, no eviction, slerp half a second late, UTC offset, Earth label late or stuck,
Now always on, yesterday's trails kept, hidden wait. All fail. "No eviction" passed at first; I added a week-by-week walk and it now fails.

## File faults and races
Refused with the manifest unchanged, by `crypto.subtle` and by the JS digest: missing, truncated, empty, longer, flipped bit, last bit, another week, reversed orbit of the Moon and of Io,
Moon turning 1% too fast. Also a flipped, truncated or wrong-solution manifest, and a wrong solution even when its digest is pinned. Only the hash catches a consistently reversed orbit or a flipped low bit.
Seven race cases, with files that arrive on command. In the viewer (38 cases, 44 since repair 1): dates, Now, seams, late, missing and damaged weeks, retry, label.

## Budgets (`verify-budget.html`, alone; headless Chrome 159, Apple M5, Metal, 1280x800 at 2x, local server, HTTP cache off)
| Budget | Samples | p95 | Max | Limit |
|---|---:|---:|---:|---|
| Week load, ms | 52 | 5.7 | 8.1 | p95 50 |
| Uncached seek, ms | 60 | 6.5 | 7.2 | p95 150 |
| Sampling a frame, ms | 5,000 | 0.1 | 0.2 | p95 0.5 |
| Startup ephemeris, bytes | 1 | | 1,265,846 | 1.5 MB |
| Weekly file, bytes | 13 | | 1,219,888 | 1.3 MB |
| Three weeks in memory, bytes | | | 3,659,664 | 4 MB |
| Explorer startup, ms | 5 | 489 | 489 | 3,000 |
| Frames across a seam at 600x: Earth, Jupiter, Saturn, ms | 599 each | 16.8 | 16.8 | p95 20, max 100 |
| JS heap, bytes | 1 | | 56 MB | 150 MB |

None missed. With the JS digest a week loads in 23 ms (p95).

## Changed assertions
- End of day 86,400 s now belongs to 30 Dec: trail, arc and marker checks use 86,399 s against the same last point; position checks still use 86,400 s.
- "+24:00:00" and Replay moved to the end of coverage, for every body that had them. Midnight must now be crossed without a pause.
- Slider clamp 86,400 became 86,399 (86,400 on 29 Mar only).
- "Knots equal source" applies to kept knots, exactly. Dropped knots became extra withheld rows under the same limits.
- Earth rotation knots are exact, others are held to 0.01" as before, since their source changed.
- Startup faults of the satellite page edit the weekly file, first with the hash (new message) and then with a trusted hash (the old refusals).
- Marker width in two pages: 14 within 0.01 px instead of exactly 14 (rounding of the browser at 1x), as in SS-05C.
- Position plausibility: 0.1% for all bodies as before; Phobos and Deimos, planets and the Moon never had this check. Phobos gets 0.2%, since the trapezoid rule itself is 0.16% off there.
- JPL query link: the 13-week query. Seeded, midpoint and 3-minute references and all numeric limits are unchanged.

## Final run on the candidate
All 14 other `verify-*.html` pages PASS at 2x, satellites and clock also at 1x. `verify-sky.html`: 100,000 rows, 8 views, 0 missed. Flight route Earth, Solar system, Nearby stars,
Proxima, Triton, Nereid, Earth: 0 page and GL errors. Dock reachable at 390x844, 1024x768, 1440x900. Blood tests 9, 1 and 2 passed; `check_sample.py` matches.
Over plain HTTP under another host name (no `crypto.subtle`) the viewer starts. Screenshots viewed at 29 Dec, 31 Dec, 14 Feb and 27 to 28 Mar, desktop and phone size.
Contact grep over the whole project, hidden files included: 0.

## Layout
Panel height unchanged and never wider. 2x: PASS. 1x: the baseline already fails 315 cases; now 252, all among those 315, none worse.

## Limitations
- Now is a button and a native date field in the old text line; small for touch. Final controls are SS-07. The message sits in the middle of the view, as Loading always did.
- A failed week is asked for again by Play or a new date, not by itself.
- Sampling times are at the 0.1 ms resolution of the browser's clock.
- Reference and data share the same JPL solutions and kernels: this tests software, not physical accuracy.
- `mars.js` keeps its name although it now samples every body.
- Not done: physical devices, other browsers, owner's visual review. `coverage_check.py` was not run, since it rewrites a Gaia report.

## Candidate of v1
`f3938ac405aef499ae691108ec705167fc77600b52ad1731113967d87a497a15` is the SHA-256 of the sorted `shasum -a 256` list of `public/`, `acquisition/` (without .DS_Store, .pyc), EXPLORER.md and ARCHITECTURE.md.

# Repair 1
Changed since v1: `public/explorer.js` (status line only), `public/verify-clock.js`, `acquisition/satellites.py` (header comment), EXPLORER.md (one sentence).
New: `public/verify-weeks.{html,js}`. The other 699 files of the v1 manifest are byte-identical, data and pin included.

## 1. Every body after the first week (`verify-weeks.html`, 915 cases)
It reads the uniforms the GPU gets, the SVG and the texts, at five visits: week 0; week 6 (9 to 12 Feb) and week 12 (23 to 27 Mar), each by a seek and
by playback at 600x across the seam before it. References are withheld rows of `check-ephemeris.json`, which the viewer never reads, at their own
instants without interpolation. Only whole trails and arcs come from the weekly files, by a decoder and cubic written in the page; one point of each day is also a withheld row, and every marker is compared with it.

| Category | Per visit | All | Limit | Worst / limit |
|---|---:|---:|---|---:|
| Position from the Sun, XYZ: GPU / text | 29 | 145 | 1e-6 of the distance / 0.12 km | 0.08 / 0.68 |
| Position from the planet, XYZ: GPU / text | 21 | 105 | 1e-5 of the distance / 0.12 km | 0.01 / 0.62 |
| Light, GPU | 29 | 145 | 1e-6 | 0.04 |
| Rotation, all three axes, GPU | 26 | 130 | 1e-6 | 0.05 |
| No rotation: Phobos, Deimos, Nereid | 3 | 15 | none sent | |
| Distance in the facts: planets, Moon | 9 | 45 | last digit | |
| Trails, 145 points each | 21 | 105 | 0.08 px and float32 | |
| Markers, against row and trail | 21 | 105 | the same | |
| Heliocentric arcs, 145 points each | 8 | 40 | the same | |
| Overview arcs / planet labels | 8 / 8 | 40 / 40 | the same / 0.01 px | |

Each visit must cover exactly the listed bodies, once each, and each total is required, so a skip or a zero fails. In weeks 6 and 12 every reference must
differ by more than 20 limits from **every** row of week 0 and of the week before; trails and arcs from day 0, the seven days before and yesterday. Least margins:
light 20.5 (Neptune moves slowly), GPU position 25.5, text 3,740, rotation 8,210, trails 2.2 px (Rhea after nine days, two turns; the limit there is 0.08 px), arcs 50 px.
Every body is opened by a click on its disk, so picking is covered too. The UTC line and the time in the details are checked at every visit.

## 2. Planted faults: 76, all caught
Edited copies of `explorer.js`, unchanged for the first week unless stated. "R" marks the reviewer's own.

| Category | Stale after week 0 | Wrong value |
|---|---|---|
| Position | Mercury, Venus, Earth, Moon (R), Mars system (R), Phobos, Deimos, Jupiter system, Jupiter's moons, Saturn, Uranus, Neptune, moons of Saturn, Uranus and Neptune (R, together and each), Iapetus, Nereid; planets with correct light; Titan stopped inside each week; Iapetus stopped only while playing | one part in a million, 13 bodies or systems |
| Light | all bodies (R); planets from the start (R); Neptune one update behind | Moon, Phobos, Deimos reversed (R); the planet's light on its moons |
| Rotation | all but the last instant (R); Earth; Mimas | turned by 2e-6 rad; invented for Nereid |
| Trails | all but Jupiter's (R); Jupiter; Moon; Mars; Saturn; Uranus; Neptune | 0.3% too large; yesterday's |
| Arcs | all planets (R); Venus; Earth; Neptune; overview | tomorrow's |
| Markers | all; Nereid | 1 px off; hidden |
| Texts, labels | distance from the Sun; Moon's distance; planet labels | distance 0.2% off; UTC line in TDB; details a minute off; label 1 px off |
| Status (`verify-clock.html`) | | v1's own line; catalog clears the clock; last message wins; fullscreen hint clears it; refused date lost; catalog message kept |

The 24 faults of v1 were planted again: all caught. In two of the 100 runs Chrome failed at startup ("The source image cannot be decoded"), which proves nothing; both were run again and caught.

## 3. Status line
Any loading event could overwrite or hide a clock message. Now `say()` keeps the clock's message apart from all others; it shows first and only the clock withdraws it.
Six new cases in `verify-clock.html`: catalog arriving during a failure (also with the fullscreen hint timing out), a refused date and a wait; a week arriving during a refused date;
catalog first, then the failure; catalog missing during a failure (its own message shows afterwards). A failed catalog's message now also survives the end of startup.

## Not checked by a page after week 0
- Labels of moons beside their markers (first day only; the same line of code places the planet labels checked here).
- Picking a moving marker (first day only) and hiding markers behind a planet (first day; the tester checked later dates).
- Shaded pixels: clouds, night side and Saturn's rings follow the light and rotation checked here, but no pixel is compared later.
- Not time dependent: scale, Gaia stars and their labels. The Sun's details state a snapshot of 29 Dec, by design.

## Final run
`verify-weeks` and `verify-clock` three times at 2x and once at 1x: PASS. The other 13 pages besides budgets once at 2x: PASS; `verify-sky.html` 100,000 rows, 8 views, 0 missed.
Budgets alone: none missed (week load p95 6.6 ms, seek 6.3, frames 16.8, startup 493 ms, heap 60 MB). Flight route and dock at three sizes: 0 page and GL errors.
Blood tests were not repeated, since no Blood source or WASM changed. Contact grep: 0.

## Candidate of repair 1
`749e71f372a4ac5449d670d6b306782ba47275887620c0d7c59904d1ea011992`: SHA-256 of the `shasum -a 256` list of the same files as for v1, in the order of their names (`LC_ALL=C`).

# Repair 2
**Cause, confirmed:** under three browsers the Python server resets connections, for maps, catalog parts and also scripts. Each file was asked for once.
Changed since v2: `public/{explorer,ephemeris,renderer,verify-clock}.js`, `index.html`, EXPLORER.md, ARCHITECTURE.md. New: `public/load.js`, `public/verify-loading.{html,js}`.
Data, manifest, explorer.css and WASM are byte-identical.

- `load.js` fetches every file of the explorer. A lost request or a broken body is tried again after 150, 500 and 1,500 ms; an HTTP error or wrong hash never; an abort ends the wait. The message names the file.
- Maps: fetch, blob, Image. Each is fetched once, and the dock shows the same blob, so the blobs of body maps are kept; the other four are revoked.
- `index.html`: a lost script or style reloads the page up to three times, then names the file (some browsers may only say "or a script it uses"). An early gate run failed on a lost `load.js`, which is why.
- While maps are late the page says "Loading Earth…"; before, it went blank once the catalog had arrived. Parallel requests are not limited.

**Tests:** `verify-loading.html`, 104 cases: map 11, Gaia part 9, WASM 9, horizons.json 9, manifest 10, first week 10, week in playback 10, superseded seek 7, star record 6, clock messages 3, scripts and style 5, pixels 15.
Changed assertions in `verify-clock.html`: the catalog's message now ends with the advice to reload; maps are among the allowed requests.
16 planted faults, all caught; "no sign of loading while a map is late" passed at first, so a case was added. The six status faults of repair 1 still fail.
Level 0 of all 15 map textures is identical between the real v2 renderer and this one (one-off comparison), and to a plain Image (in the page). Mipmaps, made from it by the GPU, were not compared.
With a server that really resets, cuts or refuses files, three drops recover and four give the message. Four resets of explorer.js or explorer.css also recovered; Chrome probably asked once more itself.

**Startup gate** (fresh Python servers, three browsers, balanced; started means a frame drawn, whole catalog, style and dock pictures, no message):

| Run | Candidate failed | Loads that lost a connection | base06b failed |
|---|---:|---:|---:|
| Full, viewer files as now | 0 of 360 | 90 | 8 of 360 |
| Repeat on the final files, stopped early on request | 0 of 60 | 17 | 3 of 117 |
| Alone | 0 of 80 | 0 | not run |

After the full gate only `verify-loading.js`, a test page that the explorer never loads, changed.

**Pages on the final files:** `verify-loading` and `verify-clock` three times at 2x and once at 1x; the other 14 besides budgets once at 2x: PASS. Route and dock at three sizes: 0 page and GL errors. Contact grep: 0.
**Budgets:** runs on battery (16%) are INVALID: Chrome drew even a blank page every 33.3 ms, and v2 missed the frame budget in the same way. Run again alone on AC power, 16% and charging, blank page 16.67 ms:
none missed; week 5.0 ms, seek 6.7, sampling 0.1, frames 16.8, startup 504 ms (p95), heap 48 MB. The tester measures again.

**Unprotected:** a connection that stays open but sends nothing: it waits for the browser's own limit, and a late catalog then shows no message. Loss of `index.html` itself. The separate atlas, coverage and benchmark pages.
**Not run:** Blood tests and `check_sample.py` (sources unchanged), the earlier position and trail faults, other browsers and devices.

## Candidate
`7899355ff680423a25562befd36f5151d263b8bb8293f1c54084be0439ead093`, made like that of repair 1.
