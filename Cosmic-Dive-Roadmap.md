# Cosmic Dive — Agent-ready development roadmap
Updated: 30 December 2026 | Owner: Amit Pareek | Pareek Space

## Purpose and operating constraints
Build an open-source, browser-first, scientifically grounded universe explorer. BloodLang/WASM remains the scientific/application engine; WebGL2 renders through a replaceable backend. Keep acquisition, normalization, physics, rendering and UI separate. Preserve camera-relative precision and existing Gaia exploration. Use actual scientific inputs, not invented catalog entries. Label illustrative surfaces, rendering enhancements, estimates and simulation layers.

This is a proposed execution plan based on the project checklist and subsequent developer reports, not a repository audit. The active scope is Milestone 1 (dynamic solar system). Later milestones below remain queued; do not implement them without approval.

## Baseline — reported, pending repository reconciliation
- BloodLang/WASM, WebGL2 persistent buffers; one million synthetic static-point moving-camera benchmark.
- 100,000 genuine Gaia sources; all 768 HEALPix cells represented; nearby sample, not a complete Galactic census.
- Earth-first navigation, search, focus, named stars and inspector.
- Mars, Phobos, Deimos moving using shared-clock ephemeris interpolation, with trails and enhanced visibility.
- Direct Sun-centered geometric ICRF Horizons validation: 432 withheld timestamps per body and 49 shared knots; maximum/RMS errors Mars 0.150/0.063 mm, Phobos 9.641/5.792 m, Deimos 0.0875/0.0586 m. Numerical agreement only, not physical uncertainty.
- Six Blood VM tests, Gaia projection, playback and browser regressions reportedly passed.
- Playback coverage reported: 29–30 December 2026 TDB. Other planets stationary at report time. Extrapolation rejected.
- Manual owner visual review and real-device mobile touch testing unconfirmed. Mars axial orientation not yet confirmed. Finer Phobos sampling deferred until justified.

## Mandatory scientific validation contract
For each data/physics task:
1. Researcher specifies target/center identifiers, geometric vs apparent states, frame and axes, units, dataset/kernel versions, reference epochs, time scale, coverage, uncertainty, query or acquisition script, license/attribution and checksums where possible.
2. Define error budgets before fitting/interpolation, tied to scientific use and rendering needs. Record units, rationale and owner approval if thresholds or major architecture change. Do not lower thresholds to pass tests.
3. Use withheld timestamps not used to create interpolants, plus exact endpoints, knots, random seeded samples and coverage boundaries. Use directly retrieved reference vectors; validate independent parent-relative and composed heliocentric states, not merely the same calculations rearranged. Matching authoritative ephemerides are a numerical comparison, not independent physical truth.
4. Report sample count, dates, maximum/RMS position error, angular error for orientation, and velocity error where velocities are consumed. Test full supported intervals and representative fast motion.
5. Test time conversions (including civil time vs TDB/other scientific scales), valid ranges and missing/corrupt data. Reject extrapolation explicitly; do not silently freeze an unsupported body as if valid.
6. Compare orientation matrices/quaternions with authoritative transforms; check handedness, orthonormality, direction, texture mapping and independence from parent orbital motion. Use correctly applicable Earth/Moon frames and kernels, including coverage-specific Earth orientation accuracy.
7. Automated interaction and browser regression tests must pass. Visual inspect actual runtime; clearly distinguish synthetic events/emulation from physical-device testing. Preserve prior baselines.
8. Keep validation artifacts and commands in repository, linked by commit/tree digest. Independent tester and reviewer inspect the same revision. Any code/data changes invalidate affected verification until rerun.
9. Report PASS, FAIL or BLOCKED with evidence; never claim unexecuted tests passed. Owner approves completion.

References:
- https://ssd.jpl.nasa.gov/horizons/
- https://ssd-api.jpl.nasa.gov/doc/horizons.html
- https://naif.jpl.nasa.gov/naif/
- https://www.iers.org/
- https://pds.nasa.gov/

## Execution queue (Milestone 1)
Status values: PENDING | IN_PROGRESS | BLOCKED | IN_REVIEW | READY_FOR_OWNER | VERIFIED.
Start only after owner approval. Task dependencies are mandatory. Current status: [PROGRESS.md](PROGRESS.md).

### SS-01 — Baseline audit and visual checkpoint
Dependencies: none. Lead: orchestrator; reviewer and tester.
Scope:
- Read AGENTS.md, ARCHITECTURE.md, PROGRESS.md, EXPLORER.md and existing checklist if present; reconcile them with actual repo and git status.
- Identify exact existing body hierarchy, data and orientation APIs, time coverage, renderer, search, tracking and test commands. Record evidence without rewriting the engine.
- Run existing relevant regressions; inspect that Earth-first navigation, Mars, Phobos and Deimos work, playback endpoints reject extrapolation, trails and enhanced visibility behave as labelled.
- Capture browser screenshots/observations and any known deficits. Establish frame-time, memory and loading baseline where measurable. Flag unavailable browser/mobile access.
- Propose minimal reusable interfaces only where necessary. Confirm actual status of prior Mars axial rotation work.
Acceptance:
- Reproducible baseline, test results, source file references and visual evidence. Distinguish reported and verified work. No unrelated changes.
Stop for owner approval of the baseline and next task.

