# Orbit — Blood WebGL2 benchmark

Run the prebuilt [page](public/benchmark.html) over HTTP from [public](public/).
The original CPU/Canvas experiment is now at [/canvas.html](public/canvas.html).
Use the three buttons to switch draw counts. Pause stops camera movement, not
rendering; Reverse changes direction. Default angular speed is 0.35 rad/s.
The GPU benchmark does not implement picking.

## Implementation

[Blood application](gpu/main.blood) owns timing, controls and frame scheduling.
[Backend](gpu/backend.blood) owns data generation, shader strings, and all GPU
commands. To replace it, supply the same Backend state and render method and
load the matching host adapter. This is source-level substitution, not a
promise that the native Blood UI implements the same GPU protocol.

One deterministic cube of one million XYZ triples (three float32 values each)
is generated on first frame. The adapter uploads 12,000,000 bytes once as
STATIC_DRAW. All tiers keep that same 11.44 MiB allocation, drawing prefixes of
1.2, 6 or 12 MB. Each frame sends the camera rotation and zoom, binds the same
buffer, clears and submits one POINTS draw. The vertex shader performs the
perspective projection. At default zoom the whole cube fits even at maximum
rotation: minimum depth is 3.5 − √2 > 2, and horizontal extent is at most
2 × √2 × 9/16. Coincident points can share pixels. Fixed 1280 × 720 buffer,
one-pixel opaque points, no depth buffer, lighting, physics or streaming.

The implementation follows the [GpuBuf definitions](https://github.com/anomalyco/blood-web/blob/49f7dca595840836a4edbdd2894113de9f5e3cd0/pkg/web/gpu.blood),
[official WebGL2 adapter](https://github.com/anomalyco/blood-web/blob/49f7dca595840836a4edbdd2894113de9f5e3cd0/js/blood-gpu.js)
and [Requiem packing example](https://github.com/anomalyco/blood/blob/fcf180d9653c62ec4572585bed1a9c4bd23f853c/site/requiem/req_gpu.blood).
No custom JavaScript rendering or Canvas 2D adapter runs here. Blood embeds GLSL
ES 3.00, as required by this backend. Blood's separate gpu package is not a
hardware driver. This version of GpuBuf does not expose GPU timer queries,
VRAM usage, depth-test control or pixel readback. The adapter requests a
context without depth or antialiasing. Reload after context loss: this sample
does not recreate resources automatically. WebGL2 is required.

## Reproduce

Use [the original setup](README.md) for Blood 0.0.26, locked dependencies,
blood-web and LLVM. From this workspace on macOS:

```sh
export PATH="$PWD/.toolchain/bin:/opt/homebrew/opt/llvm/bin:/opt/homebrew/bin:$PATH"
blood build orbit.root -o public/orbit.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3
python3 measure.py
# For interactive use:
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

[Measurement harness](measure.py) uses Python's standard library only for
external testing. It starts an ephemeral localhost server and a separate
headed Chrome profile via a private DevTools pipe. Keep the window visible.
The probe observes WebGL calls and disables manual clicks on that test page.
After startup, each tier warms for two seconds, then samples five times about
two seconds apart. Frame intervals are differences between successive draw
submission timestamps, not GPU execution time or proof of display scanout.
FPS = intervals / elapsed seconds; percentiles use nearest rank. Checks reject
wrong counts, hidden draws, static rotation, missing samples, extra uploads,
wrong buffer size, GL errors and context loss.

Memory is sampled macOS resident set size (RSS), summed separately by process
type in this Chrome instance, including browser overhead and potentially
shared pages. Do not add categories to estimate unique memory. JS heap used
is from Runtime.getHeapUsage, not total WASM memory. The buffer size is queried
from WebGL, not a measurement of physical GPU memory. Startup peaks are not
sampled. This fixed-capacity test varies draw work, not allocated geometry.

## Measured 29 Dec 2026

Standalone Google Chrome 159.0.8154.113 on Apple M5, macOS 27.3.1.
Chrome reported ANGLE Metal, not a software renderer. One accepted sweep,
ascending tiers. [Raw intervals, process samples and checks](chrome-results.json).

| Points | Intervals | FPS | p50 ms | p95 ms | p99 ms | Renderer RSS MiB | GPU process RSS MiB | Browser RSS MiB | JS heap MiB |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100,000 | 607 | 60.01 | 16.7 | 16.8 | 17.2 | 645.3 | 134.8 | 212.3 | 1.79 |
| 500,000 | 607 | 60.00 | 16.7 | 16.8 | 17.5 | 639.5 | 122.2 | 227.0 | 1.62 |
| 1,000,000 | 605 | 60.00 | 16.7 | 16.9 | 22.8 | 418.6 | 122.1 | 227.7 | 1.61 |

Memory columns are medians of five samples. Lower RSS later in the same session
does not mean more points use less memory. The initial upload passes through
several CPU-side byte buffers; attributing subsequent RSS changes to a particular
allocator or process would require separate profiling. Earlier interrupted
trials were excluded because the workload changed during measurement.

Average cadence stayed near 60 Hz, so these numbers do not establish maximum
throughput. At 1M, p99 exceeded a 16.67 ms frame budget by about 6 ms. One
static upload and zero sub-updates were observed across all tiers. This makes
the browser path promising for static point catalogs; it does not validate a
million changing positions per frame, planet shading or astronomical precision.
