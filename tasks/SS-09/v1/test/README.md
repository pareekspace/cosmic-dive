# SS-09 v1 independent test

**PASS, with four findings to fix or accept; none is critical.** 31 Dec 2026. Candidate `0b060563ca8b13e08e3e10cafb3fdc56dcc2870a2986fa9fcba896a68f8df26c`, the same before and after.
The verdict covers checks 1 to 3 of the [record](../../README.md) in headless Chrome. It is not an owner, Safari or phone approval.

| Check | Result |
|---|---|
| Clean build | [12 Blood tests and 2 more in field pass; sky.wasm and atlas.wasm identical](build.txt) to the shipped files, also stars.wasm and orbit.wasm. It needs a step that AGENTS.md omits (finding 3) |
| [Offline rebuild](rebuild.txt) | check_sample and coverage_check pass. Rebuilding ephemeris, one-day fixtures and catalog from the kept responses gives a `public/` identical to the shipped one |
| [Positions](science.txt) | 39,388 withheld rows, all 29 bodies, all within the limits. Seeded subset: 3,720 |
| Edges | 406 edge and seam states equal the raw rows exactly, and both weeks agree at each seam. 35 out-of-range or invalid calls refused |
| Orientation | 26 bodies within limits against Horizons axes and SPICE |
| [Gaia](gaia.txt) | 500 of 500 seeded sources match the archive |
| [Desktop](browser-desktop.txt), [phone](browser-phone.txt) | 291 and 286 checks pass, no GL errors. Only console error: no favicon |
| [Reload and back](reload-nobfcache.txt) | **3 mismatches** (finding 1) |
| SS-08 evidence | Belongs to this candidate: all 709 hashes of SS-08 v1 are unchanged in the 714 of SS-09; its before and after hash records name `fb561152`. The five extra files are documents and .gitignore |

