# SS-04B v2 independent test: PASS

Candidate `206b518e3923e6329a15e1ed8431439818206e20a5720a635c74c542bdc541f4`; all 408 hashes matched before and after.
Exactly the four stated files differ from v1. Everything below was rerun on v2.

## The two v1 defects are fixed
verify-orientation-playback passed three of three runs at 1x and at 2x (one further 2x run also passed).
- Saturn: I drew each crop with and without the ring, at 11 latitudes and 3 times. The page's prediction matched the pixels
  in all 33 cases at each density. At 2x only the latitude 0 crop is covered, so the page now uses -15.
- Uranus: at v1's crop (latitude 30, 2x) the fault line reads 0.03 with the original pixel placement and 59 after a shift of
  one pixel down. The line did fall between 2 x 2 blocks.
- With every crop forced to count as covered, the page stops with "the ring crosses every crop of the map edge", as it should.

## Do the extra changes hide a real edge?
Not one that the page could show before. I injected faults into scratch copies; the threshold is 8.
Clean readings are at most 3.7 (Mercury at 2x). Weakest strengths detected, from the strengths tried
(gradients 0.12, 0.25, 0.5, 1; brightness 10, 20, 40, 80 levels of 765):

| Planet | Automatic gradient blend, 1x / 2x | Darker line | Brighter line |
|---|---|---|---|
| Mercury (unlit) | 0.25 / 0.12 | 10 to 20 | 10 to 20 |
| Venus (unlit) | 0.12 / 0.12 | 10 | 10 |
| Jupiter | 0.25 / 0.25 | 40 | **not detected, even at 80** |
| Saturn | 0.25 / 1 | 40 | **1x: not detected, even at 80**; 2x: 40 |
| Uranus | 0.5 / 0.5 | 40 | 40 |
| Neptune | 0.25 / 0.25 | 20 | 20 |

Limitation, not a defect: `public/verify-orientation-playback.js:253` picks crops by contrast. Jupiter's, and Saturn's at 1x, are at
latitude 0, where the screen is already white, so a brighter line cannot appear there. v1 used the same latitude. The known fault
(automatic gradients) draws a darker line there and is detected. To close the gap I forced latitudes +45 and -45 for both
planets: injected bright lines of 20 levels read 12.5 to 20, and the clean product reads at most 0.25. So the product has no such edge there.
Saturn at 2x has the smallest margin: full-strength gradients read 23.9, half strength 7.3 is missed.
[Table](weakest.txt), [raw](seam/).

## Fixture
Only Mercury's disclosure text changed. All landmark numbers are equal to v1, and landmarks.rb reproduces the file byte for byte.

## Gates A to D
Arcseconds, max / RMS; limit 0.01. 432 withheld, 49 shared knots, 2 endpoints. D limit 1e-12.
Rerun output is identical to v1's. C does not apply to Earth or the Moon.

