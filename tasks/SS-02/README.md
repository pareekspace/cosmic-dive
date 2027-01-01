# SS-02 — Earth and Moon orbit system
VERIFIED (technical) · owner authorized 2026-12-30 following accepted SS-01 technical baseline.
Developer lead. Scope: acquisition/earth.rb, cache/jpl/{399-10,301-399}-{3,5}m.json
and 301-10-3m.json, public/{earth,check-earth}.json, shared sampler mars.js,
explorer.js, index.html, explorer.css as needed, new Earth browser checks, relevant
guides and tasks/SS-02 evidence. No orientation, range extension, SS-07 or unrelated changes.
[Research and fixed numerical limits](research.md) adopted before interpolation in full.
Seed 20261229; 32 withheld rows per pair plus all direct samples. Include velocity errors.
Use cached raw Horizons; no new acquisition needed. Shared TDB clock, geocenter and
Moon translation, local and overview trails, accurate scale, labels, search Moon/301,
selection and moving focus, Earth-first navigation, bounded playback, invalid input checks.
Require Earth numerical/interaction checks and existing Mars, playback, direct Sun, sky
regressions unchanged (100k, eight populated, zero misses, GL 0); repeat SS-01 flight
route and visually inspect playback. Owner visuals and real-device checks stay pending.
Stop before SS-03.

## Outcome · 2026-12-30
Candidate v3: [manifest](v3/candidate.txt), 304 files, SHA-256
`b59bc59295991938b1c1df94e698d75f6ddfd99e6490ba96de54690434e7e290`.
Tester **PASS** ([report](v3/retest/report.md)). [Standard screen sizes](v3/standard-sizes.md): 63/63. Reviewer **APPROVED**, conditional on that PASS.
Codex built v1 and stopped at its usage limit before any verdict; Claude Code agents
did the repairs, testing and review. Both repair cycles were used.

| Candidate | Tester | Reviewer | Reason |
|---|---|---|---|
| [v1](v1/candidate.txt) `b3e0e431` | [FAIL](v1/retest/report.md) | APPROVED, conditional | Playback panel blocked zoom-out on phone-size windows |
| [v2](v2/candidate.txt) `286ea3db` | [FAIL](v2/retest/report.md) | CHANGES_REQUIRED | Repair broke windows under about 420 px high |
| v3 `b59bc592` | PASS | APPROVED, conditional | |

Withheld direct Horizons rows, 432 per pair, max/RMS mm: Earth/Sun 0.0913/0.0420 (limit 1),
Moon/Earth 0.0126/0.0071 (limit 10), Moon/Sun 0.1197/0.0439 (limit 10). Velocity max
0.00028 mm/s (limit 0.01). Same DE441 solution: interpolation agreement, not physical accuracy.
Mars, Phobos, Deimos and Gaia checks unchanged and passing.

**Pending, not passed:** owner visual approval; physical-device touch testing.

**Limitations and follow-ups**
- SS-07: Deimos marker and label overlap the playback panel ([v3 view](v3/retest/mars-playing-1024x768.jpg)).
- Proposed for SS-07: compact playback panel. In short windows it covers part of Earth and the Moon
  (41.5% at [667x375](v3/retest/earth-667x375.jpg)), and some buttons are blocked below 420 px high; no worse than v1.
  Earth is small in some portrait windows ([375x667](v3/retest/earth-375x667.jpg)). The ruler can run under "Solar system".
- A missing or invalid earth.json or mars.json stops the whole explorer with an error, stars included.
  Finite but wrong values are not detected at runtime.
- Older check pages import mars.js?v=4; use a fresh cache. Browser check pages need a visible tab.
- Fixed limits predate the results by the team's record only; file times cannot prove it.
- Not run: other browsers, pinch, sustained performance. Blood VM tests: 6/6 on v1; no Blood source changed since.

Owner decision: APPROVED as technically complete, 2026-12-30. Visual approval and
physical-device testing remain pending. SS-03 not authorized.
