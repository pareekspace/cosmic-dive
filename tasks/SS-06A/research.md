# SS-06A · coverage and data strategy

Researched 2026-12-31. For owner approval; nothing in the viewer, acquisition or caches changed.
**[C]** computed here, **[D]** documented by the source, **[I]** inferred, **[U]** unverified.
Window: 2026-12-29 00:00 to 2027-12-29 00:00 TDB, JD 2461403.5–2461768.5, 365 days.
Error figures compare interpolation with withheld rows of the same ephemeris. They are not physical accuracy.

## Recommendation

Weekly binary float64 files holding the existing cubic Hermite states and slerp quaternions, with a per-body
step of 600, 1200, 1800 or 3600 s. **65.5 MB a year, 53 files, 1.26 MB per week** [C]. Load one week at
startup and keep at most three in memory. Positions come from Horizons, orientation from the cached SPICE kernels,
and Earth orientation from Horizons for the whole year. No NAIF download is needed.

## 1. Source coverage

Horizons returned all 375 daily rows from 2026-12-28 to 2028-01-06 for all 8 planet centers and 21 moons [C].
Every response reported API 1.2; the [API page](https://ssd-api.jpl.nasa.gov/doc/horizons.html) documents 1.3 [D].

| Bodies (center) | Solution, target / center [C] | Published end of the solution [D] |
|---|---|---|
| 199, 299, 399 (Sun); 301 (399) | DE441 / DE441 | beyond this window |
| 499 (Sun) | mar099 / DE441 | MAR099 2600-01-02 |
| 401, 402 (499) | mar099 / mar099 | MAR099 2600-01-02 |
| 599 (Sun); 501–504 (599) | jup365_merged, both | JUP365 2200-01-10 |
| 699 (Sun) | sat441l / DE441 | SAT441 2250-01-06 |
| 601–606, 608 (699) | sat441l, both | SAT441 2250-01-06 |
| 799 (Sun); 701–705 (799) | ura184_merged, both | URA184 2100-01-24 |
| 899 (Sun); 801, 802 (899) | nep098_merged, both | NEP098 2100-01-10 |

Ends are from [JPL's ephemeris table](https://ssd.jpl.nasa.gov/sats/ephem/). It lists the major Uranian moons under URA182 and Nereid
under NEP105, but Horizons served the merged solutions above; record what the response says. How the "merged" and "l"
files differ from the published ones is [U], but it does not affect this window.

**Orientation.** The cached `pck00011.tpc` has IAU rotation terms for every body except **Nereid**, which has none [C].
Show Nereid without a rotation claim. Horizons extends the same IAU models "as necessary" and warns that some satellite models may
be invalid far from their spacecraft encounters ([manual](https://ssd.jpl.nasa.gov/horizons/manual.html), Body Rotations) [D].
Moon: over the year Horizons' ME +X axis matched the cached DE440 ME kernel to under 0.001" at 74 epochs [C].
That Horizons accepts body-fixed sites on the new moons is [U].

## 2. Earth orientation after 2027-03-26

- **Horizons** holds the last predicted values constant beyond its file ([manual](https://ssd.jpl.nasa.gov/horizons/manual.html), EOP model) [D].
  Its own +X axis confirms it: implied UT1−UTC drifts to −0.25 s by late March, then stays at −0.234 to −0.250 s, a spread that is
  mostly my truncated nutation series [C, `earth_tail.py`].
- **Size of the difference.** Against [IERS Bulletin A](https://datacenter.iers.org/data/latestVersion/bulletinA.txt) (24 Dec 2026),
  the spin differs by up to **1.3"** in the tail, about 40 m at the equator [C]. Holding Bulletin A's own 26 March values constant
  gives 1.65" (51 m) by 24 Dec 2027, polar motion included [C, `eop.py`].
  Bulletin A's own UT1 uncertainty formula reaches 0.31" by then [D formula, C value].
- Inside the file's span, Horizons and the cached ITRF93 kernel agree to 0.0017" [C]. JPL and IERS predictions already differ by 0.5" in late March [C].
- **NAIF long-range kernel** `earth_2026_260806_2126_predict.bpc` ([comments](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/earth_2026_260806_2126_predict.cmt)):
  last datum 6 Aug 2026, predictions to 2 Nov 2026, then UT1R, polar motion and nutation corrections held constant [D]. It puts the error near 3 µrad (0.6")
  only for the first days and gives no error figure for later dates, just a 1.5–5.6 mrad difference from IAU_EARTH [D]. It would freeze five months earlier than Horizons;
  I estimate 3.5" by December 2027 [I].

**Use Horizons for all of Earth.** It is one authoritative source with no seam to another model, and fresher than the NAIF file.
Label to 26 Mar 2027: "Earth orientation predicted, about 1 arcsecond". After: **"Earth orientation: long-range
estimate, lower accuracy (about 2 arcseconds, 60 m)"**. The 2" figure is 1.65" plus 0.31" [I], not a guaranteed bound.
Optional download if you still want the NAIF comparison: 18 MB for that file. I do not recommend it.

## 3. Sampling

Cubic Hermite against withheld Horizons rows, maximum 3D error [C, `sample.py`]. The 10-minute column is the current runtime method.

| Case (rows, span) | 10 min | 20 min | 30 min | 60 min | 120 min | Limit |
|---|---:|---:|---:|---:|---:|---:|
| Phobos (5 min, 10 d) | 9.65 m | 154 m | | | | 20 m |
| Mimas (5 min, 30 d) | 2.60 m | 41.5 m | 210 m | | | 5.10 m |
| Io (5 min, 30 d) | 0.420 m | 6.72 m | 34 m | 544 m | | 0.837 m |
| Moon (30 min, 1 yr) | | | | 15.1 mm | 242 mm | 10 mm |
| Nereid (1 h, 1 yr) | | | | | 216 mm | 10 mm |
| Jupiter center (30 min, 120 d) | | | | 32.7 mm | 485 mm | 3 mm |
| Neptune center (1 h, 1 yr) | | | | | 135 mm | 10 mm |
| Mercury (1 h, 1 yr) | | | | | 968 mm | 1 mm |
| Earth (1 h, 1 yr) | | | | | 4.42 mm | 1 mm |

Errors follow step⁴, so a year of Mimas at 20 min (41.6 m) implies 2.60 m at 10 min, matching the direct test.
Planet centers wobble with their moons: Jupiter needs a short step although its orbit is slow.

**Steps, with expected error** [C where measured, otherwise scaled by step⁴ or estimated, I]:

| Step | Bodies |
|---|---|
| 600 s | Mercury 0.05 mm, Jupiter 0.03 mm, Phobos, Deimos, Io, Europa, Ganymede, Mimas, Enceladus, Tethys, Dione, Rhea, Ariel, Umbriel, Titania, Miranda, Triton |
| 1200 s | Callisto 3.9 mm, Titan 3.5 mm, Oberon 2.7 mm |
| 1800 s | Venus, Earth, Mars, Saturn, Uranus, Neptune (0.05–2.7 mm on the cached day, mostly number rounding), Moon 0.95 mm, Nereid 0.73 mm, Iapetus 0.08 mm |

**Proposed limits for the 18 new moons**, fixed now from 375 daily states: larger of 10 mm or 2·r(wh)⁴/384 at h = 600 s, worst day of the year [C].

| Moon | mm | Moon | mm | Moon | mm |
|---|---:|---|---:|---|---:|
| Io | 837 | Enceladus | 1320 | Ariel | 89.7 |
| Europa | 85.1 | Tethys | 439 | Umbriel | 17.5 |
| Ganymede | 10 | Dione | 129 | Titania | 10 |
| Callisto | 10 | Rhea | 24.1 | Oberon | 10 |
| Mimas | 5100 | Titan | 10 | Triton | 10 |
| Miranda | 620 | Iapetus | 10 | Nereid | 10 |

Fast moons may pass periapsis between daily samples (Mimas estimate 2.55 m, measured 2.60 m); the factor of two covers this.

**Alternatives.** Quintic Hermite: Mimas 0.29 m and Io 0.022 m at 10 min, but Horizons vectors carry no acceleration, so knots would hold
derived values. Chebyshev: Mimas 3.6 mm from 0.46 MB/yr instead of 2.5 MB (degree 12, 6 h), but it is harder on wobbling bodies
(Neptune 8.6 m at 4 days) and stored values would no longer equal the source. Runtime SPICE needs 0.6–4.2 GB of kernels per outer system
([NAIF listing](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/)). The size saved is not worth new science code now.

**Orientation**, slerp against cached kernels, 400 random intervals over the year, 3 fractions each [C, `orient.py`]:

| Step | Bodies | Worst error |
|---|---|---:|
| 600 s | Mimas | 0.0048" |
| 600 s | **Phobos** | **9.6" (0.5 m on its surface)** |
| 1800 s | Tethys, Miranda | 0.0036" |
| 3600 s | the other 24, including Jupiter (36.3° per step) and Earth (tested to 26 Mar) | 0.0032" (Deimos) |

All but Phobos fit the existing 0.01" gate. Phobos rocks once per orbit; 0.01" would need a step near 20 s. Proposed Phobos
limit: 20", twice the estimate, about 1 m against its 20 m position limit. Keep every step under 120° of turn; the longest
allowed step for Jupiter would be about 3 h. The current validator's fixed 0.9996 dot-product test must become a per-body expected turn.

## 4. Size and acquisition

29 positions and 28 orientations, measured with real Mimas rows filling the position tracks and synthetic quaternions [C, `bench.mjs`]:

| Chunk | Binary | gzip | JSON | JSON gzip | Files/yr | 3 in memory |
|---|---:|---:|---:|---:|---:|---:|
| 1 day | 0.182 MB | 0.162 | 0.425 | 0.188 | 365 | 0.5 MB |
| **7 days** | **1.258 MB** | 1.107 | 2.944 | 1.294 | **53** | **3.8 MB** |
| 28 days | 5.023 MB | 4.416 | 11.760 | 5.151 | 14 | 15.1 MB |

Year: positions 54.2 MB, orientation 11.2 MB, **65.5 MB**; a uniform 600 s step would take 120 MB. `public/` is 66 MB today.
Gzip saves only 12% and the documented local server does not apply it, so skip it. At the current ×600 speed a week lasts 17 minutes.

**Horizons rows.** I found no per-request row limit in the [manual](https://ssd.jpl.nasa.gov/horizons/manual.html) or the API page; TLIST is capped at 10,000 times [D].
52,561 rows, a full year at 10 min, worked in one request: 10.3 MB, 21.3 s [C]. Larger requests are [U] and not needed.

| Requests for the year | Count |
|---|---:|
| Positions at production steps, 29 bodies | 29 |
| Withheld positions, 29 bodies | 29 |
| Moons directly from the Sun, 21 bodies | 21 |
| Earth axes, production and withheld | 6 |
| +X and +Z axes of the other 27 oriented bodies, about 144 epochs each | 54 |
| **Total** | **139, serial, about 15–20 min** [I from measured times] |

Raw responses would add about 240 MB to `cache/` [I]. This study made 41 serial requests, 2.5 s apart, no errors.

## 5. Runtime cost, Node 26 on Apple M5

**These are Node figures, not browser FPS.** Another agent was running; repeats are shown.

| Work | Result |
|---|---|
| Sample 29 positions + 28 matrices, random seek, real `sky.wasm` | 6.1–6.6 µs per frame over 15 runs; slowest single frame 0.16 ms |
| Fetch, SHA-256 and finite scan of a weekly file, local HTTP | median 2.0–2.1 ms, p95 2.2–2.9, max 5.0 (3 × 60) |
| `JSON.parse` of the same week | 3.4–3.5 ms median |
| 3 weekly files in memory | 3.8 MB outside the JS heap; one JSON week adds 1.26 MB to the heap |

Sampling is under 0.1% of a 20 ms frame. Rendering 29 bodies is the real risk, and only the browser test can settle it.

## 6. Behaviour

- **Seams.** Each file stores both boundary knots, so neighbours share identical values. A time exactly on a boundary belongs to the later file:
  at 51 of 51 Mimas seams that gave the stored knot exactly, while the earlier file differed by at most 1e-6 mm [C].
- **Integrity.** A manifest lists byte length and SHA-256 per file, plus body, center, solution, frame, step and units. A flipped bit was caught by the
  hash but still passed the finite-number check [C], so the hash is required.
- **Missing or bad file.** Reject the whole week, pause the clock at the last valid time, say which dates are unavailable and offer a retry. Never extrapolate
  or show some bodies from another time. The rest of the explorer keeps working.
- **Seek.** State is a function of the TDB second only. The clock moves after the needed file is verified; a newer seek cancels an older one.
- **Eviction.** Keep previous, current and next; drop the farthest first. The 24 h trails can cross a seam, so they need the neighbour, which this covers.
- **Time display.** TDB is authoritative. UTC = TDB − 69.184 s, ignoring a term under 2 ms. [IERS Bulletin C 72](https://hpiers.obspm.fr/iers/bul/bulc/bulletinc.dat)
  confirms no leap second at the end of December 2026 [D]; June and December 2027 are not announced. Label UTC "assumes no new leap second".
- **Reset to now.** Convert the device clock to TDB; enable only inside the window, otherwise disable and give the covered dates. It depends on the device clock.

## 7. Budgets and validation

| Budget | Proposed | Evidence so far |
|---|---|---|
| Data in `public/` | ≤ 70 MB | 65.5 MB |
| Ephemeris bytes at startup | ≤ 1.5 MB (manifest + one week) | 1.26 MB + manifest [U] |
| Weekly file | ≤ 1.3 MB | 1.258 MB |
| Files in memory | 3, ≤ 4 MB | 3.8 MB |
| Load and verify a week, local, in Chrome | p95 ≤ 50 ms | 2.9 ms in Node |
| Seek to an uncached date, local, in Chrome | p95 ≤ 150 ms | [U] |
| Sampling per frame, in Chrome | p95 ≤ 0.5 ms | 0.007 ms in Node |
| Frames, startup, heap | owner's figures in the [record](README.md) | [U] |

**Withheld plan for SS-06B**
1. Positions: a separate request per body at a 439-minute step, 1,198 rows across the year. It is prime to every knot step, so it covers all orbit phases and
   (for 600 s) about 1,078 non-knot times. Report maximum, RMS and velocity per body.
2. Composition: the 21 moons directly from the Sun on the same times, against parent + moon. Limit: the sum of the two limits.
3. Orientation: Horizons axes against SPICE-built quaternions at about 144 epochs, 0.01" (Phobos 20"). For Earth, a separate
   439-minute Horizons set, plus the ITRF93 kernel to 26 Mar 2027 at the existing 0.1" gate.
4. Edges: both ends, all 52 seams from each side, one step outside each end, 32 seeded seeks compared with direct loads.
5. Faults: missing, truncated, bit-flipped, swapped and wrong-solution files; eviction followed by return gives identical values.
6. The existing one-day fixtures must still pass.

Items 1 to 3 share JPL's models with production, so they test our processing, not nature. The orientation check uses different software from production; the position check does not.

**Licence.** Credit NASA/JPL Horizons and NAIF, and state that values were derived. [JPL's fair-use policy](https://ssd-api.jpl.nasa.gov/doc/) requires serial, cached
requests with product, version and contact, and forbids embedding the API in a website. It sets no data licence, so recheck before publishing. Kernels are not shipped ([NAIF rules](https://naif.jpl.nasa.gov/naif/rules.html)).

## 8. Owner decisions

1. Approve the weekly binary design and its 65.5 MB in `public/`, plus about 240 MB of raw cache.
2. Approve Horizons, not the NAIF file, for Earth after 26 Mar 2027, with the label in section 2.
3. Approve the 18 moon limits in section 3.
4. Approve a 20" orientation limit for Phobos only; the others keep 0.01".
5. Approve building orientation from cached SPICE kernels (Earth from Horizons), with Horizons as the check. This swaps their SS-03 roles.
6. Approve about 139 serial Horizons requests and the budgets in section 7.

## 9. Unverified and reproduction

Browser timings, startup, heap and seek; Horizons sites on the new moons; year-long direct tests of bodies outside the table in section 3
(estimates only); behaviour if IERS announces a leap second; whether `merged` files differ from NAIF's.

    HORIZONS_CONTACT=... python3 tasks/SS-06A/fetch.py CACHE          # 41 requests, about 5 min
    .sky-tools/spice/venv/bin/python tasks/SS-06A/sample.py CACHE      # limits and steps; add any word for interpolation errors
    .sky-tools/spice/venv/bin/python tasks/SS-06A/orient.py            # offline
    .sky-tools/spice/venv/bin/python tasks/SS-06A/eop.py BULLETIN_A
    .sky-tools/spice/venv/bin/python tasks/SS-06A/earth_tail.py CACHE BULLETIN_A
    node --expose-gc tasks/SS-06A/bench.mjs CACHE
    node tasks/SS-06A/load.mjs CACHE EMPTY_DIR

Raw benchmark responses were kept in temporary storage, not in the project.
