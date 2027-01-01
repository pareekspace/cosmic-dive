# SS-03 · pre-implementation research and numerical gates

Researched 2026-12-30. Verdict: **PASS for design**. The literal roadmap gate "compare with
authoritative SPICE results" needs the downloads in section 8 or an owner amendment.
Marks: **[C]** computed here, **[D]** documented by the source, **[I]** inferred, **[U]** unverified.
No kernels or packages were downloaded. Nine serial Horizons text queries were made.

## 0. Main finding

Horizons can return the body-fixed axes directly, with no SPICE. A surface point given as the
*target* and the body center as *observer* yields a geometric, body-fixed vector in ICRF at each
TDB epoch. No light time or aberration is involved. Three such points give the rotation matrix.
All three bodies returned 289 rows (5 min) over the whole window, both endpoints included.

## 1. Models

Direction used throughout: `v_body = M · v_ICRF`; the rows of M are the body axes in ICRF.
`M = R3(W) · R1(90° − Dec) · R3(90° + RA)`. Its transpose takes body to ICRF. This is what
[pxform_c](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/cspice/pxform_c.html)
("from" J2000, "to" the body frame) returns; `et` is TDB seconds past J2000 [D].
Here `et = (JD − 2451545.0) × 86400`: start **851774400**, end **851860800**. No leap-second kernel
is needed. Text PCK: RA/Dec in TDB Julian centuries T, W in TDB days d
([PCK Required Reading](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/pck.html)) [D].