| Body | Gate | Withheld | Shared | Endpoints |
|---|---|---|---|---|
| Earth | A | 5.463e-04 / 2.609e-04 | 1.709e-10 / 7.529e-11 | 2.744e-11 / 2.729e-11 |
| Earth | B | 1.793e-03 / 1.532e-03 | 1.733e-03 / 1.532e-03 | 1.515e-03 / 1.514e-03 |
| Earth | D | 1.78e-15 over 5,482 matrices | | |
| Moon | A | 1.073e-05 / 7.449e-06 | 6.891e-11 / 3.671e-11 | 2.958e-11 / 2.767e-11 |
| Moon | B | 1.073e-05 / 7.449e-06 | 7.242e-11 / 4.113e-11 | 5.741e-11 / 5.664e-11 |
| Moon | D | 4.44e-16 over 5,482 matrices | | |
| Mars | A | 4.208e-06 / 1.290e-06 | 1.562e-10 / 7.089e-11 | 4.580e-11 / 4.138e-11 |
| Mars | B | 4.209e-06 / 1.296e-06 | 3.002e-06 / 8.304e-07 | 5.007e-11 / 4.068e-11 |
| Mars | C | 3.792e-06 / 1.259e-06 | 1.013e-06 / 5.331e-07 | 9.132e-07 / 6.495e-07 |
| Mars | D | 2.00e-15 over 5,482 matrices | | |
| Mercury | A | 7.739e-07 / 5.349e-07 | 8.242e-11 / 4.803e-11 | 6.584e-11 / 5.032e-11 |
| Mercury | B | 7.739e-07 / 5.336e-07 | 1.149e-10 / 4.934e-11 | 9.724e-11 / 7.023e-11 |
| Mercury | C | 7.744e-07 / 5.390e-07 | 2.828e-08 / 1.568e-08 | 2.739e-08 / 2.312e-08 |
| Mercury | D | 4.44e-16 over 5,482 matrices | | |
| Venus | A | 1.231e-08 / 4.673e-09 | 8.300e-11 / 4.617e-11 | 3.974e-11 / 3.489e-11 |
| Venus | B | 1.292e-08 / 5.255e-09 | 1.171e-08 / 5.413e-09 | 5.877e-09 / 5.856e-09 |
| Venus | C | 1.146e-08 / 4.471e-09 | 3.528e-09 / 1.867e-09 | 2.396e-09 / 1.735e-09 |
| Venus | D | 4.44e-16 over 5,482 matrices | | |
| Jupiter | A | 1.201e-05 / 3.489e-06 | 2.032e-10 / 7.506e-11 | 9.442e-11 / 7.088e-11 |
| Jupiter | B | 1.441e-05 / 4.429e-06 | 1.201e-05 / 4.456e-06 | 9.435e-11 / 7.123e-11 |
| Jupiter | C | 9.279e-06 / 3.517e-06 | 3.664e-06 / 1.922e-06 | 3.149e-06 / 2.284e-06 |
| Jupiter | D | 2.00e-15 over 5,482 matrices | | |
| Saturn | A | 7.204e-06 / 3.060e-06 | 1.715e-10 / 6.523e-11 | 5.228e-11 / 4.653e-11 |
| Saturn | B | 9.605e-06 / 3.464e-06 | 6.003e-06 / 3.092e-06 | 5.155e-11 / 4.551e-11 |
| Saturn | C | 6.796e-06 / 2.572e-06 | 3.617e-06 / 1.912e-06 | 1.748e-06 / 1.236e-06 |
| Saturn | D | 2.00e-15 over 5,482 matrices | | |
| Uranus | A | 6.603e-06 / 2.057e-06 | 2.416e-10 / 1.021e-10 | 1.496e-10 / 1.424e-10 |
| Uranus | B | 6.603e-06 / 2.411e-06 | 6.003e-06 / 2.426e-06 | 1.350e-10 / 1.276e-10 |
| Uranus | C | 5.194e-06 / 1.844e-06 | 1.889e-06 / 9.774e-07 | 1.749e-06 / 1.577e-06 |
| Uranus | D | 2.44e-15 over 5,482 matrices | | |
| Neptune | A | 6.395e-06 / 3.158e-06 | 1.515e-10 / 7.542e-11 | 8.129e-11 / 6.493e-11 |
| Neptune | B | 6.552e-06 / 3.176e-06 | 3.002e-06 / 1.050e-06 | 7.737e-11 / 6.267e-11 |
| Neptune | C | 6.981e-06 / 3.075e-06 | 1.917e-06 / 9.406e-07 | 1.311e-06 / 9.347e-07 |
| Neptune | D | 2.44e-15 over 5,482 matrices | | |

Raw audit, spin, poles and Saturn's ring pole (0.0020 deg) pass. Offline rebuild is byte-identical. Earth, Moon and Mars equal SS-04A;
position data, sampler, WASM and renderer are byte-identical to it.

## Rest of the mandatory suite
| Check | Result |
|---|---|
| Negative tests | 239 of 240 rejected; the exception is the 1% Moon rate error, on the existing Moon tolerance |
| Blood science / explorer / atlas | 9 / 1 / 2 passed; both WASM files rebuild identically |
| All ten verify pages at 2x | PASS |
| Sky | 100,000 rows, eight nonempty views, zero misses |
| Mercury landmarks | Debussy 0.21 deg, Hokusai 0.07 deg; limit 1 |
| Flight route, ruler, drag, zoom, refocus, pick, ID search, catalog, play and pause | PASS, zero GL errors |
| Labels | Same as v1 and as the record requires |
| Screenshots | Fresh; I viewed the six planets, overview, Venus inspector and the return to Earth |

One 2x repeat stalled in my own page runner before the page was judged; I fixed the runner and repeated all three.
The only console error is a missing favicon.

Not run on v2: earth-playback (the layout page) at 1x, which FAILS; confirmed on v1 as an existing defect with output identical on SS-04A. Also not run: acquisition/check_sample.py (not assigned).
Pending, not passed: owner visual review, physical devices, other browsers. Tested only in headless Chrome on this Mac.
