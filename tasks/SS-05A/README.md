# SS-05A — Jupiter satellite system (shared requirements for SS-05B and SS-05C)
Status: ACCEPTED by Amit on 2026-12-31, visual and device gates open (v1, no repairs) · owner authorized 2026-12-31.
Dependency: SS-04B v2 `206b518e` ([record](../SS-04B/README.md)), tester PASS and reviewer APPROVED; the regression baseline.
Lead: developer; independent tester and reviewer. At most two repair cycles per task.

**Scope.** SS-05A: Io 501, Europa 502, Ganymede 503, Callisto 504. SS-05B: Mimas 601, Enceladus 602, Tethys 603,
Dione 604, Rhea 605, Titan 606, Iapetus 608. SS-05C: Ariel 701, Umbriel 702, Titania 703, Oberon 704, Miranda 705,
Triton 801, Nereid 802. Window and grid unchanged: 2026-12-29 to 30 TDB, 145 knots at 600 s. No long coverage (SS-06B),
no control redesign (SS-07), no ring changes, no Gaia or Blood science changes.

**Design.** Make satellite handling generic once, in SS-05A: parent, radii, source solution and surface come from data,
not from Mars-specific code. Trail, marker and heliocentric-arc distances scale with each system (they are fixed for
Mars and the Moon today; Callisto, Titan, Iapetus and Nereid orbit beyond them). SS-05B and SS-05C should then be mainly data.

**Science**
- Positions: Horizons API 1.2, geometric ICRF, km and km/s, TDB, moon relative to its parent planet center.
  Expected solutions (2026-12-31): jup365_merged, sat441l, ura184_merged, nep098_merged. Stop on any other.
- Independent references: separate 3-minute queries relative to the parent, and directly relative to the Sun (500@10).
- Orientation: built from cached SPICE pck00011 (owner decision, 2026-12-31) and checked against Horizons body-fixed
  axes. Whether Horizons accepts sites on these moons is unverified: test one first. If it does not, stop and report.
  Nereid has no IAU model: unrotated and labelled so. Phobos and Deimos stay unrotated.
- Surfaces: plain neutral spheres labelled illustrative (owner decision). No lunar map on the new moons.
- Radii from the same sources, recorded; volume-equivalent sphere where axes differ.

**Fixed limits (never loosen)** — parent-relative 3D position, maximum, off-knot, in mm
([basis](../SS-06A/research.md): larger of 10 mm or twice the pre-fit cubic Hermite estimate at 600 s)

| Moon | mm | Moon | mm | Moon | mm |
|---|---:|---|---:|---|---:|
| Io | 837 | Enceladus | 1320 | Ariel | 89.7 |
| Europa | 85.1 | Tethys | 439 | Umbriel | 17.5 |
| Ganymede | 10 | Dione | 129 | Titania | 10 |
| Callisto | 10 | Rhea | 24.1 | Oberon | 10 |
| Mimas | 5100 | Titan | 10 | Triton | 10 |
| Miranda | 620 | Iapetus | 10 | Nereid | 10 |

- Sun-centered: moon limit plus the parent's SS-04A limit (Jupiter 3, Saturn 5, Uranus 8, Neptune 10 mm).
- Knots and endpoints reproduce the parsed source values. Orientation 0.01"; matrices 1e-12. Report RMS and velocity error.

**Acceptance**
- [ ] Search by name and ID, focus, pick, tracking, trails, markers, parent label and shared clock for every moon.
- [ ] Reject missing, swapped, wrong-parent, wrong-solution or malformed tracks; no extrapolation or fallback.
- [ ] Existing bodies bit-identical; full regression suite and flight route on the final candidate; zero GL errors.
- [ ] Inspector shows parent, solution, radius source and illustrative surface. Do not claim a complete moon list.
- [ ] Layout page at 2x density; labels and navigation usable with the added bodies.
- [ ] Owner visual, physical-device and other-browser gates stay pending.

## Candidate v1
[Manifest](v1/candidate.txt), 453 files, SHA-256 `1eaf23ed67ae136a2773dea19729904728296919b833ce7930470bc0314a1906`.
Reproduce with `ruby --disable-gems tasks/SS-05A/candidate.rb`. It also lists older raw responses that earlier manifests omitted.
Developer choices for review: the new moons appear in the dock only while Jupiter's system is in focus; Jupiter's
heliocentric arc starts at 5 instead of 2 million km so that Callisto's trail fits.

**v1 verdicts, 2026-12-31:** tester [PASS](v1/test/README.md), reviewer [APPROVED](v1/review.md), full mandatory suite.
Worst off-knot error relative to Jupiter / the Sun (mm): Io 420 / 420, Europa 38.4 / 38.4, Ganymede 3.87 / 3.99,
Callisto 0.26 / 0.40. Orientation at most 0.00001" from Horizons and SPICE. Software agreement, not physical accuracy.
Accepted limitations: at 375 px width Callisto's orbit does not fit (SS-07); the dock overflows without a visible
scrollbar when Jupiter is in focus (SS-07); a single stored position wrong by 1 km is accepted, 10 km is refused
(SS-06B must verify SHA-256 in the viewer and test one altered knot). Not run: check_sample.py (no Gaia change).
Owner visual review, physical devices and other browsers remain pending.
