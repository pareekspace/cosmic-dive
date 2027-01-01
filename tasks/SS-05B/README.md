# SS-05B — Saturn satellite system
Status: ACCEPTED by Amit on 2026-12-31, visual and device gates open (v2, one repair cycle used) · owner authorized 2026-12-31.
Dependency: SS-05A v1 `1eaf23ed` ([record](../SS-05A/README.md)), tester PASS and reviewer APPROVED; the regression baseline.
Requirements, limits, sources and acceptance: the [shared record](../SS-05A/README.md), for Mimas 601, Enceladus 602,
Tethys 603, Dione 604, Rhea 605, Titan 606 and Iapetus 608. At most two repair cycles.

Position limits (mm, relative to Saturn): 5100, 1320, 439, 129, 24.1, 10, 10. Sun-centered adds Saturn's 5 mm.
Solutions: sat441l for the moons and Saturn; the Sun is DE441 in Sun-centered queries. Rings unchanged, no invented offsets.

Also in this task, from the SS-05A review:
- Correct the comment at explorer.js:90-91 (the widest orbit does not fit on narrow screens).
- Restrict `radiusSource` to known text before it reaches the inspector.
- Task-neutral product name in the satellite script's User-Agent.
- Refresh old `?v=` tags in verify-planets.js, verify-orientation.js and verify-orientation-playback.js (no other change there).
- Recheck the dock with seven moons at 375x812, 1024x768 and 1440x900: every entry reachable. Redesign stays in SS-07.

## Candidate v1
[Manifest](v1/candidate.txt), 492 files, SHA-256 `e7cf94328cb37328d1833d8538f1db73bec14ddd1945b5f006e4df05d02b4749`.
Reproduce with `ruby --disable-gems tasks/SS-05B/candidate.rb`.
Changed checks needing review: two playback pages now read the centered sphere instead of the last one drawn;
verify-satellites-playback.js zooms in finer steps, requires labels only for markers clear of the screen edges
(the horizontal part is new), and picks a separated marker. Known: moons behind the rings keep visible, pickable markers.

**v1 verdicts, 2026-12-31:** tester [FAIL](v1/test/README.md), reviewer [APPROVED pending evidence](v1/review.md).
All product checks passed. Defect: the edge exemption in verify-satellites-playback.js skipped Iapetus at every tested
time, so the page passed even with its label removed. The reviewer had judged the exemption harmless; the tester's
removal test shows that it was not. Limits unchanged; v2 to follow.

## Candidate v2 (repair cycle 1)
[Manifest](v2/candidate.txt), 492 files, SHA-256 `3830df20f41455cd99ecc9ca3ab28ced61174ae071c3510961e7e72667d4a4ce`.
Label exemption removed except for off-screen markers and the existing vertical limits; a self-check removes each label
in turn. Marker-ring wording clarified. Data files unchanged from v1.

**v2 verdicts, 2026-12-31:** tester [PASS](v2/test/README.md), reviewer [APPROVED](v2/review.md), full mandatory suite.
Worst off-knot error relative to Saturn (mm): Mimas 2591, Enceladus 662, Tethys 219, Dione 64.7, Rhea 12.0, Titan 0.18,
Iapetus 0.002. Orientation at most 0.0042" (Mimas). Software agreement, not physical accuracy.
Condition from the reviewer: SS-05C first closes three inherited gaps in the satellite check pages.
Known: markers stay visible through Saturn's rings (disclosed); Enceladus's facts text is hard to read over Saturn (SS-07).
Not run: check_sample.py (no Gaia change). Owner visual review, physical devices and other browsers remain pending.
