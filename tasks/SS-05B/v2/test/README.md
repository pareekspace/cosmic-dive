# SS-05B v2: independent retest

Verdict: PASS. Candidate SHA-256 `3830df20...a4ce`, 492 files, no mismatch before or after (`hashes.txt`).
Every result below was run on v2. v1 scripts were reused, v1 results were not.

## v1 defect: fixed
- Removing one label fails `verify-satellites-playback`: Iapetus, Mimas, Titan, Rhea, Io, Callisto, Iapetus only near the right edge, and Dione at 64,800 s only (`faults.txt`).
- The self-check is not vacuous. A blind check or one accepting any label fails as "Label test missed the removed label"; the v1 exemption or an empty list fails as "Labels never tested".
- Of 55 moon-time pairs, 54 are tested. The only exemption is Io at 0 s, whose marker is hidden behind Jupiter (`browser/instrumented-labels.txt`).

## Other changed checks
- The old marker text or no text fails `verify-playback`. Removing the ring disclosure fails `verify-satellites-playback`.
- With the `parentName` check disabled for one planet at a time, `verify-satellites` fails for Jupiter and for Saturn.
- Time panel: never larger than the baseline at 226 window sizes; one line shorter at 390 px width (`browser/panel.txt`).

## Suite
| Part | Result | File |
| --- | --- | --- |
| Saturn moons, raw audit and limits | PASS, Mimas 2591 of 5100 mm | raw.txt |
| Jupiter moons, raw audit and limits | PASS, Io 420.2 of 837 mm | raw-599.txt |
| Earlier bodies, orientation | PASS | gates-planets.txt |
| Baseline identity, 6,443 times | 0 of 180,404 differ | negative.txt |
| Negative cases | 601 of 601 and 324 of 324 refused; earlier orientation set 239 of 240, see limits | negative*.txt |
| Offline rebuild, Blood tests and WASM | identical; 9, 1 and 2 pass | rebuild.txt, blood.txt |
| 12 verify pages at 2x | all pass | browser/ |
| earth-playback at 1x | FAIL, 315 layout failures; baseline 343. No new failure; 28 gone at 390 px width | browser/earth-playback-1x*.txt |
| Flight route | zero GL errors | browser/route.txt |
| Interaction, occlusion, labels, ring order, dock | PASS; 9 of 9 viewer data faults shown | browser/ |
| Unchanged states | 94 of 109 identical; the rest are Saturn views and the reworded marker sentence | unchanged.txt |

## Limits and notes
- A 1 percent error in our Moon's rotation rate is still accepted by the loader. The accepted SS-04B record and the SS-05A baseline show the same.
- `moons.mjs` no longer expects a moon behind Saturn in its default view, where none passes. `occlusion.mjs` covers this: 80 epochs, no disagreement. That script turns names off, so `saturn-moon-behind.jpg` has no labels.
- `moons.mjs` was run in two halves, `moons-1` and `moons-2`.
- Observation, as in v1: Enceladus's radius text is hard to read over Saturn at 1440x900.
- Not run: `acquisition/check_sample.py` (not assigned). Pending: owner visual review, physical devices, other browsers.
