# SS-02 · pre-implementation research and numerical gates

**Source:** NASA/JPL Solar System Dynamics, [Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html),
[manual, major-body IDs](https://ssd.jpl.nasa.gov/horizons/manual.html).
Local snapshots [399](../../cache/jpl/399.json) and [301](../../cache/jpl/301.json)
report DE441 target and Sun; [Mars](../../cache/jpl/499-day.json) uses MAR099
with DE441 Sun. Require matching DE441 for these new Earth and Moon states;
record actual API signature, query URL, raw file and SHA-256. Attribute NASA/JPL
Horizons and version in derived products; the [SSD service policy](https://ssd-api.jpl.nasa.gov/doc/)
requires serial, cached, limited requests, backoff on errors and a product/version/contact
User-Agent. No blanket license for unrelated imagery or third-party content is implied;
retain source notices and review redistribution terms before publication.

**Acquisition record:** All five cached responses identify NASA/JPL Horizons API
**1.2** and DE441 for both bodies. The signed response version, not the documentation
version, is checked at rebuild. Production inputs were requested at five minutes,
using alternating rows as knots and withholding the remaining rows as midpoints.
The offline builder performs no network access.

**Queries:** https://ssd.jpl.nasa.gov/api/horizons.api, format=json,
EPHEM_TYPE=VECTORS, COMMAND/CENTER = 399/500@10 and 301/500@399.
399 is the geocenter, not 3 (Earth–Moon barycenter); 301 is lunar center.
Require BODY CENTER, REF_SYSTEM=ICRF, REF_PLANE=FRAME (equatorial axes, not
ecliptic), VEC_CORR=NONE (geometric), TIME_TYPE=TDB, OUT_UNITS=KM-S,
CSV_FORMAT=YES, VEC_TABLE=2 (XYZ km and XYZ derivatives km/s).
START_TIME=JD2461403.5, STOP_TIME=JD2461404.5, 2026-12-29 to 30 midnight TDB.
Reuse the 10m/600 s Mars grid (145 knots); add interpolated lunar offsets
to interpolated Earth at identical integer elapsed seconds. No UTC or local
conversion. Use no static fallback for unsupported times.

**Fixed gates before interpolation:** 3D Euclidean maximum ≤1 mm at knots
and endpoints, ≤1 mm Earth/Sun and ≤10 mm Moon/Earth and Moon/Sun off-knot.
Velocity ≤0.01 mm/s (1e-8 km/s) if checked via analytic Hermite derivative;
validate every input velocity against raw vectors. No runtime velocity API required.
The scale estimate r(ωh)^4/384 for a circular lunar term (r≈384400 km,
ω≈2.7e-6 rad/s, h=600 s) is ~0.007 mm, and rω(ωh)^3/12 is
~0.0004 mm/s; Earth’s lunar wobble is much smaller. Margins accommodate
noncircular motion, serialization and heliocentric f64 cancellation, still far
below km-scale visualization. These are software regressions, not uncertainty
bounds, orbit determination, or proof over continuous time.

**Independent references:** repeat both pairs plus 301/500@10 as direct 3m
vectors, separate from production. Compare all 481 rows per pair (49 shared,
including both endpoints; 432 withheld), plus a reproducibly seeded subset
of off-knot indices (e.g. 32 without replacement, seed 20261229); use index
×180 s, not rounded JD differences. Report count, maximum and RMS by group;
test all 145 interpolation knots against original inputs. Test invalid grids,
missing/duplicate IDs, nonfinite values and times outside [0,86400]. Check
Moon separation plausibility (broad 340000–420000 km), changing direction,
shared clock, local trails, moving focus and name/301 picks. Same JPL solution
through separate queries is a numerical cross-check only.
