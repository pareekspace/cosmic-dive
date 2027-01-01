# SS-05C v1: independent test

Verdict: PASS. Candidate SHA-256 `0f4a70f3...6d97`, 532 files, no mismatch before or after (`hashes.txt`).

## Science (raw-*.txt; own parser, maximum / limit in mm, 432 withheld rows)
| Moon | From planet | From Sun | Orientation max (arcsec) | Orbit to planet spin / planet orbit (deg) |
| --- | --- | --- | --- | --- |
| Miranda | 310.7 / 620 | 311.6 / 628 | 0.0004 | 4.4 / 97.7 |
| Ariel | 44.7 / 89.7 | 45.5 / 97.7 | 0.000002 | 0.0 / 97.8 |
| Umbriel | 8.36 / 17.5 | 9.30 / 25.5 | 0.000002 | 0.1 / 97.8 |
| Titania | 0.71 / 10 | 1.80 / 18 | 0.000001 | 0.0 / 97.8 |
| Oberon | 0.17 / 10 | 1.71 / 18 | 0.000001 | 0.2 / 98.0 |
| Triton | 2.81 / 10 | 3.85 / 20 | 0.00002 | 157.3 (retrograde) / 129.1 |
| Nereid | 0.005 / 10 | 2.86 / 20 | none | 28.9 / 6.8 |

RMS, velocity errors and the reruns for Jupiter's and Saturn's moons are in the same files.
Raw headers confirm ura184_merged and nep098_merged for moon, planet and Sun, and longitude east-positive on the five
moons of Uranus and Triton. Spins are negative about the IAU pole and match the direction of each orbit.
Nereid: no orientation in the data, sampler or interface, and no BODY802 rotation in the kernel. Osculating distance 1.40 to 9.63 million km.

## Requested points
1. **Inherited gaps, closed.** On all four systems a missing reference axis, a marker hidden always or at one time only, and two exchanged labels each fail (`faults.txt`).
2. **Direction:** production motion matches the raw orbit normal within 0.0001 deg. A wrong expected sense fails for Triton, Ariel and Nereid.
3. **Nereid:** eight invented orientations are refused, a frozen or drifting position fails (`verify-satellites`; the playback page sees only the frozen one), and the wording is correct in inspector, overview, sources and EXPLORER.md. Its 24 h trail fits; its full orbit does not, and EXPLORER.md says so.
4. **Changed checks, none weaker.**
   - Marker width: 13.96 px fails.
   - Motion start: frozen markers of Io, Miranda and Nereid fail.
   - Refusals: an accidental exception and a foreign message both fail.
   - Neptune zoom: at 10 steps the view is only just past the 5 million km switch and still passes; 13 adds margin.
   - Label exemptions (`browser/instrumented-labels.txt`): Io at 0 h, hidden by Jupiter. For Uranus, Titania and Oberon are outside the label area at all five times in views 0 and 1; in view 2 Titania at 0, 6 and 12 h and Oberon always; in view 3 Oberon at 0, 6 and 12 h. Each is labelled and tested later in view 2 or 3.
5. **Reversed orbit, reproduced.** Rows reversed with velocities negated are accepted for all 18 moons, and also for the Moon, Phobos and Deimos (`negative-*.txt`, `reversed-inner.txt`). A user would see it only if a published data file were itself wrong, since the viewer does not check the file's SHA-256. `verify-satellites` fails on it; `verify-satellites-playback` does not. The shipped data are correct.
6. **Earlier bodies:** 0 of 270,606 vectors and matrices differ from the baseline. 91 of 109 views are identical; the rest are Uranus and Neptune (`unchanged.txt`). Dock passes at three sizes for four systems. The overview says 21 moons and that they are a selection.
7. **Suite:** see below.

## Suite
| Part | Result |
| --- | --- |
| Negative cases | 452 Uranus, 205 Neptune, 365 Jupiter, 638 Saturn: all refused |
| Earlier orientation set | 239 of 240; the known 1 percent Moon rate error is accepted, as in SS-04B |
| Offline rebuild, Blood tests, WASM | identical; 9, 1 and 2 pass |
| 12 verify pages at 2x | all pass |
| earth-playback at 1x | FAIL, 315 layout failures, identical to the baseline |
| Flight route | zero GL errors |
| Occlusion | 123 epochs behind Uranus, 20 behind Neptune, 77 behind Jupiter, 83 behind Saturn; no disagreement |
| Labels, ring order, dock, 18 viewer data faults | PASS |

## Notes
- `verify-satellites-playback` meets a real occlusion only for Io at 0 h. A marker wrongly shown behind its planet passed there for 602 and 801, and Uranus's moons have no occlusion in those views either. This is no regression. `occlusion.mjs` covers it.
- `hidden-front` passes are not misses: that fault hid no marker in the views the page inspects.
- My own script faults, fixed and rerun: a variable clash in `raw.py`, a global name clash in one injected fault, and too close a view for Titania in `moons.mjs`.
- Uranus's outer moons start above the view at common zooms; zooming out shows them.
- Not run: `acquisition/check_sample.py` (not assigned). Pending: owner visual review, physical devices, other browsers.
