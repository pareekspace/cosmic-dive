# Cosmic Dive handoff · 2026-12-31

**Working:** Earth → solar system → nearby stars → selected Gaia source.
[Run and test](AGENTS.md#run-and-test) · [Code map](ARCHITECTURE.md) ·
[Controls and credits](EXPLORER.md)

## Next tasks

- [UI-01](tasks/UI-01/README.md) v3 27f85e96, 2027-01-01, local only. Clean View starts with controls hidden. C or double-tap restores them, including scale and accuracy notes. Scene labels remain. [Automated checks](tasks/UI-01/v3/test/README.md) passed all 102 jobs and focused Chrome checks. Reviewer confirmed results. BLOCKED pending Safari, physical phone and owner walkthrough. No publication of UI-01.

- **Open visual and device gates, all tasks:** owner walkthrough, physical phone and Safari were never done; accepted as open at the
  Milestone 1 sign-off. [Checklist](tasks/SS-09/WALKTHROUGH.md).
- **SS-07, accepted by Amit as limitations, 2026-12-31:** slow connections could fail to start (fixed in SS-08); a click on a filtered moon's disk can select a star behind it; "no marker rings" shows while label dots remain;
  load.js kept its old cache tag (also fixed in SS-08).
- **[SS-08](tasks/SS-08/README.md):** v1 `fb561152` accepted by Amit with known limitations, 2026-12-31. Tester PASS, reviewer APPROVED; all limits met, 187 of 187 planted faults
  detected, starts at 5 Mbit/s in 29 s. Headless Chrome on one Mac only; limitations are in the record. SS-04B to SS-09 were authorized on 2026-12-31, in dependency order.
- **[SS-09](tasks/SS-09/README.md), milestone acceptance:** v1 `0b060563`: tester PASS, reviewer CHANGES_REQUIRED for documents and records. No critical defect.
  v2 `d78099ef` corrects the documents only, as Amit chose on 2027-01-01; tester PASS, reviewer APPROVED. Signed off by Amit, 2027-01-01. Small document gaps are in the record.
- **[FIX-01](tasks/FIX-01/README.md), speed selector and typed dates: v3 `eba2646f` accepted by Amit with known limitations, 2027-01-01.** It includes the rename below.
  Tester PASS on the whole suite, reviewer APPROVED; four minor findings and the open device checks are in the record. The signed-off SS-09 v2 can be rebuilt with `tasks/FIX-01/baseline/`.
- **Front-end rename, 2027-01-01, at Amit's request:** title, header, About panel and atlas coverage link now say Cosmic Dive, not Sidereal
  (`index.html`, `explorer.js`, `coverage.html` in `public/`; explorer.js cache tag controls6). Tested as part of FIX-01 v3.
  Header checked at 1280, 1024, 800 and 375 px. The project documents were renamed too; records in `tasks/` keep the old name.
- **GitHub Pages, prepared 2027-01-01, not published:** [workflow](.github/workflows/pages.yml), started by hand only; it uploads `public/`. The coverage page link is now relative,
  so it works below a subpath, and README.md has an introduction. These two files differ from FIX-01 v3. Test logs with local paths are left out of Git, so some links in `tasks/` have no target on GitHub.
  Open: publication approval, recheck of the JPL and SIMBAD terms, Safari, phone and walkthrough, repository, live address in the README.
- **Known application faults in SS-09 v2, not fixed by that decision:** after history back, if the browser did not keep the page, the speed selector can show
  ×86,400 while the clock runs at ×600, and the ring note can be wrong; typing a date applies each digit, so 29 March typed from 20 March becomes
  9 March, and a refused date still moves the clock. Some check pages import modules with old cache tags: reload without cache.
- **Limitations from SS-08 and SS-04B:** startup fails below about 75 kbit/s; a brighter map edge on Jupiter can go unseen by the checks.
- **Open test gaps:** small-moon steadiness is not measured in pixels; the SS-08 performance and stress runners have no planted faults.
  Keep a startup test under load.
- **Cosmetic, seen in the SS-07 test:** the search hint is cut off at 320, 360, 375 and 800 px; the title Enceladus is pale over bright Saturn at 1440x900.
  SS-09 test: the control bar covers the lower edge of Phobos and Deimos on arrival; on a phone the refusal message covers two tool buttons
  and the label Jupiter overlaps the title Moon.
- **Dataset:** [SS-06A](tasks/SS-06A/README.md) approved a first 13 weeks; a full year needs a later decision.
- **Landmark check page, low priority:** compare the fixture's published positions and
  uncertainties with the [Gazetteer records](tasks/SS-03/gazetteer/features.json); edits to them can go unnoticed.

1. Automate the manual flight route in [AGENTS.md](AGENTS.md). Check
   interrupted flights, close-focus picking, catalog ID, ruler units and
   WebGL errors. The projection test alone does not exercise these.
2. Measure frame times in a visible Chrome window: SS-08 measured headless Chrome only, by Amit's choice.
3. Expand named-star search with documented cross-identifications. Preserve
   Gaia IDs and measurements; do not insert stars absent from the sample.

## Completed and last verified

- **Milestone 1, dynamic solar system: VERIFIED, signed off by Amit Pareek with open checks and known limitations, 2027-01-01.**
  SS-09 v2 `d78099ef42dcddf5ac6f4174efa00a48e6d9ae66ed19cdf926c410b41bcede82`. [Record](tasks/SS-09/README.md) · [Test](tasks/SS-09/v1/test/README.md), [retest](tasks/SS-09/v2/test.md) ·
  [Review](tasks/SS-09/v2/review.md). Milestone 2 and publication are not authorized.

- **SS-08 performance and regression: accepted by Amit Pareek with known limitations, 2026-12-31.**
  v1 `fb5611521d7fffa17e0ae261460972aa11ad3bd97b417bc30a388953aae823a9`. [Record](tasks/SS-08/README.md) · [Test](tasks/SS-08/v1/test/README.md) · [Review](tasks/SS-08/v1/review.md).
  Walkthrough, phone and Safari stay open.
- **SS-07 controls, scale and layout: accepted by Amit Pareek as technically complete, with known limitations, 2026-12-31.**
  [Record](tasks/SS-07/README.md) · [test](tasks/SS-07/v3/test/README.md) · [review](tasks/SS-07/v3/review.md).
  Candidate v3 `f07a6cbe8d407b822a4dc233ed924892e96c6fb8ef223fa510afcf1bef79669c`, two repair cycles. Tester PASS on the full suite;
  reviewer CHANGES_REQUIRED for the 10 s loading limit, which Amit accepted as a limitation instead of a third repair.
  All 17 check pages, Earth playback at 1x, 360 starts under load and all budgets pass; 177 of 180 planted fault runs detected.
  Speeds, day steps, moon filters, true scale and trails leave physical values bit-identical in all 256 combinations.
  Visual, physical-device and Safari gates remain open.

- **SS-06B 13-week coverage and time engine: accepted by Amit Pareek with a known defect, 2026-12-31.**
  [Record](tasks/SS-06B/README.md) · [v3 test](tasks/SS-06B/v3/test/README.md) · [v3 review](tasks/SS-06B/v3/review.md) · [v2 full suite](tasks/SS-06B/v2/test/README.md).
  Candidate v3 `34f2173e6b9ac8aac50a08e0b228f1e30ec13eda10da88a718f40a6cb3bc36ac`, two repair cycles. Tester FAIL (endless reload, fixed in SS-07),
  reviewer found nothing blocking. At the owner's request only the changed parts were tested on v3; the full suite last ran on v2.
  29 Dec 2026 to 30 Mar 2027 TDB in 13 hashed weekly files; positions within about half their limits (v1 and v2 tests).
  Earth's rotation after 27 Mar has only a same-source check. Visual, physical-device and other-browser gates remain open.

- **SS-05C Uranus and Neptune satellites: accepted by Amit Pareek, 2026-12-31; visual and device gates open.**
  [Record](tasks/SS-05C/README.md) · [test](tasks/SS-05C/v1/test/README.md) · [review](tasks/SS-05C/v1/review.md).
  Candidate v1 `0f4a70f3c01ff4163879aa499d5e12c94c16b531a4a09b86897bdb7907bd6d97`: tester PASS, reviewer APPROVED,
  no repair cycle. Seven moons bring the total to 21; worst error 311 mm (Miranda, limit 620 mm), software agreement.
  Nereid has no IAU rotation model and stays unrotated. Visual, physical-device and other-browser gates remain open.

- **SS-05B Saturn satellites: accepted by Amit Pareek, 2026-12-31; visual and device gates open.**
  [Record](tasks/SS-05B/README.md) · [test](tasks/SS-05B/v2/test/README.md) · [review](tasks/SS-05B/v2/review.md).
  Candidate v2 `3830df20f41455cd99ecc9ca3ab28ced61174ae071c3510961e7e72667d4a4ce`: tester PASS, reviewer APPROVED,
  one repair cycle (a weakened label check). Seven moons share the clock; worst error 2.59 m (Mimas, limit 5.1 m),
  software agreement. Visual, physical-device and other-browser gates remain open.

- **SS-05A Jupiter satellites: accepted by Amit Pareek, 2026-12-31; visual and device gates open.**
  [Record](tasks/SS-05A/README.md) · [test](tasks/SS-05A/v1/test/README.md) · [review](tasks/SS-05A/v1/review.md).
  Candidate v1 `1eaf23ed67ae136a2773dea19729904728296919b833ce7930470bc0314a1906`: tester PASS, reviewer APPROVED,
  no repairs. Io, Europa, Ganymede and Callisto share the clock; worst error 420 mm (Io, limit 837 mm), software agreement.
  Plain surfaces are illustrative. Visual, physical-device and other-browser gates remain open.

- **SS-04B remaining planet orientations: accepted by Amit Pareek, 2026-12-31; visual and device gates open.**
  [Record](tasks/SS-04B/README.md) · [test](tasks/SS-04B/v2/test/README.md) · [review](tasks/SS-04B/v2/review.md).
  Candidate v2 `206b518e3923e6329a15e1ed8431439818206e20a5720a635c74c542bdc541f4`:
  tester PASS, reviewer APPROVED, one repair cycle. All eight planets and the Moon turn on the shared clock.
  New planets differ from Horizons and SPICE by at most 0.000015" (software agreement). Venus and giant-planet map
  longitudes are illustrative. Visual, physical-device and other-browser gates remain open.

- **SS-04A approved by Amit Pareek as technically complete, 2026-12-31.**
  [Record](tasks/SS-04A/README.md) · [v1 manifest](tasks/SS-04A/v1/candidate.txt) ·
  [tests and visuals](tasks/SS-04A/v1/test/README.md) · [statistics](tasks/SS-04A/v1/test/results.txt).
  Candidate `d4c3468051ab2fa3e2fade81f175a7309507220acb7c5c84cc33009770321816`:
  tester PASS, reviewer APPROVED. All eight planet centers share the 29–30 Dec 2026
  TDB clock. Each of the six new tracks passed 145 exact knots and 528 distinct
  withheld epochs. Worst position/velocity errors: 1.916 mm and 0.00551 mm/s
  (agreement with Horizons, not physical uncertainty). Eight browser regression
  pages and the flight route passed. Owner visual review, physical touch and
  other browsers remain pending.

- **SS-03 orientation engine approved by owner as technically complete, 2026-12-30.**
  [Record](tasks/SS-03/README.md) · [final test](tasks/SS-03/v3/retest/report.md) · [numerical tests](tasks/SS-03/v1/retest/report.md).
  Candidate v3 `1d0f71dab249946018360e0fe1f800cdb9fabdcbd5f2fefe2784a11a095ec410`:
  tester PASS, reviewer APPROVED, after two repair cycles. Maps of Earth (ITRF93), the Moon
  (mean Earth) and Mars (IAU 2015) turn on the shared clock. Maximum difference from SPICE:
  0.0018", 0.000011", 0.000004"; software agreement, not physical accuracy. Earth's orientation
  is predicted. Map alignment is inferred from nine landmarks, all inside 0.25/0.5/1 deg on central
  values; uncertainty crosses the limit for Almadies and Tsiolkovskiy, and Lowell's rim is borderline.
  Numerical, regression and layout checks ran on v1 and v2; runtime files are unchanged since v2.
  A missing or invalid orientation.json stopped the whole explorer (since SS-06B: the manifest or the first week). Visual, device and other-browser gates remain open.

- **SS-02 Earth and Moon approved by owner as technically complete, 2026-12-30.**
  [Record](tasks/SS-02/README.md) · [tests](tasks/SS-02/v3/retest/report.md) · [standard sizes](tasks/SS-02/v3/standard-sizes.md).
  Candidate v3 `b59bc59295991938b1c1df94e698d75f6ddfd99e6490ba96de54690434e7e290`:
  tester PASS, reviewer APPROVED, after two repair cycles. DE441 geocenter 399 and
  Moon 301 share the Mars clock. Max/RMS errors at 432 withheld times each (mm):
  Earth/Sun 0.0913/0.0420, Moon/Earth 0.0126/0.0071, Moon/Sun 0.1197/0.0439;
  interpolation agreement, not physical accuracy. Mars, Gaia and flight checks passed.
  Visual and device gates remain open. A missing or invalid earth.json or mars.json
  stopped the whole explorer with an error; finite wrong values were not detected. Since SS-06B it reads
  the manifest and weekly files instead, checked by hash.

- **SS-01 technical baseline accepted by owner, 2026-12-30.**
  [Audit, manifest and visuals](tasks/SS-01/README.md) · [tests](tasks/SS-01/tests.md).
  Candidate `810b89f53bd7634e88fc207a21f2da0cebe5cfe4605eb7761a19a1be1beee01b`:
  tester PASS, independent reviewer APPROVED. No dynamic Mars orientation.
  Owner accepted the technical record only; visual and device gates remain open.
  SS-02 authorized separately.

- **Agent Kit approved 2026-12-30.** [Workflow](AGENTS.md#multi-agent-development-workflow),
  [roadmap](ROADMAP.md), [template](tasks/TASK-TEMPLATE.md) and four merged
  roles; project configuration unchanged. Tester PASS, reviewer APPROVED.
  Codex 0.170.0 debug prompt-input listed all four roles. Setup digest
  `07815705080368f79f677891624d906db146b2c36e6c964de982b89bc010ed11`
  via `openssl dgst -sha256 AGENTS.md ROADMAP.md tasks/TASK-TEMPLATE.md .codex/config.toml .codex/agents/*.toml | openssl dgst -sha256`.
  Setup verification did not validate the explorer.

- [Direct heliocentric validation](EXPLORER.md#direct-sun-centered-validation)
  passed with independent Sun-centered queries, same 24 h TDB interval.
  Max/RMS 3D errors (m), 432 withheld times each: Mars 0.000149755/0.000063123,
  Phobos 9.640984/5.791525, Deimos 0.087456/0.058617. Including 49 shared
  knots, maxima unchanged; RMS 0.000059821, 5.488609, 0.055551 m respectively.
  Both endpoints tested: max 0, 0.0422, 0.0615 mm respectively (rounded up).
  Shared knots within 0.15 mm, consistent with serialization and f64 rounding.
  Faster Phobos motion gives larger cubic interpolation residuals at the same
  600 s cadence. Same JPL solutions, not a physical uncertainty measurement.
  No runtime defect found. Six isolated Blood VM tests, midpoint and playback
  checks, Gaia 100k/eight views/zero misses, Earth → overview → nearby →
  Proxima → Earth, ruler, drag, zoom, refocus, catalog ID and GL 0 passed.

- [Shared Mars clock](EXPLORER.md#mars-system-playback): cached JPL 499
  relative to Sun 10, composed with 401/402 relative to 499 in geometric
  ICRF, 29–30 Dec 2026 midnight TDB. Reusable sampler checks centers,
  uniform coverage and finite input. Local trails translate with Mars; wide
  views show its one-day arc. Other planets stayed fixed at that stage
  (Earth superseded by SS-02 above).
  [Validation](public/verify-mars.html): 144 withheld midpoints per body;
  max 3D differences 0.000123 m Mars, 9.647 m Phobos, 0.0874 m Deimos
  after subtracting moving Mars. These are interpolation checks, not absolute
  accuracy. [Playback](public/verify-playback.html) passed including Mars
  picks, arc alignment and moon tracking. Six isolated Blood VM tests passed;
  Gaia 100k/eight views/zero misses, GL 0, Earth → overview → nearby →
  Proxima → Earth, catalog ID, ruler, drag, zoom and refocus passed.

- [Playback regression](public/verify-playback.html): serve public and open
  /verify-playback.html. Both moons passed at +0/6/12/18/24 h (TDB),
  including center picks against Horizons XYZ, WebGL center tracking,
  name/ID search, refocus, moving ring picks, visible trail alignment,
  pause/resume, scrubbing, endpoint stop/replay and invalid times. Fixed
  silent extrapolation at +86401 s (now RangeError outside coverage; slider
  clamps visibly) and resize collapsing Mars framing from a 10,000 km ruler
  to 1,000 km. Existing midpoint checks, six isolated Blood VM tests, Gaia
  (100k, eight populated views, zero misses) and Earth → overview → nearby
  → Proxima → Earth with catalog ID, ruler and GL 0 passed again. Test uses
  a controlled clock, synthetic pointer releases and a 960×640 iframe.
  Next: real touch/drag and moving picks at mobile viewport sizes.

- [Mars playback](EXPLORER.md#mars-system-playback): the original single-epoch
  Sun-centered states and solar conic guides cannot drive satellite motion.
  Added only Phobos and Deimos via cached JPL MAR099 states around initially fixed Mars (superseded above),
  a bounded 24 h clock, tracked focus, projected trails and enhanced rings.
  Illustrative lunar surfaces; no later absolute ephemeris. [Checks](public/verify-mars.html):
  145 knots exact per moon; maximum 3D error at 144 withheld midpoints each
  9.647 m (401), 0.0874 m (402). Browser: name/ID search, playback, ring
  selection, details, drag, zoom, refocus and Earth → overview → nearby →
  Proxima → Earth passed with ruler changes, correct Gaia ID and GL error 0.
  Projection: 100k rows, eight nonempty views, zero misses. Blood 0.0.26 VM
  passed 3 science, 1 explorer, 2 atlas tests in an isolated workspace with
  local field and web packages (system Git and Clang unavailable). Existing
  WASM reused unchanged.

- Moved the project into Cosmic Dive. Removed duplicate Gaia credit draft and
  stale diagnostic logs. Grouped body metadata and removed positional Earth/Sun
  lookups. Browser verified all ten destination headings and returned to Earth.
  Original root test run blocked by missing Xcode tools.

- Native and Canvas prototypes, then a persistent-buffer WebGL2 benchmark
  at 100k, 500k and 1M points. The explorer uses Blood/WASM plus JS/WebGL2.
- [Gaia audit](GAIA.md): replaced a northern-only sample with 100,000 of
  130,324 candidates. Coverage rose from 17 to 768 of 768 HEALPix cells.
  All published IDs, position inputs and photometry matched cached records.
- JPL snapshot, textured bodies, continuous travel, km/AU/ly ruler, search,
  refocus and catalog details. Named aliases: Proxima Centauri, Wolf 359,
  Ross 128 and 61 Cygni A. Manual return trip via Proxima passed without
  GL errors after clipping scissor rectangles to the viewport.
- Six Blood tests passed (three cached). [Projection audit](public/verify-sky.html):
  maximum component error below 8 × 10⁻¹⁴ pc; zero misses across seven
  origin views and one translated view. Nearby lit pixels confirm alignment,
  not unique resolution of overlapping stars.

## Scientific limits

- All-sky is not complete. Archive timeouts led to a ≥12 mas cut instead of
  ≥2 mas (about 83.3 pc rather than 500 pc). Distances use uncorrected
  inverse parallax. 31,116 missing radial velocities remain absent.
- Gaia J2017.5 is static, not synchronized with the JPL playback.
  The display approximates the barycenter as the Sun. No proper-motion
  propagation or apparent-place calculation. All eight planets, the Moon, Phobos, Deimos, four moons of
  Jupiter, seven of Saturn, five of Uranus and two of Neptune move; all but Phobos, Deimos and Nereid have modelled rotation.
- Flights, orbit guides, surfaces and star markers are illustrative.
  Brightness and color use observed photometry, not predictions from the
  moving camera. Retain [Gaia attribution and reuse terms](GAIA.md).
