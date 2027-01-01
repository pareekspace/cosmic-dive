# SS-05B v1 independent test: FAIL (one weakened check; the product itself passes)

Candidate `e7cf94328cb37328d1833d8538f1db73bec14ddd1945b5f006e4df05d02b4749`; all 492 files matched before and after ([hashes](hashes.txt)).
Baseline SS-05A v1 matched.

## Defect
`public/verify-satellites-playback.js:67` and `:106`. A label is no longer required when a marker is within 20 px of the left or
120 px of the right edge. The explorer has no such rule, and nothing needs the exemption:
- It exempts Iapetus at all five tested times (x = 876 to 882 of 960). Its label is present every time
  ([log](browser/instrumented-labels-and-picks.txt)).
- With the SS-05A condition restored, the page passes at 1x and at 2x.
- With Iapetus's label removed from a scratch copy of the viewer, the candidate's page still passes. The SS-05A condition reports
  "Iapetus has no label at 0" ([faults](faults.txt)).
- In 2,352 views at four sizes, none of 9,923 markers on screen lacked its label ([log](browser/labels.txt)).

Only a marker that is really off screen (x below 0 or above the width) needs an exemption. The separate use of `clear` for choosing
a marker to pick is sound.

## The other changed checks are not weaker
- **Centered sphere.** I gave Saturn no rotation, a frozen one, a transposed one, Titan's, and one 180 degrees off; Jupiter none and one 1% fast.
  verify-orientation-playback fails in all seven. verify-planets-playback fails in six: it measures turn rate, so it never saw
  a constant longitude offset, before this change either.
- **Marker search.** Every pick hit the intended moon at its own marker, during playback, with the next marker at least 20 px away.
  Picking a neighbor, a 25 px click offset and a shifted marker each make the page fail.

## Positions
Production sampler with the real sky.wasm, against raw responses read by my own parser ([output](raw.txt)). Maximum / RMS in mm.
Knots and endpoints are exact.

| Moon | 144 midpoints | 432 withheld, Saturn | Limit | 432 withheld, Sun | Limit | Velocity, withheld (mm/s) |
|---|---|---|---:|---|---:|---|
| Mimas | 2591 / 2235 | 2591 / 1502 | 5100 | 2591 / 1502 | 5105 | 13.27 / 8.66 |
| Enceladus | 661.7 / 645.5 | 661.7 / 433.7 | 1320 | 662.2 / 433.7 | 1325 | 3.388 / 2.501 |
| Tethys | 219.1 / 219.0 | 219.1 / 147.1 | 439 | 219.8 / 147.2 | 444 | 1.122 / 0.849 |
| Dione | 64.7 / 63.9 | 64.7 / 42.9 | 129 | 64.9 / 43.0 | 134 | 0.331 / 0.248 |
| Rhea | 12.04 / 12.03 | 12.04 / 8.08 | 24.1 | 13.17 / 8.09 | 29.1 | 0.062 / 0.047 |
| Titan | 0.176 / 0.169 | 0.176 / 0.113 | 10 | 1.205 / 0.468 | 15 | 0.0009 / 0.0007 |
| Iapetus | 0.002 / 0.001 | 0.002 / 0.001 | 10 | 1.198 / 0.430 | 15 | 0.00001 / 0.000004 |

Raw audit passed: sat441l for moons and Saturn, DE441 for the Sun, body centers, geometric, ICRF, TDB, km and km/s, epochs, counts,
west longitude. Sun query minus (Saturn plus moon) is at most 1.18 mm. The offline rebuild is byte-identical ([output](rebuild.txt)).

## Orientation (arcseconds, maximum; limit 0.01)
| Moon | Horizons, 432 withheld | SPICE, 1,296 withheld |
|---|---:|---:|
| Mimas | 4.2e-3 | 4.2e-3 |
| Enceladus | 3.6e-6 | 3.0e-6 |
| Tethys | 2.4e-4 | 2.4e-4 |
| Dione | 1.7e-6 | 1.4e-6 |
| Rhea | 5.2e-6 | 5.2e-6 |
| Titan | 2.4e-7 | 2.4e-7 |
| Iapetus | 8.1e-8 | 8.1e-8 |

Matrix error at most 2.0e-15; spin directions and rates pass. +Y was measured for Mimas only.
In the IAU model +X points up to 10.9 degrees from Saturn for Mimas, 5.5 for Iapetus and 5.1 for Enceladus. Horizons and SPICE agree on
this, so it belongs to the model, and plain surfaces do not show it. My first script had a rough 8 degree gate here, which is not a
requirement; Mimas exceeded it, and I now only print the value.

## Other checks
| Check | Result |
|---|---|
| Negative tests ([output](negative.txt)) | 601 of 601 refused; the real viewer refused nine bad or missing files, with no fallback |
| Existing bodies, Jupiter's moons included | Positions and orientations bit-identical at 6,443 times |
| Same inputs on baseline and candidate ([output](unchanged.txt)) | 100 of 109 states identical, pixels included; the other nine are Saturn |
| Each moon, real mouse and clock ([six](browser/moons.txt), [Iapetus](browser/moons-iapetus.txt)) | Name, ID, label, moving pick, tracking, pause, reverse scrub, endpoint, replay, refocus, inspector: PASS |
| Behind Saturn, own camera ([output](browser/occlusion.txt)) | 80 moon epochs behind: marker hidden, 14 picks gave Saturn. 36 in front: shown |
| Rings ([output](browser/labels.txt)) | Draw order right for all 348 rays where a moon's disk meets Saturn or its ring, 55 of them behind the ring. All 12 centers behind the ring kept their marker; Titan, Tethys and Mimas were picked there |
| Switch to the heliocentric arc ([output](browser/dock.txt)) | Between 8.91 and 9.09 million km for Saturn; Jupiter 5, others 2 |
| Dock at 375x812, 1024x768, 1440x900 | All seven moons, Sun and Phobos reached by scrolling and pressed; 12 entries again at Earth |
| Blood science / explorer / atlas ([output](blood.txt)) | 9 / 1 / 2 passed; both WASM files rebuild identically |
| All 12 verify pages at 2x | PASS |
| earth-playback at 1x | FAIL, known (SS-07); 343 layout failures, identical to the baseline |
| Flight route ([output](browser/route.txt)) | PASS, zero GL errors |

`browser/moons.txt` ends in FAIL because of my script: it did not zoom out far enough to show Iapetus (nine lines), and it expected
a moon behind Saturn from the default view, where none passes. The Iapetus and occlusion runs above replace those parts.

## Observations
- Confirmed: at 1440x900 and the start time, Enceladus's radius ("252.1 km") is nearly unreadable over bright Saturn. The title and
  the "Natural satellite" line are weaker too. The same value is in Object details.
- EXPLORER.md states the ring rule for markers. The viewer's own text does not: it only says that paths behind the planet are shown.
- The panel's "Enhanced rings, not to scale" means the markers, but beside Saturn it reads as if it meant Saturn's rings.
- On a wide screen the dock does not show Iapetus until it is scrolled, and its scrollbar is hidden.
- Label text can run off the right edge of the window.

Not run: acquisition/check_sample.py (not assigned).
Pending, not passed: owner visual review, physical devices, other browsers. Tested only in headless Chrome on this Mac.
