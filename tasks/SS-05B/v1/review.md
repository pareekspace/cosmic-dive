# SS-05B v1 — independent review
Candidate `e7cf94328cb37328d1833d8538f1db73bec14ddd1945b5f006e4df05d02b4749`, all 492 hashes verified.
**Verdict: APPROVED, pending tester evidence.** No blocking defect.

## Follow-ups from SS-05A
All five done: the orbit comment is correct, `radiusSource` (and the surface file name) must equal the known text and a test
injects markup, the User-Agent is task-neutral, and the version tags are current. The verify-planets.js and verify-orientation.js
edits are only that. The dock recheck is the tester's evidence.

## Science
- Every raw header read: sat441l for moon and Saturn; the Sun-centered queries name DE441 for the Sun. The script demands
  exactly these, the reference file records DE441, and the check page compares it. Nothing was relaxed.
- Offline rebuild without a contact: both systems and the texture byte-identical; the Jupiter files are unchanged.
- Own Hermite and slerp against raw data, maxima over all 3 and 5 minute rows:

| Moon | From Saturn, mm | Limit | From Sun, mm | Limit | Axes, arcsec (limit 0.01) |
|---|---:|---:|---:|---:|---:|
| Mimas | 2591 | 5100 | 2591 | 5105 | 0.0042 |
| Enceladus | 662 | 1320 | 662 | 1325 | 0.0000036 |
| Tethys | 219 | 439 | 220 | 444 | 0.00024 |
| Dione | 64.7 | 129 | 64.8 | 134 | 0.0000017 |
| Rhea | 12.0 | 24.1 | 13.2 | 29.1 | 0.0000051 |
| Titan | 0.18 | 10 | 1.43 | 15 | 0.0000002 |
| Iapetus | 0.002 | 10 | 1.19 | 15 | 0.0000001 |

- Poles and rates match the kernel on this date, Mimas included. Distance ranges contain each orbit and do not overlap.

## Changed assertions
- Centered-sphere reads (verify-orientation-playback.js, verify-planets-playback.js): at least as strict. They identify the body in
  focus directly; the first also demands exactly one, and a stale matrix in the second would fail its turn check.
- Pick test: searching for a time and view with a separated marker is fair, because overlapping markers are ambiguous. It still
  picks a moving marker and fails if none is found.
- `clear`: some horizontal rule is needed, since the viewer gives no label to a marker off screen. The 20 px and 120 px margins are
  not: explorer.js has no such rule, so the check would miss a lost label there. I ran a scratch copy that demands a label for every
  marker with 0 <= x <= window width: all 15 lines PASS at 2x. So no missing label is hidden in this candidate.

## Markers behind the rings
Acceptable. The rings are translucent, the moon stays partly visible, and markers are annotations. The rule for solid bodies is
unchanged. EXPLORER.md describes it accurately; the viewer itself does not mention it.

## Low, not blocking
1. verify-satellites-playback.js:67: use the window edges, not the margins, for the label check (keep margins for picking). SS-05C.
2. explorer.js, `turning` text: "The 11 moons of Jupiter and Saturn" can be read as their total. Say "The 11 moons shown of ...".
   The incomplete-list statement appears in the same dialogs, so this is wording, not a false claim.
3. explorer.js, inspector: "Enhanced rings are not physical disks" is ambiguous beside Saturn's real rings. Say "Enhanced marker rings",
   and add that they stay visible through Saturn's rings.

## For SS-05C
- verify-satellites.js: the wrong-name fault sets 'Uranus', which changes nothing for Uranus, so that test will fail. Use a name no
  system has.
- verify-satellites-playback.js, motion check: Nereid is slow and seen from far away; 0.02 px in 600 s may not be reached. Settle a
  justified check before implementation.
- EXPLORER.md says that the outer planets' moons rotate; Nereid needs an exception. The viewer's own texts already derive this from data.
- Uranus and Neptune use one solution for planet and Sun, which the code handles without a `sun` entry. Negative rates (Triton,
  Uranian moons) are supported by the plausibility check. Poles need values near this date, Triton's especially.

## Pending
Tester evidence for the full suite, dock at three sizes, flight route and GL errors. Owner visual, physical-device and
other-browser gates remain pending.
