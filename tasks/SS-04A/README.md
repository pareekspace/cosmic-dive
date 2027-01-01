# SS-04A — All remaining planet positions

**VERIFIED (technical) · Amit Pareek approved v1 as technically complete on 2026-12-31.**
Owner visual review, physical touch and other browsers remain pending.
Lead after research: developer.

### Source preflight

[JPL fair use](https://ssd-api.jpl.nasa.gov/doc/) requires a product, version
and contact in the automated User-Agent. One Mercury request used curl's
default agent; a local file-mode error prevented caching. Subsequent acquisition
uses an owner-supplied contact only at request time. Fetch serially with backoff and reuse
validated responses. Keep contact information out of the stored query URLs.

Run `ruby --disable-gems tasks/SS-04A/audit-inputs.rb` to audit raw responses.
[Acquired inputs and SHA-256s](inputs.txt): 12 serial batch requests,
289 + 481 complete rows per planet, matching expected solution labels.
All six initial states matched their cached snapshots. The two grids
intersect every 15 minutes (97/97 identical per planet); only 49 of
those are production knots. No interpolation was used for these checks.

## Prerequisite and baseline · 2026-12-30

[SS-03](../SS-03/README.md) was accepted as technically complete. Owner
visual review, physical touch and other-browser checks remain open. All 338
files listed in the [v3 manifest](../SS-03/v3/candidate.txt) matched their
SHA-256 entries during preparation; manifest SHA-256
`1d0f71dab249946018360e0fe1f800cdb9fabdcbd5f2fefe2784a11a095ec410`.
This checks file identity, not runtime behavior.

The six cached Horizons responses each contain **one epoch**, not playback
tracks. Their target / Sun solution labels are baseline observations only:

| Planet center | Target source | Sun (10) source |
|---|---|---|
| [Mercury 199](../../cache/jpl/199.json) | DE441 | DE441 |
| [Venus 299](../../cache/jpl/299.json) | DE441 | DE441 |
| [Jupiter 599](../../cache/jpl/599.json) | jup365_merged | jup365_merged |
| [Saturn 699](../../cache/jpl/699.json) | sat441l | DE441 |
| [Uranus 799](../../cache/jpl/799.json) | ura184_merged | ura184_merged |
| [Neptune 899](../../cache/jpl/899.json) | nep098_merged | nep098_merged |

## Approved scope

Add six planet centers to the [shared sampler](../../public/mars.js) and
[explorer](../../public/explorer.js). Keep Earth-first navigation, physical
scale, in-place tracking, and the existing elapsed clock. Add no moons,
rotation models, new dates, control redesign, renderer changes or Gaia edits.

Allowed paths: `acquisition/planets.rb`, new six-target
`cache/jpl/{id}-10-{3,5}m.json` responses, `public/{planets,check-planets}.json`,
`public/{mars,explorer}.js`, `public/index.html` for loading and copy,
`public/verify-planets{,-playback}.{html,js}`, `EXPLORER.md`, `ARCHITECTURE.md`
and `tasks/SS-04A/`. Preserve the snapshot and prior fixtures. Update
[progress](../../PROGRESS.md) only after owner acceptance.

## Scientific gate before implementation

- Researcher to confirm [Horizons vectors](https://ssd-api.jpl.nasa.gov/doc/horizons.html)
  for each target above relative to Sun center `500@10`, geometric
  `NONE`, ICRF equatorial axes (`FRAME`), km and km/s, JD 2461403.5–2461404.5
  TDB inclusive (29–30 Dec 2026, midnight to midnight). No barycenter
  substitutions. Block on unavailable centers or incompatible solutions.
- Record actual target and center solutions separately, query URLs, API
  version, attribution, reuse terms, uncertainty limits and raw SHA-256s.
  Acquire outside the viewer; regenerate derived files from cache only.
- [Approved limits and test design](research.md) are fixed before fitting,
  including per-body maximum/RMS 3D position and velocity limits, knot/endpoint and
  solar-distance checks. Do not infer physical accuracy
  from agreement with the same JPL solution.

## Acceptance and evidence

- [x] Rebuild offline with `ruby --disable-gems acquisition/planets.rb`.
  Use alternate five-minute rows for 145 ten-minute knots; keep 144
  midpoints out of production. Compare against separately queried three-minute
  vectors (432 withheld, 49 shared knots per body). Check both endpoints,
  all knots and a reproducible 32-row withheld subset (seed 20261229).
  Report counts and max/RMS per body and set, without double-counting.
- [x] Reject missing, duplicate, mismatched or malformed tracks, invalid
  times and extrapolation. Never silently fall back to a frozen snapshot.
- [x] For all eight planets check name/ID search, focus, picking, tracking,
  pause/resume, reverse scrubbing, endpoint stop, solar distance and arcs.
  Keep short true-scale arcs distinguishable from illustrative orbit guides.
  Inspect overview clarity and zoomed trails. The current inspector assumes
  Earth or Mars solution labels and an orientation track for planets;
  show actual provenance and explicitly identify the six fixed maps instead.
- [x] Serve per [run instructions](../../AGENTS.md). Run proposed
  `verify-planets.html` and `verify-planets-playback.html`, Earth and
  orientation numerical/playback pages, Mars playback, sky (100,000 rows,
  eight nonempty views, zero misses), flight route and GL error checks.
  Preserve existing Mars numerical evidence; rerun expensive validation only
  if a changed calculation or failed gate warrants it.
- [ ] Record browser, viewport, screenshots, commands and limitations.
  Distinguish emulation from physical touch. No new performance claim.
  Freeze candidate file list and digest before independent tester/reviewer
  checks on the same tree; separate evidence paths, two-cycle limit.

## Technical evidence · accepted 2026-12-31

[v1 manifest](v1/candidate.txt), 361 files, SHA-256
`d4c3468051ab2fa3e2fade81f175a7309507220acb7c5c84cc33009770321816`.
Reproduce with `ruby --disable-gems tasks/SS-04A/candidate.rb`.
[Independent tester PASS](v1/test/README.md); reviewer APPROVED after
checking hashes, source audit, browser evidence and screenshots. No repairs.
All six bodies passed at 145 exact knots and 528 unique withheld epochs each.
[Per-set max/RMS](v1/test/results.txt): worst position 1.916 mm, velocity
0.00551 mm/s, numerical agreement only. All eight required browser pages and
[flight route](v1/test/browser/route.txt) passed on this candidate. Main
session operated the browser for the tester, who independently evaluated
the captures. [Overview](v1/test/browser/overview.jpg) and focused
[Jupiter](v1/test/browser/jupiter.jpg) and [Mercury](v1/test/browser/mercury.jpg)
arcs inspected. Owner visual review, physical touch and other browsers remain
pending. SS-04B not started.