**Current IAU report.** Archinal et al. 2018, "Report of the IAU WGCCRE: 2015",
[doi:10.1007/s10569-017-9805-5](https://doi.org/10.1007/s10569-017-9805-5), with a
[2019 correction](https://www.usgs.gov/publications/correction-report-iau-working-group-cartographic-coordinates-and-rotational-elements).
I found no newer main report. The [2021–2024 WG report](https://www.iau.org/static/science/scientific_bodies/working_groups/100/wg-ccre-triennial-report-2021-2024.pdf)
says the next one was delayed. Absence of a newer report is a search result, not proof.
The paper itself was not readable (paywall redirect; USGS mirror unreachable).

| Frame | Source | Difference from best available, this window |
|---|---|---|
| ITRF93 | Binary Earth PCK; Horizons Earth sites | Reference |
| IAU_EARTH | Text PCK | **311.6″ = 0.0866° = 9.64 km** [C]. NAIF quotes ~0.06°, ~6 km [D] |
| MOON_ME (DE421-aligned) | Horizons lunar sites; DE440 PCK + FK | Reference |
| MOON_PA | DE440 PCK | 103.9″ = 0.875 km from ME [C from D angles] |
| IAU_MOON | Text PCK | **9.87–9.91″ = 0.0028° = 83 m** [C]. NAIF 2000–2020: mean 0.0025°, worst 0.0051° [D] |
| IAU_MARS 2015, all terms | pck00011; Horizons | <0.00001″ from Horizons [C] |
| IAU_MARS 2015, long-period terms only | as above, truncated | 0.63″ = 10 m [C] |
| IAU_MARS 2009 | pck00010, mars_iau2000_v1 | 9.42″ = 155 m from the 2015 model [C] |
| Mars Konopliv 2026 | mars_konopliv_2026_v1.tpc | [U]: needs the kernel or paper |

NAIF accuracy figures: [Earth/Moon PCK tutorial](https://naif.jpl.nasa.gov/pub/naif/self_training/individual_docs/A6_lunar-earth_pck-fk.pdf).

**Coefficients (degrees).** I did not open the `.tpc` files. The Earth, Moon and Mars long-period values below come from a
[secondary transcription](https://sources.debian.org/data/main/p/pluto-lunar/0.0~git20180825.e34c1d1-1/cospar.txt);
the Mars long-period values also match Table 9 of [arXiv:2309.02220](https://arxiv.org/pdf/2309.02220).
Compare with the kernel before any runtime use.

- Earth: RA = −0.641T; Dec = 90 − 0.557T; W = 190.147 + 360.9856235d. No nutation terms.
- Moon: RA = 269.9949 + 0.0031T − 3.8787 sinE1 − 0.1204 sinE2 + 0.0700 sinE3 − 0.0172 sinE4
  + 0.0072 sinE6 − 0.0052 sinE10 + 0.0043 sinE13
- Moon: Dec = 66.5392 + 0.0130T + 1.5419 cosE1 + 0.0239 cosE2 − 0.0278 cosE3 + 0.0068 cosE4
  − 0.0029 cosE6 + 0.0009 cosE7 + 0.0008 cosE10 − 0.0009 cosE13
- Moon: W = 38.3213 + 13.17635815d − 1.4e−12d² + 3.5610 sinE1 + 0.1208 sinE2 − 0.0642 sinE3
  + 0.0158 sinE4 + 0.0252 sinE5 − 0.0066 sinE6 − 0.0047 sinE7 − 0.0046 sinE8 + 0.0028 sinE9
  + 0.0052 sinE10 + 0.0040 sinE11 + 0.0019 sinE12 − 0.0044 sinE13
- E1..E13: 125.045 − 0.0529921d; 250.089 − 0.1059842d; 260.008 + 13.0120009d;
  176.625 + 13.3407154d; 357.529 + 0.9856003d; 311.589 + 26.4057084d; 134.963 + 13.0649930d;
  276.617 + 0.3287146d; 34.226 + 1.7484877d; 15.134 − 0.1589763d; 119.743 + 0.0036096d;
  239.961 + 0.1643573d; 25.053 + 12.9590088d
- Mars 2015: RA = 317.269202 − 0.10927547T + 0.419057 sin(79.398797 + 0.5042615T);
  Dec = 54.432516 − 0.05827105T + 1.591274 cos(166.325722 + 0.5042615T);
  W = 176.049863 + 350.891982443297d + 0.584542 sin(95.391654 + 0.5042615T), plus the terms below.
- Mars 2009: RA = 317.68143 − 0.1061T; Dec = 52.88650 − 0.0609T; W = 176.630 + 350.89198226d.

Mars 2015 small terms. I supplied these **from memory** as a test, so their text is [U]. The full series
reproduced Horizons at five epochs to <0.00001″, which supports them numerically over this day only:

- RA: 0.000068 sin(198.991226 + 19139.4819985T) + 0.000238 sin(226.292679 + 38280.8511281T)
  + 0.000052 sin(249.663391 + 57420.7251593T) + 0.000009 sin(266.183510 + 76560.6367950T)
- Dec: 0.000051 cos(122.433576 + 19139.9407476T) + 0.000141 cos(43.058401 + 38280.8753272T)
  + 0.000031 cos(57.663379 + 57420.7517205T) + 0.000005 cos(79.476401 + 76560.6495004T)
- W: 0.000145 sin(129.071773 + 19140.0328244T) + 0.000157 sin(36.352167 + 38281.0473591T)
  + 0.000040 sin(56.668646 + 57420.9295360T) + 0.000001 sin(67.364003 + 76560.2552215T)
  + 0.000001 sin(104.792680 + 95700.4387578T)

**Moon frames.** DE440 and DE441 were fit to the same data; DE441 omits core–mantle damping and is the less
accurate near the present ([Park et al. 2021](https://ssd.jpl.nasa.gov/doc/Park.2021.AJ.DE440.pdf)) [D].
NAIF lists no DE441 lunar PCK; DE440 is the matching choice. Park eq. 19:
`r_ME421 = Rx(−0.2785″) Ry(−78.6944″) Rz(−67.8526″) r_PA440`. The paired frame kernel is now
`moon_de440_250416.tf` ([readme](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/fk/satellites/aareadme.txt)),
although the PCK comment still names the 200625 version. The
[Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html) says lunar sites use the DE421 mean-Earth
frame and that PA is unavailable [D]. Horizons is 9.9″ from IAU_MOON, not ~104″, which confirms ME [C].
The ME-DE421 versus ME-DE440 difference on this date is [U].

**Mars.** The Horizons manual does not name its Mars model, but the numbers identify IAU 2015 [C].
The IAU 2015 parameters carry uncertainties of several tens of mas (<1 m) at epoch and several mas/yr
(arXiv:2309.02220 §7.2) [D]. NAIF issued the Konopliv 2026 kernels on 2026-10-03
([readme](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/aareadme.txt)). I could not find the paper.

## 2. Coverage and Earth-orientation status

[NAIF directory](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/), sizes from HTTP headers:

| File | Coverage | Bytes |
|---|---|---|
| earth_latest_high_prec.bpc = earth_000101_270327_261229.bpc | 2000-01-01 to 2027-03-27 | 5,187,584 |
| earth_2026_260806_2126_predict.bpc | 2026 to 2126, low accuracy | ~18M |
| earth_1962_260806_2126_combined.bpc | 1962 to 2126 | ~30M |
| earth_620120_260806.bpc | history, ends before this window | ~12M |
| moon_pa_de440_200625.bpc | 1549-12-31 to 2650-01-25 | 12,863,488 |

- **Earth is predicted for almost the whole window.** The [comment file](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/earth_latest_high_prec.cmt)
  gives the last datum as 2026-12-29 00:00:00 UTC, i.e. 00:01:09.184 TDB. The first ~69 s are data-based,
  the rest is a prediction of up to one day. Horizons agrees: `EOP file: eop.261229.p270327`,
  data-based to 2026-DEC-29, predicts to 2027-MAR-26.
- The latest file is replaced at least twice a week. Pin the dated name and hash. A later fetch will differ slightly.
- Stated accuracy is "several microradians" (3 µrad = 0.62″ = 19.7 m per 6378 km radius).
- Offset: TDB − UTC = 32.184 + 37 = **69.184 s**, ignoring a periodic term under 2 ms. No leap second at
  the end of December 2026 ([IERS Bulletin A, 24 Dec 2026](https://datacenter.iers.org/data/latestVersion/bulletinA.txt)).
- Bulletin A predictions: UT1−UTC −0.12059 s (29 Dec) and −0.12224 s (30 Dec); x 0.0739→0.0733″,
  y 0.3591→0.3602″. Its formula gives a UT1 error of ~1 ms, or 0.014″ (0.45 m).
- ITRF93 uses IAU 1976 precession, IAU 1980 nutation with corrections, UT1 and polar motion. TDB drives
  precession and nutation; UT1 drives the spin.

| Mistake | Size at Earth's equator |
|---|---|
| Treating TDB as UTC | 1040.6″ = 0.289° = 32.2 km [C] |
| Ignoring UT1−UTC | ~1.8″ = 56 m |
| Ignoring polar motion | ~0.37″ = 11 m |
| Ignoring nutation corrections | ~0.05″ = 1.6 m [C] |

## 3. References and independence

**SPICE.** [spiceypy 8.5.0](https://pypi.org/project/spiceypy/), MIT, Python ≥3.10. It was uploaded today;
8.4.0 (2026-11-11) is the more settled pin. The 8.5.0 cp313 arm64 wheel is 1,987,835 bytes. It needs numpy
(2.6.0 cp313 arm64: 5.9–11.4 MB). The system Python is 3.9.6, but Homebrew `python3.13` is present, so a
project-local venv would work. The bundled CSPICE version is not stated: check `tkvrsn('TOOLKIT')`.
pck00011 needs N0067 or later. Alternative: [CSPICE for Apple silicon](https://naif.jpl.nasa.gov/pub/naif/toolkit/C/MacM1_OSX_clang_64bit/packages/cspice.tar.Z), 42,047,289 bytes compressed.

**Horizons query (works today, API 1.2).** `EPHEM_TYPE=VECTORS`, `CENTER='500@399'`,
`COMMAND='c: 0,6378.137,0@399'` (E-longitude, distance from axis km, height km), `REF_SYSTEM=ICRF`,
`REF_PLANE=FRAME`, `VEC_CORR=NONE`, `TIME_TYPE=TDB`, `OUT_UNITS=KM-S`, `VEC_TABLE=1`, `CSV_FORMAT=YES`,
`START_TIME=JD2461403.5`, `STOP_TIME=JD2461404.5`. X axis `c: 0,R,0`; Z axis `c: 0,0,R`; third axis
`c: 90,R,0`. R = 6378.137 (399), 1737.4 (301), 3396.19 (499).
**Trap:** Mars sites are *west*-positive. East 90° is `c: -90,R,0@499`; I used −270 and got W 90°.
Earth and Moon are east-positive. In every case Z × X matched the third axis with the expected sign [C].

Quantities 14, 15 and 32 also give sub-observer, sub-solar and pole angles, but 14 and 15 include light time
and are planetodetic. Use them only as a coarse sanity check; the site vectors are better.

| Check | Shares with production (Horizons) | Independent of |
|---|---|---|
| Withheld Horizons epochs | Everything | Interpolation only |
| SPICE ITRF93 / MOON_ME / IAU_MARS | JPL EOP, DE solution, IAU model | Software and query path |
| Earth from IAU 1976/80 + IERS Bulletin A | Precession–nutation theory | JPL EOP series, software |
| Mars analytic IAU 2015 | Model | Software |
| IAU_MOON series | Lunar ephemeris heritage | Implementation; coarse, ~10″ |
| Texture landmarks | Nothing | Everything; coarse, ~0.2–0.5° |

The third check was run here: a 15-term nutation series with Bulletin A values agrees with Horizons to
**0.009–0.014″** at four epochs across the day [C]. My nutation amplitudes were from memory [U];
agreement supports them, but a production test should take them from the IERS Conventions.
None of these is an independent measurement of the bodies.

**Orientation sanity values (geometric, planetocentric, °E / °N)** [C], from the Horizons axes and repo positions:

| TDB s | Earth sub-solar | Moon sub-Earth | Moon sub-solar | Mars sub-solar |
|---|---|---|---|---|
| 0 | −179.265, −23.238 | 7.181, 2.671 | −60.408, −1.071 | 57.304, 16.601 |
| 43200 | 0.796, −23.209 | 7.420, 3.388 | −66.481, −1.060 | −117.921, 16.675 |
| 86400 | −179.144, −23.179 | 7.556, 4.047 | −72.555, −1.050 | 66.853, 16.748 |

Midnight TDB with the Sun near 180° longitude, December declination, and a small lunar libration are all as expected.

## 4. Textures

**Documented** ([Solar System Scope](https://www.solarsystemscope.com/textures/)): equirectangular, based on
NASA elevation and imagery, Earth partly from Blue Marble, CC BY 4.0. **Not documented:** central meridian,
direction, latitude type, body frame. Everything below is therefore inferred from the pixels.

**Inferred convention, all bodies:** longitude 0° at the image center, left edge 180°W, east to the right,
north up. `u = lonE/360 + 0.5`, `v = 0.5 − lat/180`. With a body-fixed normal the existing `uv()` is already right
and **`spin` must become 0**. Earth's present 0.16 is a 57.6° offset with no physical basis.

Pixels are x, y in the local file. "Seen" is my inspection of marked crops, or a scan of the coastline where noted.

| Body, feature | Published lat, lon E | Expected px | Seen |
|---|---|---|---|
| Moon, Tycho | −43.31, −11.36 ([ref](https://the-moon.us/wiki/Tycho)) | 959.4, 758.4 | Crater and central peak, within ~2 px |
| Moon, Copernicus | 9.62, −20.08 ([ref](https://en.wikipedia.org/wiki/Copernicus_(lunar_crater))) | 909.8, 457.3 | Centered in crater, within ~2 px |
| Moon, Tsiolkovskiy (far side) | −20.4, 129.1; [ref](https://en.wikipedia.org/wiki/Tsiolkovskiy_(crater)) gives −20.38, 128.97 | 1758.4, 628.1 | On dark floor beside bright peak, within ~3 px |
| Mars, Olympus Mons | 18.65, 226.20 ([ref](https://en.wikipedia.org/wiki/Olympus_Mons)) | 262.8, 405.9 | Caldera within ~3 px |
| Mars, Arsia Mons | −8.35, −120.09 ([ref](https://en.wikipedia.org/wiki/Arsia_Mons)) | 340.8, 559.5 | In caldera, ~5 px north-east of its center |
| Mars, Lyot | 50.8 graphic → 50.47 centric, 29.3 ([ref](https://en.wikipedia.org/wiki/Lyot_(Martian_crater))) | 1190.9, 224.9 | Ring centered within ~1 px |
| Earth, Cape Agulhas | −34.833, 20.000 ([ref](https://en.wikipedia.org/wiki/Cape_Agulhas)) | 4551.1, 2840.6 | Scan: southernmost land at −34.783, 19.929 |
| Earth, Pointe des Almadies | 14.741, −17.530 ([ref](https://en.wikipedia.org/wiki/Pointe_des_Almadies)) | 3697.1, 1712.6 | Scan: westernmost land at 14.744, −17.468 |
| Earth, Ponta do Seixas | −7.149, −34.797 ([ref](https://en.wikipedia.org/wiki/Ponta_do_Seixas)) | 3304.2, 2210.7 | Scan: easternmost land at −7.053, −34.827 |

Published positions are secondary: the USGS Gazetteer pages failed certificate checks. Recheck them there before acceptance.
Night lights match the same convention: Cairo, Delhi, Chicago, Perth and Honolulu all fall on bright clusters.
The cloud map has no landmarks, so its registration cannot be verified; it is illustrative.

**Latitude type.** Earth coastline latitude fits geodetic (−34.83) better than geocentric (−34.65). Lyot suggests
Mars is planetocentric: planetographic would sit ~1.9 px higher. One crater at ~1 px precision is weak evidence.
Worst-case effect if wrong: 0.19° on Earth, 0.34° (~1.9 px, ~20 km) on Mars, zero on the spherical Moon.
**Moon ME or PA** cannot be told apart: 104″ is 0.16 px. Use ME, the cartographic standard.
Texel size: 633″ for 2k maps, 316″ for Earth at the 4096 runtime limit. Textures, not the rotation model, limit visible accuracy.

## 5. Implementation options

| Option | For | Against |
|---|---|---|
| a. Analytic at runtime | Small; exact for Mars | Earth 9.6 km or a full EOP/nutation chain; Moon 83 m; three code paths |
| **b. Offline quaternions, 600 s knots, slerp** | One engine for all bodies; same grid, clock and rejection rules as positions | Bound to the window |
| c. Mix | Mars could cover any date | Two engines, more tests, no benefit in this window |

**Recommendation: b, from Horizons body-fixed axes.** It follows the existing acquisition pattern (raw JSON in
`cache/jpl`, query and SHA-256 recorded, offline build) and leaves SPICE as a separate check.

Slerp error at 600 s, against withheld Horizons midpoints (144 per body) [C]:

| Body | Rotation per 600 s | Slerp max | Normalized-lerp departure from slerp |
|---|---|---|---|
| Earth | 2.5068° | 0.00030″ (9 mm) | 0.069″ |
| Moon | 0.0915° | 0.000011″ (0.1 mm) | <0.00001″ more |
| Mars | 2.4367° | 0.0000038″ (0.06 mm) | 0.064″ |

Earth's 0.0003″ is not interpolation error. It is ±20 µs rounding of Horizons' double-precision Julian Date
(correlation 0.99999 with predicted rounding) [C]. The true slerp error is smaller.

**Test trap:** normalized lerp equals slerp exactly at midpoints, so a 5-minute reference cannot detect it.
Withhold at 180 s, as in SS-02 (fractions 0.1 to 0.9). I did not test those fractions against Horizons.

Implementation notes:
- Slerp and quaternion-to-matrix in Blood/WASM (f64), one export for all bodies. Confirm that the installed
  Blood provides the inverse trigonometry needed. JS passes a mat3 to the shader.
- In the shader, use the body-fixed normal only for `uv`. Keep the ICRF normal for light, rim and glint.
- Pick the shorter arc (flip sign if the dot product is negative) and normalize. Reject times outside [0, 86400].
- Float32 in the shader adds ~0.02″ (<0.01 px).
- The `atan` seam moves to 180° longitude and will rotate into view. Check for a mipmap line there.
- Bodies other than these three keep their present mapping. Phobos and Deimos stay unrotated.

## 6. Proposed fixed tolerances

Closest zoom is 1.045 radii, focal length 1.13 × canvas height H. At the sub-camera point one arcsecond is
0.13 px (H = 1080), 0.26 px (2160) or 0.50 px (4096 maximum).
One arcsecond on the surface: Earth 30.9 m, Moon 8.4 m, Mars 16.5 m.

| Gate | Earth | Moon | Mars | Rationale |
|---|---|---|---|---|
| **A. Software:** knots, endpoints, withheld 180 s, vs same-source Horizons | ≤0.01″ | ≤0.01″ | ≤0.01″ | ~30× the reference noise; 0.005 px; fails normalized lerp |
| Same, surface | 0.31 m | 0.08 m | 0.16 m | |
| **B. Cross-implementation:** SPICE | ≤0.1″, same dated EOP | ≤1″ | ≤0.01″, pck00011 | Moon allows for the unquantified ME-DE421/DE440 difference |
| **C. Independent recomputation** | ≤0.1″, IERS Bulletin A | ≤20″, IAU_MOON | ≤0.01″, analytic | Moon limit is NAIF's worst case, 0.0051° |
| **D. Physical accuracy to state in the UI** (not a test) | ~1″, 31 m, predicted | ~1″ [I] | ~0.1″ + model choice [I] | 1″ ≤ 0.5 px |
| **E. Landmarks** | ≤0.25° | ≤0.5° | ≤1° | Pixel and feature-definition limits |

Matrices: orthonormality ≤1e−12 and |det − 1| ≤1e−12 in f64. Spin about +Z: Earth and Mars positive (~+15.04 and
~+14.62 °/h), Moon +0.549 °/h. A mirrored map or transposed matrix fails gate E.
Gates A to C show software agreement. Only D concerns physical truth, and it rests on published figures.
If gate B fails for the Moon, investigate and report; do not raise the limit.

## 7. Licence and attribution

- **Kernels:** NAIF permits redistribution if unmodified. Modified kernels need a new name and changed attribution.
  Mirroring the Toolkit needs clearance; including its modules in a tool is allowed ([rules](https://naif.jpl.nasa.gov/naif/rules.html)).
  Recommendation: do not ship kernels; record URL, size and SHA-256.
- **Horizons values:** the [service policy](https://ssd-api.jpl.nasa.gov/doc/) sets no data licence. It requires serial, cached
  requests and a User-Agent with product, version and contact. My queries used a generic agent without contact details.
  Credit NASA/JPL Horizons, API 1.2, and the EOP file name.
- **Derived quaternions:** I found no restriction, but also no explicit grant. State the source and that values were derived.
- **Textures:** CC BY 4.0, credit Solar System Scope; reprojection is a change to be noted. spiceypy is MIT.

## 8. Owner decisions and downloads

1. **Production source.** Recommend Horizons body-fixed axes, quaternions at 600 s, slerp.
2. **SPICE check.** Recommend approving it as an offline, test-only tool. Without it, the roadmap wording is unmet
   unless you accept Horizons as the authoritative transform.
3. **Predicted Earth orientation.** Recommend accepting it, labelled "predicted, EOP 2026-12-29". Refreshing later
   would give observed values but change the data and require retesting.
4. **Mars model.** Recommend IAU 2015: current IAU standard and what Horizons uses. Konopliv 2026 is newer, but unassessed here.
5. **Moon frame.** Recommend mean Earth (ME), not PA.
6. **Textures.** Recommend accepting the inferred convention, labelled as inferred; clouds stay illustrative.
7. **Tolerances** in section 6.
8. **Horizons contact.** Recommend a project contact that you choose for the User-Agent.

**With no downloads beyond Horizons text:** the full design, gates A, C and E, and the visual work. Only gate B is missing.

| For gate B | Bytes | Purpose |
|---|---|---|
| https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/earth_000101_270327_261229.bpc | 5,187,584 | ITRF93 |
| https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/moon_pa_de440_200625.bpc | 12,863,488 | Lunar PA orientation |
| https://naif.jpl.nasa.gov/pub/naif/generic_kernels/fk/satellites/moon_de440_250416.tf | 19,478 | PA to ME frames |
| https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc | 131,226 | IAU_MARS, coefficient check |
| spiceypy wheel, cp313 arm64 (https://pypi.org/project/spiceypy/) | ~2 MB | pxform |
| numpy wheel, cp313 arm64 (https://pypi.org/project/numpy/) | 5.9–11.4 MB | spiceypy dependency |
| Optional: https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/mars_konopliv_2026_v1.tpc | 18,923 | Quantify decision 4 |

The dated Earth file may be removed when NAIF replaces it, so fetch it early or repin both it and the Horizons data.

**Not verified:** the WGCCRE tables and `.tpc` contents at source; Konopliv 2026 against IAU 2015; ME-DE421 against ME-DE440;
Gazetteer coordinates; cloud registration; the CSPICE version inside the wheel.
Scratch scripts and responses were temporary; production must fetch and hash its own inputs.
