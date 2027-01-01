# SS-06B — Extended data coverage and time engine
Status: ACCEPTED BY OWNER with a known defect (v3) · owner authorized 2026-12-31. Requirements revised after [review](requirements-review.md).
Dependencies: SS-05C v1 `0f4a70f3` (tester PASS, reviewer APPROVED; the baseline), approved [SS-06A design](../SS-06A/README.md).
At most two repair cycles.

## Scope
- 13 weekly binary files, 29 Dec 2026 to 30 Mar 2027 00:00 TDB, and a manifest: per body source, solution, frame, step,
  interpolation, limits, expected pole and rate, and SHA-256 per file. Steps from [research section 3](../SS-06A/research.md);
  Mimas stays at 600 s, Tethys and Miranda rotation at 1800 s or less.
- One deterministic TDB clock over the whole span. Previous, current and next week in memory (at most 4 MB), nothing else.
- Date selection and reset to now in the engine, with a minimal control. Final controls, speed and filters are SS-07.
- Outside coverage, or with a missing or corrupt file: say so and stop. Never extrapolate or silently hold a stale position.
- Phobos, Deimos and Nereid stay unrotated and labelled.
Excluded: a full year (later owner decision), renderer, explorer.css and Gaia changes, SS-07 controls, network use at run time.

## Definitions
- **Ownership:** a week owns its first instant, not its last. The last week also owns 30 Mar 2027 00:00:00 TDB.
- **Opening date:** 29 Dec 2026 00:00 TDB, as now. Opening at the current time is an owner question for SS-07.
- **Trails and arcs:** the TDB calendar day that holds the current time (the last instant belongs to 29 Mar). They never cross
  a week and equal today's on 29 Dec. Switch distances are fixed: Jupiter 5, Saturn 9, Uranus 2, Neptune 5 million km.
- **UTC:** TDB-UTC taken from Horizons (observer quantity 30), stored raw with its hash, for the start, end and one date a month;
  expected near 69.18 s. No other download. Neglected periodic term (under 2 ms) stated. Displayed as "assumes no new leap second".
  Coverage therefore starts late on 28 Dec and ends late on 29 Mar in UTC.
- **Earth label:** from 26 Mar 2027 00:00 UTC, the last date in the Horizons header (`PREDICTS-> 2027-MAR-26`): "Earth orientation:
  long-range estimate, lower accuracy (about 2 arcseconds, 60 m)". Before it: predicted, about 1 arcsecond. All Earth and Moon
  responses must name one EOP file; if JPL changes it midway, stop and report.
- **Trust:** the manifest's SHA-256 is pinned in the code, and each file's in the manifest. `crypto.subtle` is missing on plain-HTTP
  LAN addresses, so use a JS SHA-256 there, tested against published vectors and `crypto.subtle`. Never skip the check.

## First, before new data (each must be shown to fail on its fault, count its cases and fail on zero)
1. Displayed moon radius compared with the data.
2. GPU light direction on moons compared with the Sun's direction.
3. verify-satellites-playback.js:95 must catch a marker wrongly shown behind its planet in all four systems.
4. Expected poles follow the date for Mimas, Tethys and Miranda, computed separately from the kernel, with today's margins.
   A neighbouring week's rotation of Mimas must be refused.
5. Replace every one-day assumption in [the SS-05C review, section 7](../SS-05C/v1/review.md).

## Acceptance (limits fixed now)
- **Position, velocity, orientation:** limits unchanged from SS-02, SS-03, SS-04A (including RMS) and SS-04B, SS-05, over all
  13 weeks. Velocity is gated only where a limit exists; for Mars, Phobos, Deimos and the 18 outer moons it is reported.
- **Withheld positions:** a separate 439-minute Horizons request per body (299 rows, about 269 off a 600 s knot), both exact ends,
  and a seeded random subset reported separately. The 21 moons also directly from the Sun.
- **Withheld orientation:** Horizons +X and +Z at no fewer than 24 non-knot epochs per rotating body, spread over all 13 weeks;
  +Y once per system. This is the independent check, since SPICE is the source. Earth also against the cached ITRF93 kernel
  at 0.1" up to 27 Mar 2027 00:00 TDB; the last three days have only a same-source check, and say so.
- **Edges:** both ends, all 12 seams from both sides (position, velocity, orientation, quaternion sign), one step outside each end,
  32 seeded seeks equal to direct loads, eviction and return bit-identical.
- **Faults refused, with the manifest unchanged:** missing, truncated, one flipped bit, another week's file, self-consistently
  reversed orbit, a 1% Moon rate error. Also an altered manifest and a wrong solution in it.
- **Races:** a newer seek cancels an older one; playback waits visibly for a week that is not loaded; retry after failure; failure of the
  next week while the current one plays.
- **UTC:** both ends, a day boundary, the round trip, and dates outside coverage. Reset to now on 31 Dec 2026, and disabled with a
  reason outside coverage (injected clock).
- **Existing checks:** pages test the new engine, not old one-day files left in place. Knots kept at longer steps are bit-identical to
  before; other times stay within the limits. No assertion weaker.
- **Budgets,** Chrome on this Mac, local server, cold cache, at least 50 samples each: week load p95 50 ms, uncached seek p95 150 ms,
  sampling p95 0.5 ms per frame; startup ephemeris 1.5 MB, weekly file 1.3 MB. Record frame times across a seam. Report misses.
