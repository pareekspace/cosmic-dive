# SS-01 — Baseline audit and visual checkpoint
Authorized 2026-12-30; no dependencies. Orchestrator with independent tester and reviewer.
Candidate: [SHA-256 manifest](candidate.txt), digest 810b89f53bd7634e88fc207a21f2da0cebe5cfe4605eb7761a19a1be1beee01b.
Only write audit evidence here; no runtime, acquisition, build or SS-02 changes.
Reconcile guides, hierarchy, orientation, rendering, time and interaction against source.
Use existing verify-mars, verify-playback and verify-sky assertions unchanged (100,000 rows,
eight populated views, zero misses, GL 0); reuse direct Horizons evidence, not a new physical accuracy claim.
Check geometric ICRF km, TDB Dec 29–30 2026 inclusive, reject extrapolation.
Inspect Earth, Mars, both moons, trails and rings, return trip via Proxima; record visuals,
load, frame intervals, memory where available. No new performance target. Separate physical device
and owner review from browser observations. Record verdicts, limitations and pending owner decision.

## Evidence · 2026-12-30
[Tester PASS and commands](tests.md). No local .git or separate checklist found;
git status --short failed (Xcode command-line tools unavailable). Six Blood VM passes
are historical only; unchanged WASM used. To recreate the manifest from root:

```sh
(find public science explorer atlas acquisition -type f ! -name '.DS_Store' ! -name '*.pyc' | LC_ALL=C sort | while IFS= read -r file; do openssl dgst -sha256 "$file"; done; openssl dgst -sha256 AGENTS.md ARCHITECTURE.md EXPLORER.md ROADMAP.md workspace.blood package.lock) | openssl dgst -sha256
```

### Source audit
Reviewer matched raw digests and numeric CSV fields after $$SOE against horizons.json,
mars.json and check-sun.json (9 snapshot + 3 × 289 + 3 × 481 records; no network).
[Snapshot](../../acquisition/horizons.py#L7): Sun 10 origin, Mercury 199, Venus 299,
Earth 399, Moon 301 (heliocentric, no Earth track), Mars 499, Jupiter 599,
Saturn 699, Uranus 799, Neptune 899. Only Mars and its satellites advance.
[Generator](../../acquisition/mars.rb#L5) and [sampler](../../public/mars.js#L3):
MAR099, Mars relative to Sun, Phobos 401 and Deimos 402 relative to Mars;
ICRF km and km/s, 145 knots every 600 s. Cubic Hermite using Blood f64.
Reuse systemSampler.sample(seconds) returning heliocentric positions by ID;
closed [0,86400] TDB seconds. Grid checks do not guarantee distinct required IDs.
[Explorer](../../public/explorer.js#L81) mutates positions in place for tracking;
name/ID search, projected picking and refocus share camera state. Local trails move
with Mars (7,000–2,000,000 km range); wide views show the one-day arc.
[Markers](../../public/explorer.js#L202) enhance unobscured tiny disks with 7 CSS px
rings, not enlarged physical radii. [Renderer](../../public/renderer.js#L121):
WebGL2 persistent Gaia buffer, load/draw/catalog. Gaia static J2017.5.
[Spin](../../public/renderer.js#L152) is a constant UV offset (Earth .16, Mars 0).
No time-dependent Mars axial rotation or attitude API. Keep future orientation separate
from camera and orbital translation; no engine changes needed for this audit.

### Visual checkpoint and reproduction
Integrated Code 1.151.1 Chromium 150.0.7871.250 / Electron 43.8.13, macOS,
ANGLE Metal Apple M5, 1024×768 CSS, 2×. Open /?ss01=baseline with default Gaia.
[Earth](earth.jpg) starts lit and textured. Search 499, 401, 402 with Enter:
[Mars](mars.jpg) shows both trails and enhanced-ring disclaimer; **Deimos label/ring
partly behind playback controls at +00:00:00**. [Phobos](phobos.jpg) and
[Deimos](deimos.jpg) center correctly (5 and 2 km rulers), sharing illustrative lunar
imagery, not actual shapes. [After ×600 playback](playing.jpg) at +00:31:50,
Phobos moved along its trail. No physical touch test or owner visual sign-off.
H → O → N → search Proxima → [Catalog details](proxima.jpg), close × → H:
2,000 km → 10 AU → 2 ly → 500 AU → 2,000 km; ID 5853498713190525696.
Mouse drag (600,320) to (690,380), six 420-unit scrolls reached 20,000 km,
R restored 2,000 km. GL error 0 at sampled stops.

Navigation loadEventEnd 110.3 ms, latest observed resource responseEnd 848.5 ms
(cache uncontrolled; neither measures full readiness). Consecutive requestAnimationFrame
timestamp deltas sorted, nearest-rank p50/p95/max ms: Earth idle 120 samples
16.7/17.6/17.7, Mars ×600 180 samples 16.7/17.6/17.8. performance.memory.usedJSHeapSize
37,330,987 → 36,816,332 bytes during playback (approximate, not GPU/process memory).
Short callback samples, not sustained render FPS; idle skips drawing. No standalone benchmark.

## Decision
Tester PASS; independent reviewer APPROVED (810b89f5). Deimos overlap also visible at +00:31:50; deferred to SS-07. Owner accepted the technical baseline on 2026-12-30 and authorized SS-02. Owner visual approval and physical-device testing remain pending.
