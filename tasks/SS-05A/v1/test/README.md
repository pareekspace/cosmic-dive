# SS-05A v1 independent test: PASS

Candidate `1eaf23ed67ae136a2773dea19729904728296919b833ce7930470bc0314a1906`; all 453 files matched before and after ([hashes](hashes.txt)).
Baseline SS-04B v2 matched, except that its scratch ROADMAP.md link dangles; the project file has the listed hash.

## Positions
Production sampler with the real sky.wasm, against raw responses read by my own parser ([raw.py](raw.py), [output](raw.txt)).
Knots and endpoints are exact. Columns: maximum / RMS in mm.

| Moon | 144 midpoints | 432 withheld, Jupiter | Limit | 432 withheld, Sun | Limit | Velocity, withheld (mm/s) |
|---|---|---|---:|---|---:|---|
| Io | 420.2 / 413.5 | 420.2 / 277.8 | 837 | 420.2 / 277.8 | 840 | 2.152 / 1.602 |
| Europa | 38.41 / 37.39 | 38.38 / 25.12 | 85.1 | 38.38 / 25.11 | 88.1 | 0.1965 / 0.1449 |
| Ganymede | 3.874 / 3.831 | 3.869 / 2.574 | 10 | 3.991 / 2.576 | 13 | 0.0198 / 0.0149 |
| Callisto | 0.264 / 0.251 | 0.263 / 0.168 | 10 | 0.401 / 0.200 | 13 | 0.0013 / 0.0010 |

Raw audit passed: jup365_merged for target and center, body centers, geometric, ICRF, TDB, km and km/s, epochs, counts, west longitude.
Sun query minus (Jupiter plus moon) is at most 0.19 mm. Velocity is my own derivative of the same cubic; the viewer has none.
The offline rebuild is byte-identical ([output](rebuild.txt)).

## Orientation (arcseconds, maximum; limit 0.01)
| Moon | Horizons, 432 withheld | SPICE, 1,296 withheld |
|---|---:|---:|
| Io | 7.1e-6 | 7.2e-6 |
| Europa | 1.0e-5 | 1.0e-5 |
| Ganymede | 8.1e-7 | 8.7e-7 |
| Callisto | 2.7e-7 | 2.9e-7 |

Matrix error at most 2.0e-15. Spin is forward at the kernel's rates, and +X faces Jupiter within 2.8 degrees.
The production rotation comes from the same kernel, so Horizons is the independent check. +Y was measured for Io only.

## Other checks
| Check | Result |
|---|---|
| Negative tests ([output](negative.txt)) | 324 of 324 refused; the real viewer also refused nine bad or missing files, with no fallback |
| Existing bodies | Positions and orientations bit-identical at 6,443 times |
| Same inputs on baseline and candidate ([output](unchanged.txt)) | 98 of 109 states identical, pixels included. The rest are Jupiter, and one changed sentence for Earth and Mars |
| Each moon, real mouse and clock ([output](browser/moons.txt)) | Name, ID, label, moving pick, tracking, pause, reverse scrub, endpoint, replay, refocus, inspector: PASS. Marker within 0.05 px of its trail |
| Occlusion, own camera ([output](browser/occlusion.txt)) | 64 moon epochs behind Jupiter: marker hidden, and 11 picks gave Jupiter. 10 epochs in front from the default view: shown |
| Switch to the heliocentric arc ([output](browser/dock.txt)) | Between 4.95 and 5.05 million km for Jupiter; 1.98 and 2.02 for the other seven |
| Dock at 375x812, 1024x768, 1440x900 | Every new moon reached by scrolling and pressed; 12 entries again at Earth |
| Blood science / explorer / atlas ([output](blood.txt)) | 9 / 1 / 2 passed; both WASM files rebuild identically |
| All 12 verify pages at 2x | PASS |
| earth-playback at 1x | FAIL, known (SS-07); 343 layout failures, output identical to the baseline |
| Flight route, ruler, drag, zoom, refocus, selection, catalog ID ([output](browser/route.txt)) | PASS, zero GL errors |

Some first runs of my own scripts failed on script mistakes (path indexing, a reused variable name, a view with nothing behind Jupiter).
I corrected the scripts, not the limits, and reran them. The only unprovoked console error is the missing favicon.

## Observations, not defects against the record
- On a 375 px wide screen Callisto's marker can lie off screen in the widest view that I tried, and by calculation its orbit
  is wider than the screen even at 5 million km. The comment at `public/explorer.js:91` ("still fits the view") does not hold there.
- With Jupiter in focus, the dock is wider than the window at all three sizes, and its scrollbar is hidden. Phobos and Deimos are
  then out of sight at 1024 and 1440 px until scrolled.
- Trails are drawn over the moon in focus, as they already are for Earth's Moon.
- The viewer's shape checks accept a single Io knot that is wrong by 1 km (10 km is refused) and a consistent 600 s shift.
  The file hashes and the verify page cover this, not the viewer.

Not run: acquisition/check_sample.py (not assigned).
Pending, not passed: owner visual review, physical devices, other browsers. Tested only in headless Chrome on this Mac.
