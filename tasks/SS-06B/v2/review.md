# SS-06B v2 — independent review
Reviewer, 31 Dec 2026. Candidate [manifest](candidate.txt) `424f174a…3c6f`, 705 files, all hashes match.
**Verdict: APPROVED, pending the tester's complete run on this candidate, including its direct checks of moon labels, picking and occlusion after week 0.**

## Changed since v1
From the manifests: `explorer.js`, `verify-clock.js`, `acquisition/satellites.py`, EXPLORER.md; new `verify-weeks.{html,js}`. The other 699 entries are identical,
including the data manifest, all 13 weekly files, `check-ephemeris.json`, `ephemeris.js` (the pin), `mars.js` and `orientation.js`. In `explorer.js` only the status line changed.

## v1 findings: closed
1. All nine faults that passed in v1 now fail `verify-weeks.html`: Mars system, Moon, and moons of Saturn, Uranus and Neptune stopped; rotation, light, arcs and trails kept;
   planet light kept; light of the Moon, Phobos and Deimos reversed. Six new ones fail too: overview arcs kept, positions in the text kept, markers stopped,
   light updated only in playback, rotation of Iapetus alone stopped, and other messages shown before the clock's (`verify-clock.html`). The unchanged pages pass: 915 and 44 cases.
2. The vanishing failure message no longer vanishes in my own replay.
3. The comment is corrected.

## verify-weeks.js
- **Independence:** positions, light, rotation and markers use withheld rows at their own instants, without interpolation. Whole trails and arcs come from the weekly files by a decoder and cubic
  in the page. They share the data, not the code, and one point of each path meets a withheld row. I found no value compared with itself.
- **Counts:** the exact set of bodies per category and visit, and fixed totals. A skip or a zero fails. Each reference must differ from older rows by 20 limits.
- **Low, one category can pass while broken:** `explorer.js:138` refreshes the distance in the panel while the clock runs. If it stops after week 0, all of this page passes, because
  `go(id)` (`verify-weeks.js:184`) rewrites the panel just before the distance is read (`:206`, `:220`). If it never refreshes, the first-day pages do fail. The shipped viewer is right: 4 of 4 cases on 14 Feb and 28 Mar
  without a new selection. **Remedy, in SS-07:** read the distance of the focused body after the clock moves and before the next `go()`.

## Status line (`explorer.js:43`)
Every writer now goes through `say()`, and the clock has priority. I read each path (catalog, fullscreen, errors, graphics loss, startup, refused date) and found none that hides a clock message. The clock's
message is recomputed at every change, so it goes with its reason. A refused date is withdrawn when the field is left or a valid date chosen. One order to know: while a clock message stands,
"Graphics context lost" waits behind it.

## Unchecked after week 0: acceptable now
Moon labels, picking and occlusion have no time or week of their own. They use the same sphere positions, which are now checked in later weeks, and the first-day pages do fail when they are broken.
Condition: the tester's direct checks pass. SS-07 must add page checks in a later week for all three and the live distance, since it rewrites these controls. Shaded pixels follow the light and
rotation checked on the GPU; add one lit-side check in SS-08.

## For SS-07
`say(source, text)` has two sources; add filters or speed notices as "other", not as a third priority. Nothing else new to avoid.

## Not run here
Budgets, `verify-sky.html`, the full suite, devices and other browsers.
