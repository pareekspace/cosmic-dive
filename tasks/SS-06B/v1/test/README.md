# SS-06B v1: independent test

Verdict: PASS. Manifest SHA-256 `a771df42...fb8c`, 703 files, no mismatch before or after (`hashes.txt`).

## Results by assigned item
1. **Raw data** (`raw.txt`, `rebuild.txt`): 144 responses parsed by my own code: solutions, ICRF, km-s, geometric, epochs, row counts. One EOP file, `eop.261229.p270327`. Old responses are unchanged. The offline rebuild gives 15 identical files. Every weekly position row equals its raw row bit for bit.
2. **Accuracy** (`raw.txt`): all 29 bodies are inside the recorded limits over 13 weeks. The nearest is Mimas, 2,594 of 5,100 mm. Rotation against Horizons: at most 0.0048 arcsec of 0.01 (Mimas). Earth against ITRF93: 0.0154 of 0.1 arcsec. Earth's last three days have only a same-source check.
3. **Engine** (`engine.txt`): 12 seams, both ends and times outside pass. 64 seeks equal fresh loads and 64 returns are identical. At most 3 weeks are held, 3,659,664 bytes.
4. **Faults** (`engine.txt`, `faults.txt`, `faults4.txt`, `http.txt`): 40 file faults and 7 manifest faults are refused with both digests, also over plain HTTP under a made-up host name.
5. **"First" items** (`faults.txt`): each fails on my own fault: radius, light, marker in all four systems, dated poles, one-day assumptions.
6. **Races, UTC, Now, label** (`engine.txt`, `viewer.txt`): pass. UTC is within 0.0017 s of 94 Horizons rows. The Earth label was right in all 255 playback frames sampled around its instant, and after seeks from both sides.
7. **Changed assertions:** none weaker.
   - 86,399 s: tolerances are unchanged, and midnight and the end of coverage have their own checks.
   - Marker width 14 +/- 0.01: 13.9 fails.
   - Phobos 0.2%: this is a new check. The baseline had no velocity check for the planets, Moon, Phobos or Deimos.
   - Every page that reads one-day files also samples the weekly engine or the real viewer.
8. **Budgets** (`budget.txt`, `browser/budget.txt`): run alone, HTTP cache off. Week load p95 6.5 ms (65), seek 6.7 ms (60), sampling 0.025 ms (200 batches of 20), frames 16.8 ms (600 per place), startup at most 621 ms (8), heap 42 MB.
9. **Suite:**
   - Blood 9, 1 and 2 pass; both WASM files identical; `check_sample.py` passes and changes nothing.
   - All 15 verify pages pass at 2x.
   - Flight route has zero GL errors. Dock passes at three sizes.
   - At 1x, earth-playback FAILS with 252 layout failures. The baseline has 315, and all 252 are among them (`layout-1x.txt`). The page stops there, so its later checks ran only at 2x.
   - Markers and occlusion on later dates agree with the raw rows for all four systems (`shots/occlusion-*.txt`).

## Findings (none blocking)
- **Low:** in windows up to 580 px high, `public/explorer.css:52` (unchanged) hides the facts, so Earth's lower-accuracy label appears only in Object details (`shots/late-320x568.jpg`, `shots/late-667x375.jpg`).
- **Note:** the hash is the only guard against a reversed orbit (all 21 moons), a 1% Moon rate error, a mirrored Io or a 0.3% Phobos velocity error. With hashes and pin recomputed the loader accepts them (`public/mars.js:51`, `public/orientation.js:13`). The verify pages caught the reversed Io, Moon and Triton and a 0.95% Moon rate error that I planted that way.

## Planted faults that passed
- `arrival-late` changes no behaviour: the clock still waits.
- `f5-trail-next:playback`, `f5-trail-day0:orientation-playback`, `f4-pole-fixed:orientation` and `hash-js-skipped:clock` passed on pages that do not exercise the fault. Each was caught by `verify-ephemeris` or `verify-clock`.
- `hermite:planets-playback`: the error is under a pixel. Five numeric pages caught it.

## My own script errors, fixed and rerun
- `raw.py`: a too tight JD rounding bound, a wrong expectation for the Sun's solution in the Mars tables, a too tight rounding bound for Earth and Neptune, and misaligned seeded Earth times.
- `viewer.mjs`: a fault set after the neighbouring week had already loaded.
- `occlusion.mjs`: a view with moons behind the camera. `occlusion-899-day20.txt` and `occlusion-899-day84.txt` say FAIL for that reason: Nereid was too far out to fit its trail in view, so my camera fit had no solution. Day 7 replaces them and passes.

## Not run or pending
Owner visual review, physical devices and other browsers. I viewed a contact sheet of 17 dated screenshots, plus the outside-coverage, Sources, 375 px dock and five late-label images. Headless Chrome only.