- Entire mandatory suite on the final candidate. Visual, device and other-browser gates stay pending for the owner.
- JPL: about 139 requests, part of the approved design. Strictly serial, spaced, cached, stop on error; contact only through
  HORIZONS_CONTACT, never written anywhere.

## Progress note
Work stopped at about 03:36 IST on 2026-12-31 (usage limit). The goal's eight-hour limit passed at 08:11 with SS-06B unfinished.
The owner then approved continuing SS-06B. 144 new JPL responses were saved before the stop; the 178 earlier ones are unchanged.
Later on 2026-12-31 the owner extended this: continue through SS-09 once SS-06B passes. The goal's other stop conditions still apply.

## Candidate v1
[Manifest](v1/candidate.txt), 703 files, SHA-256 `a771df429a9dc46ba565205d19629ecd098837355bc4c5003537b6ac6e74fb8c`.
Reproduce with `ruby --disable-gems tasks/SS-06B/candidate.rb`. [Developer notes](developer-notes.md).
145 JPL requests (one repeated by mistake), 144 responses.

**v1 verdicts, 2026-12-31:** tester [PASS](v1/test/README.md), reviewer [CHANGES_REQUIRED](v1/review.md). No wrong data or engine fault.
Repair cycle 1 of 2: viewer pages must test every body, rotation, light, trail and arc after week 0; a standing "No data" message
must survive the Gaia catalog finishing; stale comment in satellites.py. Limits unchanged.

## Candidate v2 (repair cycle 1)
[Manifest](v2/candidate.txt), 705 files, SHA-256 `424f174aec2b2cc9dcb5d9921ab5f753590280bfc3ce9c187d4fae8d39183c6f`. Weekly files and data manifest unchanged from v1.
New verify-weeks page (915 cases, 29 bodies, weeks 0, 6 and 12, by seek and playback); only the clock can clear its own message.
Not checked in the viewer after week 0: moon labels, picking moving markers, markers hidden behind planets, shaded pixels.

**v2 verdicts, 2026-12-31:** tester [FAIL](v2/test/README.md), reviewer [APPROVED pending evidence](v2/review.md).
All data, engine, message and viewer checks passed. Failure: startup under load. With three browsers and Python's http.server, v2 failed
to start in 19 of 360 loads and the baseline in 8 of 360; alone, and on WEBrick, never. One dropped connection stops the viewer.
Likely cause (not proven): the server's queue of five connections; v2 also requests more files. The single-try loading is older than SS-06B.

## Repair cycle 2 of 2 (last)
- Every file the viewer fetches at startup or later (maps, Gaia points, WASM, horizons.json, data manifest, weeks) survives a dropped
  connection: at most 3 retries with short increasing waits, cancelled with the seek that asked. HTTP errors such as 404 and hash
  mismatches are never retried or hidden. `renderer.js` may change for this only; pixels given to the GPU stay identical.
- If a file still fails: a message in plain words that names it and says to reload. Also when a script module fails to load.
- Fixed gate: three browsers, a fresh Python http.server, balanced against the baseline: 0 failed starts in 360 loads, and none alone in 80.
  Faults injected for each kind of file: one, two and three drops recover; a permanent failure gives the message.

## Candidate v3 (repair cycle 2, the last)
[Manifest](v3/candidate.txt), 708 files, SHA-256 `34f2173e6b9ac8aac50a08e0b228f1e30ec13eda10da88a718f40a6cb3bc36ac`. Weekly files and data manifest unchanged from v1.
Retry of dropped connections for every viewer file; page reload, at most three times, for a lost script or style.
Known unprotected: a stalled (not dropped) connection; loss of index.html; atlas, coverage and benchmark pages.
The owner asked to finish SS-06B as fast as possible; SS-07 waits for the owner's word.

**Owner decision during v3 testing, 2026-12-31:** test only what changed since v2; skip the rest of the full suite on v3.
The full suite last ran on v2 (its only failure was startup under load). Parts not run on v3 are to be listed with the verdict,
and v3 must not be described as having passed the full suite.

**v3 verdicts, 2026-12-31:** tester [FAIL](v3/test/README.md), changed parts only; reviewer [APPROVED pending evidence](v3/review.md).
Defect, found by both: with sessionStorage readable but not writable (for example full) and a script or style that keeps failing,
index.html:7,14 reloads without end (56 loads in 15 s) and shows no message. The reviewer did not consider it blocking.
Passed: startup 0 of 360 failed under load (54 loads lost a connection; baseline 9 of 360), 0 of 80 alone; injected drops, 404s, wrong
hashes, clock messages, map pixels, verify-loading, verify-clock, short viewer run; before the scope change raw audit, rebuild, engine,
Blood, check_sample.
Not run on v3: budgets, the other 14 verify pages, 1x layout, flight route, dock, planted faults, viewer/HTTP/label/picking/
hidden-marker/day-one scripts; owner visual, device and other-browser checks.

**Owner decision, 2026-12-31: accepted as is.** The tester's verdict stays FAIL for the endless-reload defect, which is fixed first in SS-07.
The checks listed as not run on v3 are still owed and run in SS-07 and SS-08. Not a visual, device or other-browser approval.
