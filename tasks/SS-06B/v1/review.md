# SS-06B v1 — independent review
Reviewer, 31 Dec 2026. Candidate [manifest](candidate.txt) `a771df42…fb8c`, 703 files, all hashes match.
**Verdict: CHANGES_REQUIRED (two small changes: one test page, one status line). The data and the engine are correct.**

## Findings
1. **High, tests. After the first week the viewer's positions, light, trails and rotation are almost unchecked.**
   `public/verify-clock.js`, "Positions, trails and markers in other weeks", reads only Callisto, Neptune and Earth, and only Jupiter's trails. All other
   viewer pages compare with the one-day fixtures, so they stay on 29 Dec. I edited copies of `explorer.js` (`place()`, lines 109-128) to go
   stale after 5 Jan. All six viewer pages still **PASS** with each of these:
   - Mars, Phobos and Deimos stopped · the Moon stopped · all moons of Saturn, Uranus and Neptune stopped
   - every body's rotation stopped, except at the last instant · every planet's heliocentric arc kept from day 0 · trails kept from day 0 outside Jupiter
   - light direction of all bodies kept from week 0

   Two more pass on any date: light of the planets kept from the start, and light of the Moon, Phobos and Deimos reversed (only the 18 outer moons are checked).
   `verify-ephemeris.html` checks the engine, not what the viewer does with it. This is the "stale position without a message" the task must exclude.
   **Remedy:** in `verify-clock.js`, for all 29 bodies on at least one date in the middle and one in the last week: XYZ in the details, GPU light direction
   against the Sun and GPU matrix for the 26 that turn; trails of all six systems with moons and the arc of every planet on a later day. Compare with
   `check-ephemeris.json` or `openWeek`, count the cases, and show each fault above failing.
2. **Medium, viewer. A failure message can disappear while the failure stands.** `loadGaia()` ends with `status.hidden=true` for whatever text is there.
   Reproduced: week 5 fails while the catalog loads; "No data for 2 Feb…" vanishes when the catalog arrives. "Loading…" at a seam can vanish the same way.
   The clock and positions stay honest. **Remedy:** hide the catalog's message only if it is still the catalog's, or call `showClock()` afterwards; add the case.
3. **Low.** The header comment of `acquisition/satellites.py` says that expected poles are in `public/orientation.js`; they are now in the manifest. Fix it with SS-07.

## The shipped viewer is right
Own driver, real clock, all 29 bodies on 15 Jan, 19 Feb and 28 Mar: 87 of 87 agree in XYZ (Python decode of the files), light direction and
rotation (SPICE; Earth from the file). The same driver reports the faults above. So finding 1 is a gap in the gate, not a wrong picture.

## Checked
- **Engine:** ownership, last instant, cancellation, eviction to three weeks, waiting, retry, no extrapolation: read in full; no fault found. The last valid time is shown while waiting.
- **Trust:** pinned manifest, size and hash per file, on both digest paths. Skipping the hash without `crypto.subtle` fails the page; so does a viewer that does not use the pin.
- **Science,** own decoder against the raw rows: 299 withheld rows for each of 29 bodies and for 21 moons from the Sun, 0 over the limit (Moon 0.900 of 10 mm, Mimas 2,594 of 5,100,
  Phobos 9.58 of 20 m, Neptune 1.92 of 10; the page finds 2.86, one float64 step of 0.95 mm more at that distance). Axes against Horizons: worst 0.0048", Mimas (limit 0.01"). Expected poles use a separate evaluation of the
  kernel's constants and agree with SPICE to 7e-7° and 2e-7 in rate; they are not circular. Steps are those of the research. TDB-UTC 69.1838 to 69.1856 s, from quantity 30. Label instant is 87 d + 69.184 s.
- **Rebuild:** offline, no contact set: manifest, 13 files and check file byte-identical, so nothing is hand edited.
- **Acquisition:** 144 responses, none closer than 2 s, stop on error, one Earth orientation file. Older responses are unchanged. No personal mail address from a common provider was found by a scan that skipped the toolchain and Python packages.
- **Changed assertions:** read all. Limits are unchanged and refusals are stricter (the viewer's own message is required). 86,399 s, end of coverage and kept knots are justified. The marker test now fails for Enceladus and Triton shown through their planets.
- **My 12 requirements:** all recorded and implemented; 9 (trails) is tested in the viewer only for Jupiter after day 0.
- **Wording:** predicted and long-range Earth, coverage in TDB and UTC, "assumes no new leap second", trails per TDB day, fixtures named as such: correct in the UI and guides.
- **Pages on the unchanged candidate:** 13 pages PASS at 2x here (not budgets or `verify-sky.html`). Under parallel load Chrome sometimes failed at startup with "The source image cannot be decoded"; reruns passed. SS-08 should look at it.

## SS-07
No old sampler or loader remains in the viewer. `createClock` has one speed-free `advance(seconds)`, so speed and reverse can build on it. For reverse, `reach()` must stop at 0, and
"Now" is only re-evaluated when the clock changes. Pausing while a chosen date loads cannot happen from a paused state; pressing Play and then Pause cancels that date silently.

## Limits of this review
Budgets not run, as asked. Devices, other browsers and the owner's visual review are pending. Reference and data share JPL solutions: this tests software, not physical accuracy.
