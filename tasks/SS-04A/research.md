# SS-04A · pre-fit science proposal · 2026-12-30

**Pending owner approval; no interpolation or acquisition performed here.**
The [snapshot table](README.md) records the expected target and Sun solutions,
not the as-yet unconfirmed day files. No single-epoch state can substitute.

## Inputs and provenance

The [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html) distinguishes
planet centers 199, 299, 599, 699, 799, 899 from system barycenters 1, 2, 5–8.
Use direct heliocentric states, never subtract a separately sampled Sun or
apply another satellite correction. [Query specification](https://ssd-api.jpl.nasa.gov/doc/horizons.html):
replace ID with each center and M with 5 (source) or 3 (independent query).

    https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=ID&EPHEM_TYPE=VECTORS&CENTER=500@10&START_TIME=JD2461403.5&STOP_TIME=JD2461404.5&STEP_SIZE=Mm&REF_PLANE=FRAME&REF_SYSTEM=ICRF&TIME_TYPE=TDB&VEC_CORR=NONE&OUT_UNITS=KM-S&CSV_FORMAT=YES&VEC_TABLE=2

Require geometric ICRF equatorial XYZ km and derivatives km/s, Sun body center
10, 2026-12-29 00:00 through 30 00:00 TDB inclusive. Check calendar labels and
JD (within 1e-9 d of scheduled epochs); use integer elapsed seconds, not
differences of rounded printed JD. No UTC conversion or extrapolation.

[SSD service policy](https://ssd-api.jpl.nasa.gov/doc/): supply genuine
product/version/contact User-Agent before acquisition; one request at a time,
back off on errors, cache, no embedded API. Credit NASA/JPL Horizons; retain
notices, exact queries, original bytes, SHA-256, actual signature and both
solution labels. Service terms do not establish a blanket redistribution
license; check terms again before publication.

Run `ruby --disable-gems tasks/SS-04A/audit-inputs.rb` from root after
acquisition. Require API 1.2 or review format changes, expected per-planet
solution pairs across cadences, complete grids, finite states and agreement
at 97 common rows and with the existing start snapshot. Investigate any
difference before fitting. Distinct target and Sun labels (e.g. Saturn) are
valid for a direct Horizons vector; do not impose DE441 on every body.
Matching conventions support display on one clock, not a claim of a single
dynamical integration. Stop on unresolved mismatch.

## Proposed numerical limits, before viewing residuals

Each pair is **maximum / RMS**, inclusive, separately per body and off-knot
set. Apply position limits also to absolute heliocentric distance error.
Use Euclidean vector differences, RMS = sqrt(mean(squared norms)); evaluate
before display rounding. No change to existing Earth/Mars gates.

| Center | Position (mm) | Velocity (mm/s) |
|---|---:|---:|
| Mercury | 1 / 0.5 | 0.01 / 0.005 |
| Venus | 1 / 0.5 | 0.01 / 0.005 |
| Jupiter | 3 / 1.5 | 0.02 / 0.01 |
| Saturn | 5 / 2.5 | 0.03 / 0.015 |
| Uranus | 8 / 4 | 0.04 / 0.02 |
| Neptune | 10 / 5 | 0.05 / 0.025 |

Require all six production components at every knot to equal raw parsed
binary64 values. At knots, shared knots and endpoints require sampled
position and analytic endpoint velocity to reproduce those values exactly
(use endpoint identities); solar distance within 0.1 mm inner or 0.002 m
outer for independent norm rounding. For fractional u in a 600 s interval
use the analytic velocity 6u(1−u)(p1−p0)/600 + (1−4u+3u²)v0 + (3u²−2u)v1,
not finite differencing heliocentric coordinates. Test production positions
directly; a diagnostic derivative is sufficient if no velocity API exists.

Rationale: for a circular term of amplitude r km and angular speed w rad/s,
the cubic Hermite scale is r(600w)^4/384 km and a conservative derivative
scale is r(600w)^4/(12×600) km/s. Mercury near perihelion (46 million km,
59 km/s) gives ~0.042 mm and 0.0023 mm/s. Planet centers wobble: Io's
~20 km Jupiter reflex term (421800 km × 5960/126712764, ~1.76 d) gives
~0.020 mm and 0.0011 mm/s. These are estimates, not bounds on all terms.
See JPL [elements](https://ssd.jpl.nasa.gov/sats/elem/),
[GM values](https://ssd.jpl.nasa.gov/sats/phys_par/),
[system constants](https://ssd.jpl.nasa.gov/astro_par.html) and
[planet orbits](https://ssd.jpl.nasa.gov/planets/approx_pos.html).
Outer allowances grow with binary64 spacing and text precision: near
4.46 billion km one ULP is ~0.95 mm and a printed last digit ~1 mm;
a 2 mm endpoint difference contributes up to 0.005 mm/s through the
derivative. Allow several rounding steps, with tighter RMS for persistent
bias. Even 10 mm is below 5×10⁻⁹ of the smallest planet radius. These test
software agreement, not physical ephemeris uncertainty (not supplied by
these vectors), navigation accuracy or a continuous-time guarantee.

## Independent validation design

Tester parses raw references independently of the builder. Per body, check
289 five-minute rows (145 even-index knots, 144 odd midpoints) and 481
three-minute rows (49 shared knots including both endpoints, 432 withheld).
Of the 97 common times, 48 are midpoints: **528 distinct withheld epochs**,
673 total. Report sets separately; deduplicate by elapsed second for totals.
From increasing 3-minute withheld indices select 32 without replacement
using Ruby `indices.sample(32, random: Random.new(20261229))`; record indices
and Ruby version, report separately, never add them to counts. Include
start/end, worst epochs, counts, max/RMS for position, speed-vector error
and radial distance. Compare displayed AU to contemporaneous reference
distance using 149597870.7 km/AU within half the last displayed digit.
Reject out-of-range, nonfinite, incomplete, swapped or incompatible input;
check no frozen fallback. Independent queries use the same physical models.
[Task gates](README.md) and the full final-candidate suite still apply.
