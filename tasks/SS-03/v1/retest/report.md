# SS-03 v1 independent test · 2026-12-30

**Verdict: FAIL.** The rotation itself passes every numerical and regression check. The new check page and one app text need repair, and gate E is not proven for every landmark.
Physical-device touch and owner visual approval: PENDING.

Candidate `0acaa374…4c8c`, 334 files: 0 mismatches [before](candidate-before.txt) and [after](candidate-after.txt). Port 8765 served the candidate.

## Gates
| Gate | Earth | Moon | Mars | Result |
|---|---|---|---|---|
| A, withheld Horizons (432 each), max | 0.00055" | 0.000011" | 0.000004" | PASS (0.01") |
| B, SPICE N0067, 1,000 random + 145 knots + 481 at 180 s + ends, max | 0.00180" | 0.000011" | 0.000004" | PASS (0.1 / 1 / 0.01") |
| B, RMS (random) | 0.00154" | 0.000007" | 0.000001" | |
| C, own recomputation, max | 0.056"; 0.015" with pole corrections | 9.91" | 0.000003" | PASS (0.1 / 20 / 0.01") |
| Orthonormality / determinant | 2.0e-15 / 2.2e-15 over all bodies | | | PASS (1e-12) |
| Spin about +Z, deg/h | +15.0411 | +0.5490 | +14.6205 | PASS |
| E, landmarks | see below | | | NOT PROVEN for Seixas and Arsia |

[SPICE](spice.txt), [A and C](gate_ca.txt), [offline rebuild byte-identical](rebuild.txt), [invalid input](invalid.txt), [Blood](blood.txt): 10 tests, sky.wasm byte-identical, 2,000,000 old/new calls bit-identical.

- **Moon:** Horizons matches NAIF's MOON_ME (DE440 aligned to the DE421 mean-Earth frame) to 0.00001", so there is no excess to separate. The DE421 kernel is not available, so a pure DE421/DE440 difference was not measured.
- **Constants in C:** Mars and Moon parsed from pck00011.tpc. Earth: IAU 1976/1980/1982 expressions, 35 largest nutation terms and IAU 2000 pole corrections written from the tester's memory; UT1 and polar motion from research.md section 2.
- **Withheld data:** nine separate 3-minute queries, no shared file or hash with the nine 10-minute production queries; only the check pages load it.

## Defects
**D1, medium. The new check page is unreliable.** `verify-orientation-playback.html`, unmodified, on port 8765: 1 pass, then 5 of 5 completed runs failed with "Rotation changed labels Earth 0".
Cause: it compares two frames before both have loaded the star catalogue, so one shows a star label (Wolf 359) and the other does not. Scratch copies that wait 4 s longer pass that step. Not a rotation fault.
Reproduce: reload the page several times in a visible tab.

**D2, medium. "Landmarks PASS" is not evidence of map alignment.** `register()` compares the render with the same map file. With the Moon and Mars maps displaced by 90 degrees the page still printed 0.000 degrees and "Landmarks PASS". It does prove map-to-screen placement. The three Earth coast checks are real.

**D3, medium. A disclosure was lost.** The Earth, Moon and Mars details panels said "Surface and orientation are illustrative". They no longer say the surface imagery is illustrative ([old and new text](app-text.json)). Only the general footer still does. AGENTS.md requires illustrative graphics to be identified.

**D4, low.** The grid validator accepts Earth and Mars states swapped, or a time-reversed Earth track. The check pages would catch either.

## Gate E: three separate errors
**Rotation model:** under 0.002". **Map to screen:** my own fit against withheld axes: at most 0.003 deg for Earth and Moon ([data](map-to-screen.json)), 0.0003 deg for Mars [close up](map-to-screen-mars-close.json) (0.09 deg at its small default size). A 180 s error reads about 0.65 deg.
**What remains is map registration plus feature definition:**

| Feature (limit) | Offset | Uncertainty | Reading |
|---|---|---|---|
| Cape Agulhas (0.25) | 0.03 | 0.05 | Inside |
| Pointe des Almadies (0.25) | 0.04-0.08 full map; 0.14-0.22 at runtime size | 0.09 | Inside; small headland blurs at 4096 |
| Ponta do Seixas (0.25) | 0.01 across the coast; **0.25-0.37 along it** | 0.4 along | **My extreme-point value exceeds the limit.** The coast is flat to one texel from 7.1 to 7.9 S, so its latitude cannot be resolved |
| Tycho (0.5) | 0.10 | 0.2 | Inside |
| Copernicus (0.5) | 0.11 | 0.15 | Inside by outline points on paired terraces. Automatic circles gave 0.7, but cut visibly across the terraces |
| Tsiolkovskiy (0.5) | 0.36 | 0.15 | Inside |
| Olympus Mons, edifice (1) | 0.21 | 0.3 | Inside |
| Lyot (1) | 0.18 by outline; 0.65 automatic | 0.3 | Inside |
| Arsia Mons, caldera (1) | 0.55 automatic; 0.75 by outline | 0.4 | **Central value inside, but values above 1 cannot be excluded.** Reviewer about 1.0, developer about 0.9 |

- Methods: [global circle vote](hough.txt), [hand outlines with Monte Carlo](handfit.txt), [coast](landmarks.txt), [Seixas profile](seixas-profile.txt), [views](views.png). My first automatic rim fits are **rejected**: a [control](rimbias.txt) showed they follow their starting point.
- Arsia: no project source says whether the published point means the edifice or the caldera. The caldera lies south of it on this map. I believe the Gazetteer point describes the whole mountain, but that is from memory.
- Registration cross-check ([data](registration.txt), [picture](registration.png)): Byrgius A, Dionysius and Censorinus 0.04-0.05 deg, Korolev on Mars 0.12 deg. This points to feature definition, not map shift, for Arsia. Their coordinates are from memory. Kepler (0.32) is biased by shadow, and Giordano Bruno's centroid locked onto a neighbour.
- **Coordinates still to confirm in the USGS Gazetteer:** Tycho -43.31, -11.36; Copernicus 9.62, -20.08; Tsiolkovskiy -20.38, 128.97; Olympus Mons 18.65, 226.20; Arsia Mons -8.35, -120.09 (and its definition); Lyot 50.47, 29.3 (and latitude type). Earth capes are from Wikipedia: -34.833, 20.000; 14.741, -17.530; -7.149, -34.797.
- Physical check: GPU sub-solar points equal the research table for all bodies at 0 h and 24 h; Moon sub-Earth 7.181/2.671, 7.420/3.388, 7.556/4.047 as in the table. Earth shows the Pacific lit at 0 h and Africa at 12 h.

## Developer test changes
- **Dividing out shading: justified.** Without it the Arsia correlation falls to 0.587 (page threshold 0.8) but the offset stays 0. That threshold is not an owner limit.
- **Step 0.03 to 0.02: not tuning.** Almadies reads 0.244, 0.228, 0.212, 0.213 at 0.03, 0.02, 0.01, 0.005 deg: it converges and passed before. ([runs](dev-test-variants.json); the two finest were read from the page.)

## Browser
- Other seven pages: PASS. Sky: 100,000 rows, eight nonempty views, 0 misses.
- [Against the old copy](regression.json): 75 sphere draws, trails, labels, ruler and 72 picks identical; eight non-rotating bodies and Deimos pixel-identical. One Phobos view differs only where Mars turns behind it.
- [Playback](playback.json): pause, resume, endpoint, replay and unfocused bodies correct. Scrubbing back gives [bit-identical orientation](reversibility.json); the camera keeps a remainder of about 1e-7, and scrubbing the old build is not pixel-exact either.
- [Seam](seam.json): none on the three bodies; the [picture](seam.png) includes a control without the fix (bottom row), where the line is visible.
- [Standard sizes](layout.json): 63/63 correct and identical to the old copy. Known panel cover remains at 667x375 and 800x360.
- [Bad orientation.json](faults.json): nine cases stop with a message, control starts. The whole explorer is then unusable, as with earth.json.
- Route at 1024x768: Earth, Solar system, Nearby stars, Proxima and its dialog, Earth. GL 0, no script errors.
- Text: frame, prediction date and inferred alignment are correct and not overstated, apart from D3.

## Not executed
Physical devices, other browsers, Gazetteer lookup (no external requests allowed), pure DE421 comparison.

## For owner review
Earth [0 h](earth-0h-1024x768.jpg), [12 h](earth-12h-1024x768.jpg), [375x667](earth-12h-375x667.jpg); Moon [0 h](moon-0h-1024x768.jpg), [12 h](moon-12h-1024x768.jpg); Mars [0 h](mars-0h-1024x768.jpg), [12 h](mars-12h-1024x768.jpg).
