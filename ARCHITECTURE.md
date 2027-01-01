# Cosmic Dive architecture

Serve [public/](public/) over HTTP. The prebuilt explorer needs WebGL2, not a
compiler, database or archive connection. See [run and test](AGENTS.md#run-and-test)
and [current handoff](PROGRESS.md).

## Data flow

- **Solar system:** [Horizons acquisition](acquisition/horizons.py) → [JPL snapshot](public/horizons.json)
  → heliocentric ICRF positions and velocities (km, km/s). The Sun is the
  origin. [Orbit guides](public/orbits.js) are illustrative, not predictions.
- **Ephemeris:** [ephemeris.py](acquisition/ephemeris.py) turns cached Horizons responses and NAIF kernels into
  [a manifest](public/ephemeris/manifest.json) and 13 weekly binary files for 29 bodies, and separate
  [check vectors](public/check-ephemeris.json) that the viewer never reads. See [time and coverage](EXPLORER.md#time-and-coverage).
  - [ephemeris.js](public/ephemeris.js) loads and verifies weeks, keeps at most three, and owns the clock: seeks, playback, waiting, failures.
    The host only gets positions and matrices for times whose week passed every check.
  - [mars.js](public/mars.js) (named after the first system) samples positions with the Blood f64 primitive and refuses a week with a wrong,
    missing or exchanged body. A satellite's offset is added to its planet at the same second.
  - [orientation.js](public/orientation.js) calls one [Blood slerp](science/orientation.blood) export and returns ICRF-to-body matrices. It refuses
    rotation that does not match the manifest's dated poles and spins. Phobos, Deimos and Nereid have none.
  - [load.js](public/load.js) fetches every file, with retries for lost connections only. [index.html](public/index.html) does the same for scripts and the style.
  - [time.js](public/time.js) converts TDB to UTC and dates. [sha256.js](public/sha256.js) is the digest where `crypto.subtle` is missing.
  - The host updates positions in place to retain camera references, and takes parent, size, surface and dock position from the manifest.
- **One-day fixtures:** the files of SS-02 to SS-05 ([earth](acquisition/earth.rb), [mars](acquisition/mars.rb), [planets](acquisition/planets.rb),
  [orientation](acquisition/orientation.rb), [satellites](acquisition/satellites.py)) and their `check-*.json` serve the check pages only, through
  [verify-tools.js](public/verify-tools.js). [landmarks.rb](acquisition/landmarks.rb) (macOS only) rebuilds the
  [landmark check fixture](public/check-landmarks.json) from its hand-traced outlines.
- **Gaia DR4:** [partitioned ADQL](acquisition/slices.py) → cached Parquet →
  [HEALPix selection](acquisition/allsky.py) → [chunk builder](acquisition/prepare.py)
  → [published catalog](public/dr4/) and [provenance](public/dr4/provenance.json).
  Cells determine quotas, never coordinates. Twenty point files and 200 detail
  files share row order. Join by index and verify the exact string ID.
- **Science:** [Blood transform](science/coordinates.blood) converts ICRS
  RA, Dec and parallax to Cartesian pc. [WASM exports](explorer/math.blood)
  expose that transform, orientation and camera-relative math through [sky.wasm](public/sky.wasm).

## Runtime boundaries

Run commands from the Cosmic Dive folder. The explorer bodySpecs list defines
navigation order, radius in km and classification of the Sun, the planets and Earth's Moon;
names join the JPL snapshot. The other 20 moons come from the ephemeris manifest.

[Explorer host](public/explorer.js) owns search, aliases, labels, selection
and camera state. Flights interpolate focus in km and range logarithmically.
The ruler measures transverse distance at the focus plane. Picking uses
screen proximity and must match the GPU projection.

[WebGL2 renderer](public/renderer.js) exposes load, catalog and draw through
createRenderer. An object's optional orientation matrix (rows are its body axes
in ICRF) turns only its map lookup; lighting keeps the ICRF normal, and bodies
without a matrix keep their fixed map. It shades textured spheres and uploads one persistent
float32 XYZ/G/BP−RP buffer (20 bytes per star). Subtract the eye in pc
**before** normalizing star directions. For the focused star and solar
bodies, subtract in double precision before GPU upload. Preserve point
order and camera conventions when replacing the backend.

The [Blood atlas](atlas/) shares the data and science code but has its own
camera and blood-web GPU path. The [synthetic benchmark](WEBGL.md) does
not measure the explorer. See [scientific limits](PROGRESS.md#scientific-limits)
and [display conventions and credits](EXPLORER.md).
