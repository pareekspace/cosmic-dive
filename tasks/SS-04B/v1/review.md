# SS-04B v1 review (preliminary)
Candidate `4c47cb887e80347322750436461414103307761f5be2e7631c52a871b0a2237a`; all 408 file hashes match.
**Verdict: APPROVED, preliminary.** Final approval needs the tester's full-suite evidence on this exact tree.

## Independently checked
- Scope: the manifest differs from SS-04A (`d4c34680`) only in allowed paths. Earth, Moon and Mars raw
  responses are byte-identical; their production tracks and withheld references are unchanged.
- Acquisition: an offline rebuild in a scratch copy, without HORIZONS_CONTACT, reproduces both JSON files
  byte for byte. Requests are serial, never retried, 2 s apart. The contact is read only from the environment and
  passed to curl on stdin. No email address was found in acquisition, public JS/HTML/JSON, cache/jpl, this task or the root guides.
- Longitude and spin: the site echo, its E/W label, measured Y = Z x X and per-body spin sign are all checked.
- Gates A to C: production sampler against Horizons at most 0.000012" for the six new bodies (0.00055" for Earth).
  `spice.py` rerun: SPICE at most 0.000012", IAU formulas at most 0.000001". Limit 0.01".
- orientation.js: the Earth, Moon and Mars pole, rate and margin checks are unchanged. The neighbor bound is stricter for all
  three (0.9996018, 0.9999995, 0.9996238; was 0.9996). It is looser for Jupiter (0.9977) and Saturn (0.9980),
  as their turn requires; the 0.1% signed-rate check is the effective guard. 81 of my own mutations were
  rejected: reversal, reversed conjugate, 180 degree flip, skipped knot, swapped neighbors and all 36 body exchanges.
- Runtime: one sampler, one Blood slerp. No position, camera, trail or renderer code changed. Changed modules and data use
  `orient3`. Inspector, overview and Sources text match each body's model; attribution is kept.
- Tests: removed "fixed map" assertions are replaced by rotation, pole, spin and wording checks. The lerp exemption for
  Mercury and Venus is sound: they turn under 0.1 degrees per step.

## Displaced-map self-check, 2 to 2.6 degrees: justified
The acceptance limit stays 1 degree. This changes only the size of the deliberate error, for Mercury alone.
At Hokusai (57.84 N), 2 degrees of longitude is 1.06 degrees on the sphere. With the measured center it gives 1.01, too
close to the limit to test reliably; 2.6 gives 1.33. Lyot already gives 1.21 on Mars.

## Mercury landmarks: acceptable
Offsets recomputed from the outlines are 0.21 (Debussy) and 0.07 degrees (Hokusai). `landmarks.rb` reproduces the
fixture. Both rims are visible in the crops, and the crop crosshairs are not on the published points. Kuiper shows no
traceable rim, so its rejection follows the fixed rule. Knowing the coordinates could bias a trace by a fraction of the
crater radius (about 1 degree), so 0.07 to 0.21 is not a blind accuracy figure. It could not hide a mirrored map or wrong meridian.

## Findings
No blocking defects.
1. **Low, disclosure.** `public/check-landmarks.json` (`mercury.rule`) and `EXPLORER.md:241-246` omit that the published
   coordinates were seen before tracing; only the task record says so. The `tasks/SS-04B/gazetteer/fetch.py:1-2` header still
   states the intended blinding. Remedy: add one sentence to EXPLORER.md, now if a v2 is needed, otherwise at handoff.
2. **Low, evidence.** `verify-orientation-playback.js:241`: the seam limit (8 of 765) was set after measuring (at most 5 normal,
   12 to 79 defective). It is an empirical regression threshold, not a pre-fixed gate. The tester should report the margins.

Preference only: `EXPLORER.md` could say that Uranus's backward turn is relative to its IAU north pole in the inspector too.

## Not verified here
Browser pages, GL errors, screenshots, Blood tests and the flight route (tester). Owner visual, physical-device and
other-browser gates remain pending. The 1x-density layout failure said to exist on SS-04A needs tester confirmation.