## Findings
1. **Should fix. After history back, the speed control can show a wrong speed.** With ×86,400 and True scale chosen, open another page and go back. If the browser did not keep the
   page in memory, it restores the controls, but the app starts afresh: the selector says ×86,400 while the clock runs at ×600 (measured 596). The Play button correctly says ×600.
   The note says "Marker rings, not to scale" although True scale is chosen and no rings show. Choosing the shown value again changes nothing (by code: no change event); another speed must be chosen first.
   Trails, labels, Gaia and scale itself match. Reproduce: `CHROME_ARGS=--disable-features=BackForwardCache node reload.mjs`. This confirms the reviewer's suspicion for `explorer.js:172`.
   - Page kept in memory (Chrome's default here): [everything matches](reload.txt).
   - Normal reload in this Chrome: all controls return to their defaults and match. A plain page without app code behaved the same. Other browsers may restore controls on reload: not tested.
2. **Should fix. Typing a date can lead to another date.** Each digit is applied at once. Likely cause, from the code: if a digit needs a week not yet loaded, the field is rewritten and the next digit starts afresh.
   From 20 Mar 2027, typing 29 03 2027 gives **9 Mar 2027**, at 60 and at 250 ms per digit ([2 of 12 cases](datetype.txt)); a plain date field gets all six dates right. The field and clock agree, so the wrong date is visible.
   For the same reason a refused date moves the clock: from 15 Feb, typing 1 May 2028 is refused but leaves 1 Feb 2027. Reproduce: `node datetype.mjs`. The native calendar popup was not tested.
3. **Should fix (documents). The written steps are incomplete.**
   - Following AGENTS.md alone, every `blood` command stops: ``member `.blood-web/pkg/web` is not a directory``. Only README.md, under the old benchmark, says to clone it.
   - `cache/allsky/` and `cache/gaia-dr4.csv` are not published (.gitignore), so the Gaia checks and rebuild fail in a published copy. GAIA.md does not say this.
   - The SPICE environment used by EXPLORER.md (`.sky-tools/spice`: Python packages and kernels) has no setup steps there; package versions are only in tasks/SS-03.
4. **Minor (document).** README.md still says "one day of Earth–Moon and Mars-system playback". The app has 13 weeks and 29 bodies.

Cosmetic: the control bar covers the lower edge of Phobos and Deimos on arrival. On the phone the refusal message covers two tool buttons, the search hint is cut off, and the label Jupiter overlaps the title Moon.

## Science
Seed 20261231 (Gaia 20261232). [plan.py](plan.py) parses the raw text itself; [sample.mjs](sample.mjs) asks the shipped modules and sky.wasm; [compare.py](compare.py) judges. [All numbers](science.json).
Rows come from the 439-minute, 3-minute and 5-minute responses, which did not build the weekly files; rows on a stored time are excluded from the figures below.
**Control:** the same comparison with the clock wrong by 1 s [fails](control.txt), so the method can see an error.

| Body | From parent, max / RMS mm | Limit | From Sun, max / RMS mm | Limit |
|---|---:|---:|---:|---:|
| Mercury |  |  | 0.05 / 0.01 | 1 |
| Venus |  |  | 0.12 / 0.03 | 1 |
| Earth |  |  | 0.10 / 0.04 | 1 |
| Moon | 0.90 / 0.41 | 10 | 0.95 / 0.40 | 11 |
| Mars |  |  | 0.17 / 0.06 | 1 |
| Phobos | 9,584.48 / 5,812.71 | 20,000 | 9,640.94 / 5,788.15 | 20,001 |
| Deimos | 87.40 / 58.68 | 200 | 87.44 / 58.64 | 201 |
| Jupiter |  |  | 0.30 / 0.12 | 3 |
| Io | 420.23 / 304.06 | 837 | 420.21 / 276.24 | 840 |
| Europa | 42.87 / 28.12 | 85.1 | 42.98 / 25.81 | 88.1 |
| Ganymede | 3.95 / 2.83 | 10 | 4.07 / 2.58 | 13 |
| Callisto | 4.21 / 2.64 | 10 | 4.33 / 2.54 | 13 |
| Saturn |  |  | 1.19 / 0.46 | 5 |
| Mimas | 2,594.23 / 1,652.94 | 5,100 | 2,593.44 / 1,505.65 | 5,105 |
| Enceladus | 661.69 / 475.24 | 1,320 | 661.83 / 432.05 | 1,325 |
| Tethys | 219.23 / 161.74 | 439 | 219.94 / 147.27 | 444 |
| Dione | 64.68 / 47.13 | 129 | 64.80 / 42.83 | 134 |
| Rhea | 12.05 / 8.87 | 24.1 | 12.46 / 8.05 | 29.1 |
| Titan | 3.58 / 1.87 | 10 | 4.55 / 1.91 | 15 |
| Iapetus | 0.11 / 0.05 | 10 | 1.20 / 0.44 | 15 |
| Uranus |  |  | 1.92 / 0.81 | 8 |
| Miranda | 310.73 / 226.57 | 620 | 311.29 / 206.27 | 628 |
| Ariel | 44.84 / 32.92 | 89.7 | 45.63 / 29.96 | 97.7 |
| Umbriel | 8.78 / 6.17 | 17.5 | 9.50 / 5.72 | 25.5 |
| Titania | 0.73 / 0.53 | 10 | 1.86 / 0.94 | 18 |
| Oberon | 2.73 / 1.80 | 10 | 3.75 / 1.96 | 18 |
| Neptune |  |  | 2.86 / 0.78 | 10 |
| Triton | 2.81 / 2.07 | 10 | 4.10 / 2.05 | 20 |
| Nereid | 0.82 / 0.16 | 10 | 2.86 / 0.81 | 20 |

- Limits, unchanged: Earth and Moon from [SS-02](../../../SS-02/research.md); the other planets from [SS-04A](../../../SS-04A/research.md), with RMS at most half; the 18 outer moons from [SS-05A](../../../SS-05A/README.md);
  Mars, Phobos and Deimos (1 mm, 20 m, 0.2 m) from [EXPLORER.md](../../../../EXPLORER.md), kept by [SS-06B](../../../SS-06B/README.md). Moon from the Sun: its own 10 mm limit is met too. Other moons add the planet's limit.
- Velocity limits exist for Earth, the Moon and six planets: all met, worst 0.0016 of 0.01 mm/s (Moon).
- Orientation: worst 0.0048" (Mimas) of 0.01". Earth 0.0005" from Horizons; 0.019" from the kept SPICE Earth kernel (limit 0.1", SS-03), sampled up to 27 Mar 2027. Matrices within 1e-12.
  Poles and spin directions also agree with IAU values that I entered by hand for 13 bodies. My first run failed for Triton because I had left out its pole's long swing; I added those terms, not a wider tolerance.
- Headers of 153 responses say what the app and documents say: ICRF, km and km/s, geometric, TDB, body centers, and the named solutions. 94 daily TDB − UTC values are 69.1838 to 69.1856 s; the app uses 69.184.
- Gaia: ID, RA, Dec, parallax, G, BP−RP, epoch and radial velocity match; XYZ within 1.5e-14 pc.

## Browser
Real mouse, touch and key events on the clean copy, 1440x900 and an emulated 390x844 phone; menus were set with arrow keys.
Route, 29 bodies by typed search (each centered; the planets' solar distances equal the raw rows), details of six bodies and Proxima, Sources, all five speeds, slider, day buttons, date, Now, both ends, replay, scale, trails, labels, moon filter, Gaia, drag, wheel and pinch.
True scale removes the rings and leaves the spheres unchanged (2e-7).
I looked at contact sheets of all 53 desktop and 53 phone screenshots in `shots/`: no broken view.
Earlier runs of my scripts failed on my own mistakes (field order, zoom beyond the ring distance, a menu that closes itself). One run with two browsers at once lost some connections to Python's server; the app recovered.

## Commands
```sh
# In the copy, after README.md's clone of blood-web at 49f7dca (I cloned the local copy):
export PATH="$PWD/.toolchain/toolchains/v0.0.26:$PATH"
blood test science/ ; blood test explorer/ ; blood test atlas/ ; blood test field/
blood build explorer.root -o public/sky.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3    # and atlas, stars, orbit
# From the project; PY is .sky-tools/spice/venv/bin/python, T this folder, C the copy, W a temporary folder:
$PY $T/plan.py "$PWD" $W/plan.json; PYTHONPATH=.sky-tools python3 $T/gaia.py "$PWD" $W/plan.json
node $T/sample.mjs $C/public $W/plan.json $W/out.json; $PY $T/compare.py "$PWD" $W/plan.json $W/out.json $T/science.json
PYTHONPATH=.sky-tools python3 $T/gaia.py "$PWD" $W/plan.json $W/out.json
TEST_PORT=18700 node $T/browser.mjs "$PWD" $W desktop    # or phone; also reload.mjs and datetype.mjs
```

## Limitations
- The references come from the same JPL solutions and kernels as the data. This tests the software, not physical accuracy. Earth after 27 Mar 2027 has only the Horizons check.
- The toolchain, Python packages and kernels were linked from this Mac, not installed afresh. The compiler cache was empty.
- Frame rates were not measured again. On the phone size, touch is emulated.

**NOT RUN:** downloads (Blood, blood-web, DuckDB, Gaia, Horizons; the kept responses exist and rebuild everything), the native desktop benchmark, `landmarks.rb`, the full mandatory suite (it ran in SS-08),
Firefox, Safari, a physical phone, and the owner walkthrough.
