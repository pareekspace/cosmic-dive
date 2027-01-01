# SS-03 — Shared orientation engine: Earth, Moon and Mars
VERIFIED (technical) · owner authorized 2026-12-30 after approving SS-02 as technically complete.
Dependency: SS-02 v3 `b59bc592` ([record](../SS-02/README.md)), the regression baseline.
Lead: developer; researcher, tester and reviewer. At most two repair cycles.

**Objective:** drive Earth, Moon and Mars surface orientation from the shared TDB clock,
2026-12-29 to 30, using authoritative IAU/NAIF conventions.

**Baseline audit:** no body rotates. [renderer.js](../../public/renderer.js) maps textures from the
ICRF surface normal, with no pole tilt; `spin` is a constant UV offset (Earth .16, others 0).
Saturn has its own fixed pole (out of scope). Light, clouds and night lights share the surface UV.
sky.wasm exports positions and dot products only; there is no rotation or time function.

**Requirements** (ROADMAP SS-03)
- Time-dependent pole and prime meridian, stated frame, one shared implementation.
- Documented texture convention: longitude of the map's left edge, direction, poles, source.
- Surface rotation never changes orbital positions, trails, picking or camera.
- State model quality, observed or predicted Earth orientation status, and coverage. No extrapolation.
- Phobos and Deimos borrow the lunar texture and stay unrotated and labelled illustrative.

**Acceptance**
- Angular residuals against authoritative SPICE transforms at multiple withheld times, endpoints
  included; orthonormality, handedness, rotation direction and texture landmarks.
- Forward/backward scrub, pause/resume, orientation at epoch; positions bit-identical to SS-02.
- All six existing check pages pass unchanged. Layout: standard sizes only, as the owner asked
  ([list](../SS-02/v3/standard-sizes.md)).
- Owner visual approval and physical-device tests are recorded as pending, never passed.

**Allowed paths (provisional until the design is approved):** acquisition/ (new orientation script),
cache/ (new raw inputs), public/{renderer,explorer}.js, index.html, a new orientation module,
its data and check pages, science/ or explorer/ Blood plus sky.wasm (approved), guides, tasks/SS-03.
Excluded: other planets, longer coverage, SS-07 layout, Gaia, orbit data.

## Owner decisions · 2026-12-30, before implementation
1. Production source: Horizons body-fixed axes. Earth ITRF93, Moon mean-Earth (ME), Mars IAU 2015;
   offline quaternions on the 600 s grid, slerp in Blood/WASM ([research](research.md)).
2. Earth orientation is almost entirely predicted in this window (EOP 2026-12-29); accept and label it.
3. Texture convention is inferred from landmarks; accept and label it. Earth's .16 offset is removed.
4. SPICE is approved as an offline, test-only check: four NAIF files, spiceypy 8.4.0 and numpy, in
   ignored folders, hashes recorded, never shipped. The optional Konopliv 2026 file was not requested.
5. Horizons requests: serial, cached, generic product User-Agent, no personal contact details.

**Fixed tolerances (never loosen)**

| Gate | Earth | Moon | Mars |
|---|---|---|---|
| A. Withheld Horizons, 180 s, plus knots and endpoints | 0.01" | 0.01" | 0.01" |
| B. SPICE | 0.1" | 1" | 0.01" |
| C. Independent recomputation (coarse for the Moon) | 0.1" | 20" | 0.01" |
| E. Texture landmarks | 0.25 deg | 0.5 deg | 1 deg |

**Gate E landmark change, owner approved 2026-12-30 after v1, fixed before measuring the new features.**
Limits unchanged. Official positions: [USGS Gazetteer records](gazetteer/features.json).
- *Arsia Mons* is inconclusive and replaced: the official point (-8.26, 239.91 E) describes the whole
  470 km edifice, while the summit caldera was measured (0.55 to 1.0 deg away). Replacement: the first eligible crater in
  [this fixed order](gazetteer/mars-replacement-order.json): Ptolemaeus (-45.88, 202.4 E, 165.18 km), Lowell (-51.96, 278.5 E, 202.22 km), Mariner (-34.68, 195.76 E, 156.58 km), Dejnev (-25.14, 195.36 E, 152.09 km), Gusev (-14.53, 175.52 E, 158.12 km), and so on.
  Eligible means the rim is traceable around at least 270 deg on the local map, judged before the
  published point is drawn. Record every rejected candidate and why. Never reject one for its offset.
- *Ponta do Seixas* is inconclusive and replaced: the coast is too straight to fix its latitude (0.25 to 0.37 deg along it).
  Replacement: Cape Comorin (Kanyakumari), a sharp cape, southernmost mainland point at 8.078 N, 77.541 E
  (Maps of India 8 04 41 N, 77 32 28 E; other published values are within about 0.03 deg).
- Both old results stay in the record. If a replacement exceeds its limit, gate E fails.

Matrices: orthonormality and |det - 1| at most 1e-12. Positive spin about +Z.
Gates A to C show software agreement, not physical accuracy (section 6, row D of the research).

## Results · VERIFIED (technical), owner approved 2026-12-30

Candidate: [v3](v3/candidate.txt), 338 files, SHA-256
`1d0f71dab249946018360e0fe1f800cdb9fabdcbd5f2fefe2784a11a095ec410`. Both repair cycles were used.

| Version | Tester | Reviewer | Reason |
|---|---|---|---|
| v1 | [FAIL](v1/retest/report.md) | CHANGES_REQUIRED | Unreliable, circular landmark page; lost surface label; weak data check |
| v2 | [FAIL](v2/retest/report.md) | APPROVED | Page ignored edited fixture centres (D5); the reviewer missed it |
| v3 | [PASS](v3/retest/report.md) | APPROVED | D5 fixed; no defects found by the reviewer |

- Gates A to C and matrix limits pass. Gates A and C, the full regressions, the 63 standard-size layouts and the
  flight route ran on v1; a SPICE spot check, pixel comparison, Earth layouts and route were repeated on v2. Only the
  landmark page and two guides changed from v2 to v3, so those results carry over; they were not rerun on v3.
- Gate E passes on central values. Weak passes, because the page's uncertainty crosses the limit: Almadies
  0.23 +/- 0.09 of 0.25 deg; Tsiolkovskiy 0.37 +/- 0.32 of 0.5 deg (tester 0.25 +/- 0.12).
- Lowell replaced Arsia after Ptolemaeus was rejected (rim traced about 210 deg; tester 215 +/- 35). Ptolemaeus's offset
  was 0.03 deg, so the rejection did not improve the result. Lowell's rim is borderline: developer 280, reviewer 285,
  tester 270 +/- 30 against the 270 deg rule. Blind tracing by the developer cannot be verified.
- Known low-severity limitation: the page does not check the fixture's published positions or uncertainties
  against the Gazetteer. The shipped positions match the saved records.
- `acquisition/landmarks.rb` (macOS only) was added by the developer without being requested; the reviewer found it acceptable.
- Pending, not passed: owner visual approval, physical devices, other browsers and pixel densities.

Owner decision, 2026-12-30: approved as technically complete. Visual and device gates remain open.
SS-04A needs separate approval.
