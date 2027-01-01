# Cosmic Dive

Serve the prebuilt [public directory](public/) with
`python3 -m http.server 8765 --bind 127.0.0.1 --directory public` and
[open the explorer](http://127.0.0.1:8765/). No remote service or API key is
needed at runtime. Use HTTP rather than opening the file directly.

- Each load starts in Clean View. Press **C** or double-tap the scene on a
  touchscreen to show or hide controls. **/** shows controls and focuses search.
  Labels and status messages remain available. A single touch selects after a
  brief pause to allow a second tap. Mouse clicks select immediately.
- Drag or use arrows to orbit, pinch/scroll or use +/− for range, H for Earth,
  O for the planetary overview, N for nearby stars, R to refocus and F for browser fullscreen. Fullscreen needs
  a user gesture. Choose destinations in the scrollable dock, on labels,
  or by typing / and searching by name or JPL ID.
- Gaia DR4 is on by default. Disable it in Layers for the illustrative
  panorama. Drag to orbit; click a point or search a complete
  source ID such as 4736335727523486336. Inspect the record in Catalog details.
  The sample spans all 768 order-3 HEALPix cells, with observed parallax ≥12 mas.
  [The independent 3D atlas](public/gaia.html) retains the original measurements,
  uncertainties, selection and full query. See [Gaia notes](GAIA.md).
- [WebGL benchmark](public/benchmark.html) and [Canvas benchmark](public/canvas.html)
  remain separate from the explorer.

## Scientific boundary and sources

The [snapshot](public/horizons.json) is a single epoch, **2026-12-29 00:00 TDB**,
not a live sky. [JPL Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html)
returned geometric ICRF vectors relative to the Sun's center (500@10), in km
and km/s, for the eight planet centers and Moon. The Sun is the coordinate
origin by definition, not a measured zero barycentric velocity. The
[retrieval script](acquisition/horizons.py) records each exact URL and response
SHA-256 and reuses the [raw responses](cache/jpl/). Run
`python3 acquisition/horizons.py` to regenerate the served snapshot. Preserve
the cache for reproducibility; Horizons can revise ephemerides.

Radii: [JPL planetary physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html)
(mean, not equatorial), [Moon Horizons header](cache/jpl/301.json) (volumetric
mean), [IAU 2015 B3 nominal solar radius](https://arxiv.org/abs/1510.07674).
One AU is 149,597,870.7 km. Details report vector norms, not observed or
light-time-corrected quantities. [Overview curves](public/orbits.js) except Earth and Mars use
instantaneous test-particle conics derived from r,v and
[JPL solar GM](https://ssd.jpl.nasa.gov/astro_par.html); they ignore planet masses,
perturbations and future evolution. They are illustrative guides, not
trajectories. Markers/labels and destination thumbnails are not to scale.
Camera movement is not time evolution. The ruler shows transverse length
at the focus plane (range × CSS pixels / focal length in CSS pixels).
Flight uses logarithmic range and smooth center translation. The neighborhood
overview looks toward the Sun from at least 10 pc; stellar arrivals stop at
0.025 pc from the target. Neither the luminous point nor its color is a
resolved stellar surface. Photometry remains the catalog observation.

Gaia barycentric axes and the heliocentric JPL frame are aligned for display,
approximating the barycenter as the Sun at stellar scales, not producing
precision apparent places. Camera translation is converted to pc for the
persistent float32 star buffer. The focused star is subtracted in double
precision before GPU upload, as are solar-system bodies. The [projection
test](public/verify-sky.html) includes an off-origin observer.

Curated SIMBAD identifications (position and proximity, not new catalog
measurements or an official cross-release identifier table):
[Proxima Centauri](https://simbad.cds.unistra.fr/simbad/sim-id?Ident=V645+Cen)
5853498713190525696, [Wolf 359](https://simbad.cds.unistra.fr/simbad/sim-id?Ident=V%2A+CN+Leo)
3864972938605115520, [Ross 128](https://simbad.cds.unistra.fr/simbad/sim-id?Ident=V%2A+FI+Vir)
3796072592206250624 and [61 Cygni A](https://simbad.cds.unistra.fr/simbad/sim-id?Ident=%2A++61+Cyg+A)
1872046609345556480. SIMBAD J2000 positions differ due to proper motion;
names are display aliases only. No absent sources are inserted.

[Blood/WASM](explorer/math.blood) subtracts camera coordinates in f64 before
projection and uses the shared [ICRS conversion](science/coordinates.blood)
for Gaia. The [browser UI and navigation](public/explorer.js) and
[replaceable WebGL2 host](public/renderer.js) use JavaScript and GLSL for
image decoding, textures, ray/sphere intersections and pointer interaction.
This explorer is not Blood-only. The original Blood benchmarks are unchanged
apart from routing. To rebuild with the [existing toolchain](README.md):
```sh
export PATH="$PWD/.toolchain/bin:/opt/homebrew/opt/llvm/bin:/opt/homebrew/bin:$PATH"
blood test explorer/
blood test science/
blood build explorer.root -o public/sky.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3
```
The shipped file was built in a scratch copy of science/ and explorer/ whose
workspace.blood is `Workspace { members: ["science", "explorer"] }`, without
package.lock.

Gaia DR4: ESA/Gaia/DPAC via Gaia@AIP (CC BY-NC 3.0 IGO), 100,000 selected sources at J2017.5. IDs remain
strings. No epoch propagation, aberration or extinction correction. G and BP−RP map to
compressed intensity and illustrative color. Inverse-parallax distances are
estimates. Missing measurements remain absent. See [release-specific credits](https://gea.esac.esa.int/archive/documentation/GDR4/Miscellaneous/sec_credit_and_citation_instructions/).

## Imagery credits

[Planetary textures, rings and Milky Way](https://www.solarsystemscope.com/textures/)
by Solar System Scope, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The [local maps](public/maps/) retain their original download names except
rings.png (2k_saturn_ring_alpha.png). Source URL pattern:
https://www.solarsystemscope.com/textures/download/ followed by the original filename.
Maps are resized at runtime, reprojected and shaded; Earth combines daylight,
cloud and city-light maps. Solar illumination uses the direction to the Sun.
The eight planets, the Moon and [the outer planets' moons](#outer-planet-satellites) except Nereid [rotate](#planet-and-moon-orientation). The Sun, Phobos
and Deimos keep fixed illustrative maps. Nereid has no IAU rotation model and is shown without rotation. For all bodies
appearance, atmosphere, clouds, shadows, exposure and colors are illustrative. These are not photographs
at the snapshot epoch. The default panorama is not astrometrically registered;
only the Gaia layer is keyed to catalog directions. Keep these credits
and license link with redistributed imagery.

## Time and coverage

Everything in the solar system runs on one clock: TDB seconds from **29 Dec 2026 00:00 to 30 Mar 2027 00:00
TDB**, 13 weeks (JD 2461403.5–2461494.5). The viewer opens at the start. Choose a date, move the slider within that
TDB day, or press **Play** or **Now**. The day buttons step by 86,400 seconds and stop at the coverage
limits. A typed date applies with Enter or on leaving the field; Escape restores the date of the clock. The last endpoint reads 24:00:00 on 29 March. Changing speed (1×, 60×, 600× by default,
3,600× or 86,400×) leaves the instant unchanged. A missing week pauses the advance while it loads.
Outside coverage the clock reports the problem and stops without extrapolation. Now is disabled, with
the reason in its tooltip, when the computer's time is outside coverage.

**Layers** controls the trails for the TDB day, separately from the illustrative planetary loops.
**Enhanced visibility** adds screen-sized rings for small moons. **True scale** removes them. Both keep
physical radii and distances. Each planet's moon switch hides its moon destinations, labels, trails,
markers and picking, leaving the physical disks. Search for a moon or refocus it to restore the system.
For wide orbits, zoom out from the parent and drag to change the viewing angle. Select a moon to center it.
Chevrons at the ends of the dock indicate more destinations in that direction.

- **UTC** is shown for reference: TDB − 69.184 s, from Horizons (daily values 69.1838–69.1856 s). It neglects
  periodic terms under 0.002 s and assumes no new leap second. In UTC, coverage is 28 Dec 2026 23:58:50 to 29 Mar 2027 23:58:50.
- **Files:** [the manifest](public/ephemeris/manifest.json) describes each body: solutions, step, query URL, hashes,
  limits, frame, and the pole and spin to expect. Each of 13 weekly files (1.22 MB, little-endian float64) holds the position and velocity
  rows and quaternions of all 29 bodies, with both of its ends. A week owns its first instant; the last also owns the end of coverage.
- **Trust:** the manifest's SHA-256 is pinned in [ephemeris.js](public/ephemeris.js), and the manifest holds those of the files. A plain-HTTP
  page on a local network has no `crypto.subtle`; there [sha256.js](public/sha256.js) computes the same digest. A missing or damaged week
  stops the clock at the last valid time with the reason. Play or a new date tries again.
- **Memory:** the week shown and its two neighbors, at most 3.7 MB. At a seam playback waits, visibly, if the next week has not arrived.
- **Steps:** positions at 600, 1200 or 1800 s and rotation at 600, 1800 or 3600 s, by body, chosen to keep the limits of the earlier
  tasks ([values](acquisition/ephemeris.py)). Trails and arcs always join 145 points, 600 s apart, over the TDB day shown.

Files that the viewer fetches (maps, catalog, WASM, JSON, weeks) are tried again after 150, 500 and 1,500 ms if the connection loses them. An HTTP error
or a wrong hash is final. Requests time out only when nothing has arrived for any
of them for ten seconds, so a slow connection starts late instead of failing. The browser loads
scripts and the style separately. If it reports a dropped connection during startup, the viewer reloads
up to three times, only if it can persist the count and distinguish HTTP errors. A script or style still
pending after ten seconds triggers a reload prompt. A late style failure leaves clock messages visible.
The viewer cannot recover a missing or stalled index.html itself. These protections do not cover the
atlas, coverage, benchmark or check pages.

The rebuild commands use a local Python 3.13 environment that is not in the repository. To set it up:

```sh
python3.13 -m venv .sky-tools/spice/venv
.sky-tools/spice/venv/bin/python -m pip install numpy==2.6.0 spiceypy==8.4.0
```

Put the pinned NAIF kernels in `.sky-tools/spice/kernels/`. [Their names, sources and SHA-256](tasks/SS-03/spice-inputs.txt) are recorded;
NAIF replaces its latest Earth file regularly, so keep a copy.

`.sky-tools/spice/venv/bin/python acquisition/ephemeris.py` rebuilds the files and [the checks](public/check-ephemeris.json)
offline from 144 cached Horizons responses (`cache/jpl/13w-*`) and four pinned NAIF kernels. It fetches only missing responses, one at a
time, with a contact in `HORIZONS_CONTACT` that is never stored, and stops on another Earth orientation file. It prints the manifest's digest: put
a new one in `public/ephemeris.js`.

[Data and engine checks](public/verify-ephemeris.html) cover all 13 weeks: withheld vectors every 439 minutes, from each body's center
and for moons also from the Sun, withheld axes every 911 minutes, seams, damaged files, races and UTC. [Clock checks](public/verify-clock.html) drive the
viewer. [Body checks](public/verify-weeks.html) compare what its GPU, SVG and texts receive for all 29 bodies on five dates over the coverage with those
withheld rows: position, light, rotation, trails, markers and arcs, 915 cases plus 18 live distance checks and 36 each for moving labels and picks and for occultations in weeks 6 and 12. [Loading checks](public/verify-loading.html) lose, damage and delay files.
[Budgets](public/verify-budget.html) measure this machine (run it alone). The one-day files of earlier
tasks (`earth.json`, `mars.json`, `planets.json`, `orientation.json`, `satellites-*.json`) are now **test fixtures only**.

## Planet playback

All eight planet centers share [the clock](#time-and-coverage). Search a name or JPL ID,
select a destination and zoom out beyond 2 million km to see its
**heliocentric arc over the TDB day shown**. Each arc connects 145 true-scale positions, not a
complete orbit. In overview the short arcs may be subpixel; the six closed
loops are illustrative conics calculated once from the start snapshot.
All maps [turn on the same clock](#planet-and-moon-orientation). The Gaia catalog does not advance.

The first day was audited in SS-04A. [Rebuild](acquisition/planets.rb) that fixture offline from the [audited raw files and
SHA-256s](tasks/SS-04A/inputs.txt) with
`ruby --disable-gems acquisition/planets.rb` (Ruby 2.6.10). The
[one-day grid](public/planets.json) and [test vectors](public/check-planets.json)
retain NASA/JPL Horizons API 1.2 query URLs, hashes and target/Sun solutions.
All six are geometric, direct Sun body-center (500@10) ICRF equatorial
vectors in km and km/s, JD 2461403.5 through 2461404.5 TDB. No barycenters,
light-time corrections or extrapolation. These are compatible conventions,
not one common integration.

| Planet center | Target solution | Sun solution |
|---|---|---|
| Mercury 199, Venus 299 | DE441 | DE441 |
| Jupiter 599 | jup365_merged | jup365_merged |
| Saturn 699 | sat441l | DE441 |
| Uranus 799 | ura184_merged | ura184_merged |
| Neptune 899 | nep098_merged | nep098_merged |

The shared cubic Hermite sampler uses alternate five-minute rows. Run
[numerical checks](public/verify-planets.html) and
[playback checks](public/verify-planets-playback.html) over HTTP. The test
fixture keeps five-minute knots and midpoints separately from the three-minute
query. Per planet, 144 midpoints plus 432 non-knot three-minute rows overlap
at 48 epochs: 528 distinct withheld times. A seeded 32-row subset is reported
separately, not added. See [limits and selection](tasks/SS-04A/research.md).
This checks interpolation against the same physical solutions, not physical
uncertainty or accuracy between checks. Retain JPL notices and attribution;
[service terms](https://ssd-api.jpl.nasa.gov/doc/) do not establish blanket
redistribution rights. Review terms before publication.

## Outer-planet satellites

These 18 moons share the clock. With Earth's Moon, Phobos and Deimos the viewer shows 21 moons in total: a
selection, not a complete list.

| Planet | Moons | Solution, moons and planet | Sun-centered checks | Heliocentric arc from |
|---|---|---|---|---:|
| [Jupiter](public/satellites-599.json) | Io 501, Europa 502, Ganymede 503, Callisto 504 | jup365_merged | Sun from jup365_merged | 5 million km |
| [Saturn](public/satellites-699.json) | Mimas 601, Enceladus 602, Tethys 603, Dione 604, Rhea 605, Titan 606, Iapetus 608 | sat441l | Sun from DE441 | 9 million km |
| [Uranus](public/satellites-799.json) | Miranda 705, Ariel 701, Umbriel 702, Titania 703, Oberon 704 | ura184_merged | Sun from ura184_merged | 2 million km |
| [Neptune](public/satellites-899.json) | Triton 801, Nereid 802 | nep098_merged | Sun from nep098_merged | 5 million km |

Search a name or ID, or choose the planet: its moons then join the dock beside it. Zoom out to see local
trails over the TDB day shown and enhanced markers. Farther out the planet's heliocentric arc replaces them, at fixed
distances: 2.5 times the widest orbit on the first day and at least 2 million km. A narrow screen cannot show the whole orbit of Callisto or Iapetus.
Nereid's orbit reaches far beyond Neptune's local view, which shows its trail of the day.

Markers are annotations. They hide behind a planet, but not behind Saturn's translucent rings: a moon seen through
the rings keeps its marker and can be picked, while the rings are drawn over its disk.

- **Positions:** NASA/JPL Horizons API 1.2, geometric ICRF vectors relative to the planet's center
  (500@599, 500@699, 500@799, 500@899), km and km/s, TDB, at 600 to 1800 s. The same cubic
  Hermite sampler adds each offset to the planet's heliocentric position at the same second.
- **Directions of motion:** Uranus's system is tilted by about 98° to the planet's orbit. Triton orbits against Neptune's
  spin (157° between the two axes). About their IAU north poles Uranus's moons and Triton turn in the negative sense.
- **Nereid:** its distance from Neptune changes from 1.40 to 9.63 million km over the year from the start epoch, and from
  1.89 to 1.79 million km on this day. The viewer accepts 1.35 to 9.7 million km, which only catches exchanged tracks.
  No IAU rotation model exists, so it has no orientation and is shown without rotation. Its radius is 170 ± 25 km.
- **Rotation:** quaternions for each moon, except Nereid, computed offline from the NAIF kernel pck00011.tpc (IAU 2015) and
  interpolated by the same Blood slerp as the planets. Horizons is the check here, not the source; it counts
  longitude east-positive on Uranus's moons and Triton.
- **Radii:** the kernel's semiaxes; where they differ the sphere has the same volume. The mean radius in the
  Horizons header is recorded beside them.
- **Surface:** one flat gray, illustrative. No map, albedo or color is claimed, so the rotation cannot be seen.

`.sky-tools/spice/venv/bin/python acquisition/satellites.py` rebuilds the first day's fixtures,
the checks ([Jupiter](public/check-satellites-599.json), [Saturn](public/check-satellites-699.json),
[Uranus](public/check-satellites-799.json), [Neptune](public/check-satellites-899.json)) and the gray texture offline from cached responses and the pinned kernel.
It fetches only missing responses, one at a time, with a contact in `HORIZONS_CONTACT` that is never stored.
[Numerical checks](public/verify-satellites.html) compare withheld five-minute midpoints and separate
three-minute queries relative to the planet and to the Sun, and Horizons body-fixed axes at 180 s, with
[fixed limits](tasks/SS-05A/README.md). [Playback checks](public/verify-satellites-playback.html) drive the viewer.
Agreement with the same solution tests software, not physical accuracy.

To add a system: the solution, moons and steps in `acquisition/satellites.py` and `acquisition/ephemeris.py`, the table in `public/mars.js`,
and its limits in the check pages.

## Earth and Moon playback

Start near Earth, press Play or move the slider. Search **Moon** or
**301** to track the lunar center. Zoom out from Earth to see the Moon’s
path over the TDB day shown in translating, nonrotating Earth-centered axes. It is a short
arc, not a complete orbit. Zoom out beyond 2 million km from Earth to see its
heliocentric day arc instead. In the solar overview that arc is shorter than
a pixel, so it is not visible there.
Radii and positions are not enlarged. Surfaces turn as described under
[orientation](#planet-and-moon-orientation).
Arrival framing uses the measured playback bar. Refocus to restore framing after zooming.

NASA/JPL Horizons DE441 supplies geometric ICRF equatorial states (km, km/s), without
light-time or aberration corrections. For the first day, interpolate [Earth 399 relative to
Sun 10](cache/jpl/399-10-5m.json) and [Moon 301 relative to Earth
399](cache/jpl/301-399-5m.json) separately with the same cubic Hermite
sampler as Mars. Add the two positions at the same time to obtain the Moon
relative to the Sun. Earth is the geocenter, **not** barycenter 3.

Run `ruby --disable-gems acquisition/earth.rb` from the root to rebuild
[tracks](public/earth.json) and [checks](public/check-earth.json) from
[cached responses](cache/jpl/). Preserve the originals and query hashes.
The five-minute tables alternate 145 ten-minute knots with 144 midpoints.
Separate three-minute tables for [399/10](cache/jpl/399-10-3m.json),
[301/399](cache/jpl/301-399-3m.json) and [301/10](cache/jpl/301-10-3m.json)
each include 432 withheld times and 49 shared knots. Over HTTP run
[numerical checks](public/verify-earth.html) and [interaction checks](public/verify-earth-playback.html).
See [fixed tolerances and rationale](tasks/SS-02/research.md). Agreement
with the same JPL solution tests software, not physical uncertainty.

## Planet and Moon orientation

The same elapsed TDB clock turns all nine maps, whichever body is in focus.
Only the maps turn: positions, trails, picking, the camera and the
direction of sunlight stay in ICRF axes.

| Body | Frame | Status |
|---|---|---|
| Earth | ITRF93 | Predicted for all but about the first minute, about 1″: EOP file `eop.261229.p270327`, last datum 2026-12-29. From 26 Mar 2027 00:00 UTC a **long-range estimate, lower accuracy (about 2″, 60 m)**: Horizons holds its corrections constant |
| Moon | Mean Earth (ME421 axes, DE440 libration), not principal axes | Model |
| Mars, Mercury | IAU 2015 | Model |
| Venus | IAU 2015 | Solid-body model, turning backward. The map shows atmosphere, so it is illustrative |
| Jupiter, Saturn, Uranus, Neptune | IAU 2015 | Adopted rotation convention, not a solid surface or cloud motion. Map longitude is illustrative |

+Z is the IAU north pole. Venus and Uranus turn in the negative sense about it. Saturn's rings and
map latitudes use the same pole, fixed in the renderer (within 0.05°).

Earth's quaternions come from Horizons. Those of the other bodies come from the NAIF kernels `pck00011.tpc`, `moon_pa_de440_200625.bpc` and
`moon_de440_250416.tf`, and Horizons is the check. The expected poles follow the date, since those of Mimas, Tethys and Miranda move by up to 2.5°
in 13 weeks; they are computed from the kernel's constants, not by SPICE's rotation code. From 27 Mar 2027 Earth has only a check against the same source.

For the first day, audited in SS-03 and SS-04B, NASA/JPL Horizons (API 1.2) returns the body-fixed +X (0°), +Y (90° E) and +Z
(north) points as geometric ICRF vectors, without light time.
[Acquisition](acquisition/orientation.rb) checks each response, requires Y = Z × X
(Horizons counts longitude west-positive for Mars, Mercury, Jupiter, Saturn and Neptune) and writes
[145 unit quaternions per body](public/orientation.json) at 600 s, with query
URLs and SHA-256 hashes. They are ordered x, y, z, w and give v_body = q v q*.
[One Blood f64 function](science/orientation.blood), exported as `sky_orientation`,
interpolates by slerp along the shorter arc and returns the matrix.
[The sampler](public/orientation.js) rejects a malformed week and any time
outside it; it never extrapolates or falls back to a fixed orientation.

Run `ruby --disable-gems acquisition/orientation.rb` from the root to rebuild the
quaternions and [withheld checks](public/check-orientation.json). It works offline from
[cached responses](cache/jpl/) and fetches only missing ones, one at a time without
retries. A fetch needs a contact for the User-Agent in the environment variable
`HORIZONS_CONTACT`; it is not stored. Horizons replaces its EOP file often, so a new fetch differs slightly and
the script stops on another EOP file until its constants are updated.

Maps put longitude 0° at the center, east to the right and north up. The publisher does
not document this; for Earth, the Moon, Mars and Mercury it is inferred from landmarks. Clouds have no landmarks and are
illustrative. The spheres ignore flattening. Earth coastlines fit geodetic latitude
better than geocentric.

Open [the numerical checks](public/verify-orientation.html) and
[the playback and landmark checks](public/verify-orientation-playback.html). The
first compares 481 separately queried epochs at 180 s, 432 of them withheld, with
a fixed limit of 0.01″. The second waits for the star catalog, reads the GPU uniforms and
compares eleven landmarks in rendered pixels with published positions. Limits are 0.25° Earth,
0.5° Moon, 1° Mars and 1° Mercury. It also checks each
pole, spin direction and that the map edge at 180° does not show.

- *Automatic:* the tips of Cape Agulhas, Pointe des Almadies and Cape Comorin, read from the coast.
- *Hand-measured:* the centers of Tycho, Copernicus, Tsiolkovskiy, Olympus Mons (whole edifice),
  Lyot, Lowell, Debussy and Hokusai. [The fixture](public/check-landmarks.json) holds the traced outlines, centers,
  uncertainties, method, map hashes and a small picture of each feature. The page finds that
  picture in the render, so a displaced map fails, and rejects a map with another hash.
  It also requires each center to follow from its outline and each picture to match the map there.
  Automatic rim fits were not reliable. After retracing a new map run
  `ruby --disable-gems acquisition/landmarks.rb` (macOS) to derive the rest.
- *Map-to-screen placement* compares the render with the same map file. It tests the renderer,
  not the map's own alignment.
- *Self-check:* the landmark test must reject all eleven features with every map displaced by 2° (Mercury's by 2.6°),
  and the fixture check must reject deliberately edited centers, outlines and pictures.

Tsiolkovskiy (night side) and Lowell (low sunlight) are matched in dim views. Tsiolkovskiy and
Almadies pass on their central values, but their uncertainty crosses the limit. The test cannot
be relied on to see map shifts smaller than the limits.

Two earlier landmarks were inconclusive and replaced. For Arsia Mons the official point describes the
whole 470 km mountain, but the summit caldera had been measured (0.55–1.0° away). At Ponta do
Seixas the coast is too straight to fix a latitude (0.25–0.37° along it). Lowell and Cape Comorin
replace them; Ptolemaeus came first in the fixed order but its rim could not be traced far enough.
On Mercury, Kuiper came first but shows only an irregular bright patch, without a rim or center.
The published coordinates of Debussy and Hokusai had been displayed before tracing, so the tracing was not fully blind.
Published positions: [USGS Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/).

An independent [SPICE and IAU formula check](tasks/SS-04B/spice.py) covers the six planets added in SS-04B.

Agreement with the same source tests software, not physical
accuracy, which is about 1″ (31 m) for Earth's predicted orientation.
Horizons rounds epochs to its Julian Date precision (±20 µs), up to about 0.0003″ on Earth.
See [research and tolerances](tasks/SS-03/research.md).

## Mars system playback

Choose Mars for a wide view, then play or move the slider.
Search Phobos (401) or Deimos (402) to follow its center. Playback starts
paused, advances at the selected speed, initially 600× (frame steps capped at 0.1 real seconds),
pauses during flights and stops at the end of coverage. All planets, their displayed moons and the solar
overview share playback; Sun and stellar destinations pause it.
Marker rings and labels are screen annotations, not larger bodies. The playback panel says so, or that the rings are off.
The local SVG trails join ten-minute samples over the TDB day shown, including
segments behind Mars; they are not closed conics. Deimos covers less than
one revolution. Close views use illustrative lunar maps on spheres with
volume-equivalent radius (geometric mean of Horizons header semiaxes).
Neither irregular shape nor rotation is modeled for the two moons.

NASA/JPL Horizons MAR099, geometric Mars body-center (500@499) ICRF
vectors, km and km/s. The fixture of the first day is described here (JD 2461403.5–2461404.5 TDB). [Mars 499](cache/jpl/499-day.json) uses the same grid and frame
relative to the Sun (500@10, DE441 center, MAR099 target). At each shared
TDB second, add each interpolated Mars-relative offset to the interpolated
heliocentric Mars position. Local trails are drawn in translating, nonrotating
Mars axes; at ≥2 million km range and in overview the Mars curve is only
the sampled heliocentric day, not an extrapolated year. In the overview it
is shorter than a pixel, so not visible. No light time,
aberration or extrapolation. [Acquisition](acquisition/mars.rb) caches
[401](cache/jpl/401.json) and [402](cache/jpl/402.json); run
`ruby --disable-gems acquisition/mars.rb` from the root to regenerate
[tracks, query URLs and SHA-256 hashes](public/mars.json). The host supplies
cubic Hermite weights to the existing Blood f64 difference/dot export,
then translates before WebGL2 camera projection. [Browser validation](public/verify-mars.html)
checks all knots and compares against withheld five-minute midpoints
(20 m threshold), not independent orbit determination or a continuous bound.

Run [playback checks](public/verify-playback.html) over HTTP. The slider clamps
to the TDB day shown; the interpolator rejects nonfinite or out-of-range times
with RangeError rather than extrapolating. Resizing retains wide Mars
framing until you zoom; then it keeps your zoom. Refocus restores the framing.

### Direct Sun-centered validation

Run `ruby --disable-gems acquisition/check_sun.rb` then serve public and open
[the direct comparison](public/verify-sun.html). The [retriever](acquisition/check_sun.rb)
reads no simulation data. It caches separate NASA/JPL Horizons position-only
responses for [499](cache/jpl/499-sun-check.json), [401](cache/jpl/401-sun-check.json)
and [402](cache/jpl/402-sun-check.json), all relative to 500@10, geometric
ICRF km, MAR099/DE441, JD 2461403.5–2461404.5 TDB. [Test data](public/check-sun.json)
includes URLs and SHA-256 hashes. The test compares the production sampler's
heliocentric XYZ directly to each table at integer multiples of 180 seconds,
not rounded Julian-date differences. RMS is the square root of the mean
squared 3D separation. Report endpoints, shared knots, off-knot samples and
all rows separately. Regression limits (1 mm at knots and for Mars, 20 m
Phobos and 0.2 m Deimos off knots) are numerical checks, not JPL uncertainties.