### SS-02 — Earth and Moon orbit system
Dependencies: SS-01. Lead: developer; researcher, tester and reviewer.
Scope:
- Use authoritative compatible JPL ephemerides; differentiate Earth center from Earth–Moon barycenter.
- Reuse existing sampler and clock. Compute Earth heliocentric and Moon Earth-relative states; compose Sun-centered position with matching frames.
- Search/focus Moon by name and source ID; preserve trails, camera tracking, labels and scale semantics.
- Initially use common supported window with Mars; do not broaden coverage in this feature.
Acceptance:
- Independently compare Earth and Moon to held-out Sun-centered and Moon to Earth-centered vectors, including endpoints and seeded intermediate times; report maximum/RMS errors.
- Verify physical relative separation, motion, selection, tracking and Earth-first navigation; existing Mars/Gaia/browser tests pass.
- Visual inspect Earth/Moon during playback; report limitations.

### SS-03 — Shared orientation engine: Earth, Moon and Mars
Dependencies: SS-02. Lead: developer; researcher, tester and reviewer.
Scope:
- Audit existing orientation; reuse if already implemented. Use authoritative IAU/NAIF SPICE conventions with suitable high-accuracy body-fixed frames for Earth/Moon where covered.
- Model time-dependent pole and prime meridian in appropriate frames; consistent rotation matrices/quaternions and documented texture conventions.
- Drive Earth, Moon and Mars orientations from shared simulation time. Planet surface rotation must not rotate moons' inertial orbital coordinates.
- Distinguish model quality, prediction/observed EOP status and frame coverage; if high-accuracy frames unavailable, propose labelled approximation or block.
Acceptance:
- Compare transformations at multiple timestamps with authoritative SPICE results; report angular residuals and tolerance.
- Test forward/backward scrubbing, pause/resume, handedness, orientation at epoch and texture behavior; parent orbital states unchanged.
- Browser visuals and prior regressions pass.

### SS-04A — All remaining planet positions
Dependencies: SS-03. Lead: developer; researcher can prepare data earlier read-only.
Scope:
- Add Mercury, Venus, Jupiter, Saturn, Uranus and Neptune using authoritative ephemerides for planet centers (not silently substituted barycenters).
- Reuse the common location engine and supported time window. All eight planets searchable, focusable, trackable with trails.
Acceptance:
- Per-body independent position comparisons, coverage and provenance; max/RMS errors within agreed budgets.
- Shared time, solar distance, reference frames and interaction regressions pass. Visual overview clear.
- If a center cannot be resolved, report blocker or label approved approximation; never invent values.

### SS-04B — All remaining planet orientations
Dependencies: SS-04A. Lead: developer.
Scope:
- Extend SS-03 orientation engine to the remaining six planets using appropriate documented rotation models.
- Handle retrograde rotation and tilted poles. For gas giants label the adopted rotation/reference convention rather than claiming solid surface rotation.
Acceptance:
- Per-body angular validation against authoritative transformations; correct direction and texture alignment; unchanged orbital positions, pause/scrub and visual checks.
- No duplicate physics systems.

### SS-05A — Jupiter satellite system
Dependencies: SS-04B. Lead: developer; researcher/data preparation, tester and reviewer.
Scope: Io, Europa, Ganymede, Callisto. Reuse parent-relative state and orientation modules where authoritative orientation coverage supports them.
Acceptance: independent parent-relative and Sun-centered comparisons per moon; correctly associated parent, search, focus, tracking, trails, visibility; prior regressions pass.

### SS-05B — Saturn satellite system
Dependencies: SS-05A. Scope: Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus. Same validation as SS-05A; ring visuals remain existing or separately approved, no invented offsets.

### SS-05C — Uranus and Neptune satellite systems
Dependencies: SS-05B. Scope: Miranda, Ariel, Umbriel, Titania, Oberon; Triton and Nereid. Same validation as SS-05A; handle actual orbital directions and coverage.
Result: proposed initial target 21 satellites total (Earth 1, Mars 2, Jupiter 4, Saturn 7, Uranus 5, Neptune 2). More known satellites can follow using data-backed batches; do not claim completeness. If a data source/coverage is unavailable, report explicit blocker.

### SS-06A — Coverage and data strategy experiment
Dependencies: SS-01; read-only research may parallel SS-02 onward. Lead: researcher.
Scope:
- Compare current sampled ephemerides, per-body adaptive sampling/compression and SPICE evaluation approaches.
- Benchmark representative fast moon and outer planet, data size, compute time, interpolation errors, loader and cache overhead; preserve native scientific logic.
- Propose supported interval, chunk design and measurable budgets; target at least one year as a proposal, not a requirement until approved.
Acceptance: benchmark evidence, accuracy/size/performance tradeoffs, source coverage including orientation and licensing, recommended bounded design. Owner approves before implementing.

