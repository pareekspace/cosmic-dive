# SS-05B v2 — independent review
Candidate `3830df20f41455cd99ecc9ca3ab28ced61174ae071c3510961e7e72667d4a4ce`, all 492 hashes verified. Only the seven stated files
differ from v1.
**Verdict: APPROVED, pending tester evidence**, with three test gaps that SS-05C must close before it adds moons.

My v1 finding was wrong. I noted that the check could miss a label near the edge and called it low because a stricter run passed.
That showed the viewer was right, not that the gate worked. I should have removed a label, as the tester did.

## Requested checks
- (a) `labeled` equals the explorer's rules: x from 0 to the width, and marker y from 88 to height - 142 (label y 75 to height - 155).
  Against SS-05A it exempts only markers off screen sideways, which the viewer never labels. No other exemption.
- (b) The removal self-check cannot pass on an empty set: every moon must have been tested at least once. With Iapetus's label
  removed in a scratch viewer the page now fails, "Iapetus has no label at 0".
- (c) `clear` is used only to choose a marker to pick.
- (d) The wrong-name fault changes any name. I instrumented all numerical mutations: none throws by itself, none is a no-op,
  and every refusal comes from the viewer's own validation message.
- (e) Wording is accurate. The Saturn sentence appears for Saturn's system only and is tested on the planets' details. The assertion in
  verify-playback.js still demands an exact phrase, so it is not weaker.

## (f) Checks that can pass while their subject is broken
All three existed in the approved SS-05A page; v2 did not introduce them. Each was shown by a fault in a scratch copy.

| Severity | Gap | Fault that still passes |
|---|---|---|
| Medium | verify-satellites.js, `if(r.orientation)`, and verify-satellites-playback.js:175: a reference without axes skips the 0.01" gate silently | Axes removed from every reference: both pages PASS |
| Medium | verify-satellites-playback.js:100: a hidden marker is assumed to be behind the planet | Io's marker hidden after 50,000 s: PASS |
| Medium | verify-satellites-playback.js:72: only the label's name is tested, not its place | Titan's label moved 300 px: PASS |

Remedies: require `!!reference.orientation===!!track.orientation`; accept a hidden marker only if its trail point lies on the planet's disk;
require the label at the marker's x - 9 and y - 13 plus a multiple of 26 px.

They do not invalidate this candidate. All 11 references contain axes. A scratch page with the last two remedies passes on the
real viewer (54 labels in place, one hidden marker, on the disk) and fails on both faults.
The first gap matters most for SS-05C, where Nereid has no orientation by design.

Also low: the motion check (line 140) reads a hidden marker's old coordinates; marker-on-trail checks cover the same behavior.

One of my runs, with several browsers in parallel, stopped at startup with "The source image cannot be decoded". It passed when
repeated alone. I attribute it to load, not proven.

## Pending
Tester's full suite on v2. Owner visual, physical-device and other-browser gates remain pending.

## Final evidence check, 2026-12-31
**Final verdict: APPROVED** on `3830df20f41455cd99ecc9ca3ab28ced61174ae071c3510961e7e72667d4a4ce` (492 hashes matched again).

- [Tester evidence](test/README.md) covers the mandatory suite and every acceptance item on v2: raw-data limits and axes for Saturn's
  and Jupiter's moons, earlier bodies identical, negative cases, rebuilds, Blood tests, all 12 verify pages at 2x, flight route with no
  GL errors, dock at three sizes. The figures I compared match the result files, which are all dated after the v2 candidate.
- The known exceptions are reported, not hidden: the layout page at 1x (SS-07) and the 1% Moon rate error (accepted in SS-04B).
  check_sample.py was not run and is not claimed; no Gaia file changed.
- My three inherited test gaps do not block this candidate, because each subject was verified another way on it:
  - Reference axes: present for all 11 moons, and the tester compared the raw Horizons axes directly.
  - Hidden markers: the tester's occlusion runs found no disagreement, and my scratch page found the one hidden marker on the disk.
  - Label position: my scratch page found all 54 tested labels beside their markers.
- **Condition for SS-05C:** close all three before Uranus and Neptune are added, and show each by a fault that now fails.

Owner visual review, physical devices and other browsers remain pending, not passed.
