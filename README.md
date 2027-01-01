# Cosmic Dive · Universe explorer

Fly from Earth through the solar system to the nearby stars, in the browser.
Cosmic Dive combines NASA/JPL positions of the eight planets and 21 of their moons with
100,000 nearby stars from Gaia DR4. It needs a browser with WebGL2.

- **Explore:** search for a planet, moon, star or Gaia ID, then drag to orbit and scroll or pinch to zoom.
- **Play time:** [13 weeks](EXPLORER.md), 29 December 2026 to 30 March 2027 TDB, at up to 86,400 times real speed.
- **Know the limits:** this is not a live sky, and some imagery is illustrative. See [scientific limits](EXPLORER.md#scientific-boundary-and-sources).

## Run it locally

No build is needed. From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Then open http://127.0.0.1:8765/.

## Learn more

[Controls, provenance and credits](EXPLORER.md) · [Architecture](ARCHITECTURE.md) · [Build and test](AGENTS.md#run-and-test) · [Status and next tasks](PROGRESS.md)

The explorer uses [Blood](https://github.com/anomalyco/blood) compiled to WebAssembly, with JavaScript and WebGL2.

## Licence

The code is under the [MIT licence](LICENSE). Data and imagery keep their own terms, and the Gaia sample is for
**non-commercial use only**: see [data and third-party terms](DATA-LICENSES.md).

## Atlas and historical benchmarks

[Gaia DR4 atlas · 100,000 observed sources](GAIA.md) — [open local viewer](http://127.0.0.1:8765/gaia.html).

[WebGL2 moving-camera benchmark and standalone Chrome results](WEBGL.md). The original Canvas benchmark below now lives at /canvas.html.

## Original prototype: Blood star field, 29 Dec 2026

**Good prototype, not a demonstrated primary universe renderer.** Blood handled this
bounded point cloud on both targets. The native path used Metal to display an
image, not to transform 100,000 vertices. The browser used Canvas 2D, not WebGL.
Neither result establishes GPU throughput or scalability to a dynamic universe.

### Results

Apple M5, macOS 27.3.1, Blood 0.0.26, opt 3, 640 × 420 logical field.
Each cell lists five approximately one-second FPS readings, not a maximum.
The native counter counts non-idle presentation calls, not completed GPU frames.
Browser values are requestAnimationFrame rates sampled every 1.15 s in VS Code
Electron 43.8.13 (Chromium 150). No standalone Safari or Chrome test.

| Points | Native | Browser first sweep | Browser repeat | Native projection median |
|---:|---|---|---|---:|
| 1,000 | 61/60/60/60/60 | 60/60/60/60/60 | 60/60/60/60/60 | 0.011 ms |
| 10,000 | 60/60/60/60/60 | 60/60/60/60/60 | 59/60/60/60/60 | 0.082 ms |
| 100,000 | 60/60/60/60/60 | 59/58/58/58/59 | 32/30/30/30/30 | 0.811 ms |

The repeat reported hidden document visibility even after requesting focus.
Visibility was not recorded in the first sweep. During separate instrumented
testing the counter also briefly fell to 0–1 FPS before reload. Scheduling and
canvas performance were not isolated; **do not assume sustained 60 FPS in a
browser**. Native timings sample one projection per interval, including point
generation, selection scan and rectangle allocation, excluding rasterization and
upload. See [raw output](native.log) and [Metal readback](native.png) (20 frames,
before the first FPS update). An initial uncontrolled run had fewer visible points;
the reported automated sweep explicitly resets yaw and zoom before each measured
frame. Its last extra line is the zoomed selection check, not a benchmark sample.

Both targets submitted exactly the three requested counts at default zoom.
Verified via native rectangle counts, two passing [Blood tests](field/field_tests.blood),
and separate one-frame browser counts of 1×1 fillRect calls. Stars may overlap.
Browser pixel readback confirmed nonempty frames. Both picked ID 79583 at 100K;
browser rotation and zoom moved the orange marker without changing the ID, and
picking again selected 37040. Native controls were exercised programmatically,
not by manual mouse testing.

### Run

Use the workspace-local compiler and installed LLVM tools on this Mac:

```sh
export PATH="$PWD/.toolchain/bin:/opt/homebrew/opt/llvm/bin:/opt/homebrew/bin:$PATH"
blood test field/
blood build desktop.main --opt 3 -o stars
./stars
# Or run the automatic sweep:
STAR_BENCH=1 ./stars
blood build stars.root -o public/stars.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:8765/canvas.html (already built). Python only serves static files.
On a fresh checkout install Blood 0.0.26, Xcode command line tools, LLVM and LLD;
clone https://github.com/anomalyco/blood-web.git into .blood-web and check out
49f7dca595840836a4edbdd2894113de9f5e3cd0. The native dependency is pinned in
[package.lock](package.lock). The three `blood-*.js` files in public are unmodified
MIT-licensed blood-web adapters. All application logic is Blood; the static HTML
mounts the island. The official native UI also uses platform host code.

1K/10K/100K choose deterministic prefixes of one cloud. Left/Right orbit by
0.1 radians. Zoom sets 1.5×; Reset zoom restores 1×. Pick center chooses the
nearest projected star to the screen center, not the nearest in depth or a mouse
hit. ID 0 means none. Zoom can clip points. The benchmark regenerates and projects
the cloud every frame even when stationary. No physics, labels per star or streaming.

### Costs and support boundaries

- [Shared projection](field/field.blood) is linear in stars, using f32 cube
  coordinates, perspective division and a center-distance test. Picking repeats
  the pass. Cache positions and reuse buffers before scaling. Astronomical
  precision, spatial indexing, depth testing, LOD and streaming are not implemented;
  these are not claims that Blood cannot implement them.
- [Native](desktop/main.blood) clears and uploads 1,075,200 BGRA bytes per frame,
  about 64.5 MB/s at 60 FPS regardless of count. It also rebuilds the UI scene.
  The near-60 plateau is consistent with pacing; no uncapped limit was measured.
- [Browser](browser/main.blood) sends 16 bytes per star plus command overhead
  (1.6 MB/frame at 100K). The adapter loops over 100,000 Canvas calls despite
  batching. Serialization, copies and individual draws are likely costs, not
  separately profiled. Browser subpixel coverage differs from native integer pixels.
- The [UI guide](https://github.com/anomalyco/blood/tree/fcf180d9653c62ec4572585bed1a9c4bd23f853c/pkg/ui)
  limits canvas to 256 strokes/128 triangles; larger meshes have a separate path.
  The [smoke example](https://github.com/anomalyco/blood/blob/fcf180d9653c62ec4572585bed1a9c4bd23f853c/pkg/ui/examples/smoke.blood)
  demonstrates the external texture used here. The [GPU package](https://github.com/anomalyco/blood/tree/fcf180d9653c62ec4572585bed1a9c4bd23f853c/pkg/gpu)
  supplies primitives and a non-rasterizing simulator, not standalone drivers.
- [Blood targets](https://github.com/anomalyco/blood/blob/fcf180d9653c62ec4572585bed1a9c4bd23f853c/docs/targets.md)
  document WASM builds. [blood-web](https://github.com/anomalyco/blood-web/tree/49f7dca595840836a4edbdd2894113de9f5e3cd0)
  supplies the counter island pattern and Canvas adapter. Its WebGL2 path is real:
  see [Requiem](https://github.com/anomalyco/blood/blob/fcf180d9653c62ec4572585bed1a9c4bd23f853c/site/requiem/req_gpu.blood).
  No equivalent single portable 3D scene renderer with camera and picking was
  established in these sources. Blood is pre-alpha and blood-web experimental.

Before committing to Blood as the primary engine, benchmark persistent GPU
buffers and instanced rendering on each target under moving cameras, with
realistic scale, visibility, depth, and frame-time percentiles. For now use
Blood for the prototype and simulation logic, keeping the graphics backend replaceable.