### SS-06B — Extended data coverage and time engine
Dependencies: SS-05C and approved SS-06A.
Scope:
- Implement approved coverage, per-body metadata, progressive chunks, cache and explicit data availability. Keep clocks deterministic; display scientific time and user-facing calendar conversions accurately.
- Support shared date selection and reset-to-current-date only when data covers now. Disable or explain unavailable controls.
Acceptance:
- Independent withheld validation across expanded coverage, boundaries, chunks and all available bodies.
- Missing/corrupt data, out-of-range dates, cache eviction, deterministic seek and clock regressions; measure startup and loading budgets.
- No silent extrapolation or fabricated future data.

### SS-07 — Visual interaction, controls and scale
Dependencies: SS-06B. Lead: developer; tester.
Scope:
- Complete play/pause, forward/backward scrub, adjustable speed, supported date picker/reset, moon filters, trails and true scale/enhanced visibility.
- Explain enhanced display separately from scientific positions; keep inspector units and source links.
- Preserve camera stability at planetary and stellar scales. Support desktop and mobile input.
Acceptance:
- Desktop Chrome/Safari where available, visual owner walkthrough and recorded screenshots. Test search and focus for every supported body; tracking survives playback, resize, mode changes and return to Gaia.
- Test physical mobile touch gestures where device access exists. Otherwise mark as BLOCKED/pending, not passed.
- Controls accurately show coverage, error state and clock semantics.

### SS-08 — Integrated performance and scientific regression
Dependencies: SS-07. Lead: tester, independent reviewer.
Scope:
- Repeatable moving-camera and accelerated-time benchmark with full dynamic workload and existing Gaia sample; measure frame-time distribution, CPU/GPU timing if supported, memory, loading and resource cleanup.
- Test near small moons, zoom and scale transitions, repeated navigation, corrupted/missing chunks and long playback.
Acceptance:
- All scientific/interaction/legacy checks pass; no unexpected WebGL errors.
- Agreed performance budgets met or explicit measured blockers; static 1M benchmark is not evidence for this workload.
- Reproducible evidence tied to tested revision.

### SS-09 — Independent milestone acceptance
Dependencies: SS-08. Lead: reviewer; tester reproduces representative scientific checks.
Scope:
- Reproduce clean build/test instructions, scientific validation, origin/units/frame/time/coverage, licenses, attributions and actual browser use.
- Confirm all eight dynamic planets, orientation, selected moons, time controls, true/enhanced visibility, scientific inspector and Earth/stellar navigation.
- Check all deferred real-device and owner visual items. Document issues explicitly; owner determines whether remaining blockers prevent completion.
Acceptance:
- No unresolved critical correctness defects; numerical and performance evidence complete. Owner signs off before marking Milestone 1 VERIFIED.
- Update PROGRESS.md and existing checklist rather than silently replacing them.

## Remaining project milestones (not authorized by this plan)
M2 — Complete solar system explorer: dwarf planets, asteroids, comets, belts, selected spacecraft, progressive loading, surface imagery and source credits. Source: JPL Small-Body Database, Horizons, USGS Astrogeology. Gate: representative search/navigation and validated positions across categories.
M3 — Exoplanets: NASA Exoplanet Archive confirmed planet/host catalog, reliable cross-matches, measured parameters, appropriately labelled illustrative systems. Gate: known multi-planet system inspection with provenance and unknowns.
M4 — Milky Way: expand beyond nearby Gaia sample via tiles/LOD, distances and selection bias, named stars/clusters/nebulae/pulsars/black holes, Galactic frame. Sources: Gaia Archive, SIMBAD, VizieR, HEASARC. Gate: provenance and stable multi-scale performance without misleading completeness claims.
M5 — Galaxies/clusters: Local Group and wider published catalogs, distance/redshift/classification, observational imagery vs illustrations, groups and clusters. Sources: NED, SDSS, DESI. Gate: inspect representative galaxies and coverage limitations.
M6 — Cosmic scale: large-scale structure, cosmology/redshift-aware distances, CMB observations, distinct simulation layers, survey incompleteness and light-travel time. Sources: Planck, DESI, IllustrisTNG. Gate: clearly distinguish observations and models.
M7 — Public release: accessibility, browser/device regression, performance budgets, reproducible builds, data manifests/licenses, sources/credits, contribution docs, CI, static HTTPS hosting and deployment validation. Owner approves publication and license. Proposed MIT code license and universe.pyxspace.com, not commitments.

## Next authorized action
SS-01 to SS-08 are accepted; SS-09 is in review ([record](tasks/SS-09/README.md)). Milestone 1 needs the owner's sign-off. Do not rerun expensive Mars validation or refine Phobos sampling unless a failed gate or measured requirement warrants it.
