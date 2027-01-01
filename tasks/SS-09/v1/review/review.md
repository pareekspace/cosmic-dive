# SS-09 v1 independent review: checks 4 to 7

**CHANGES_REQUIRED**, for documents and records only. No critical finding, and no fault in positions, rotation, time or picking coordinates.
Candidate `0b060563ca8b13e08e3e10cafb3fdc56dcc2870a2986fa9fcba896a68f8df26c`, recomputed and matched before and after. 31 Dec 2026.

- **Why not approved:** check 4 (a credit for everything shipped) and check 5 (documents match the product) fail as written: findings 1 and 2.
  Check 6 fails because four tasks have no recorded acceptance: finding 3.
- **To clear it:** correct README.md and DATA-LICENSES.md, and record Amit's decision on four tasks. No code, data or test changes, so AGENTS.md
  does not ask for a new complete suite, but the digest changes. Amit may instead accept the findings as open.
- **Still needed for approval:** the tester's SS-09 evidence, which I have not seen, and the owner gates.
- **Method:** source, data and evidence files read; one small calculation in Python. No browser, build or network.

## Findings

### Should fix
1. **README describes an older product.** [README.md:8](../../../../README.md#L8) says "one day of Earth–Moon and Mars-system playback".
   The code plays 29 bodies (8 planets, 21 moons) from 29 Dec 2026 to 30 Mar 2027 TDB: `public/mars.js:21-46`, `public/ephemeris/manifest.json`.
   Scenario: a new reader is told the wrong scope and dates on the first page. Confidence: high.
2. **The license summary misattributes or omits shipped material.** Confidence: high for the files, which I traced; whether a publisher would object is unknown.
   - [DATA-LICENSES.md:10](../../../../DATA-LICENSES.md#L10) credits the "JSON files in `public/`" to NASA/JPL. `public/check-landmarks.json` holds outlines and small
     brightness pictures taken from Solar System Scope maps (CC BY 4.0), and positions from the USGS Gazetteer. USGS is named only inside that file and in `tasks/`.
   - [DATA-LICENSES.md:9](../../../../DATA-LICENSES.md#L9) gives all of `public/maps/` to Solar System Scope. `neutral.png` is this project's own (`acquisition/satellites.py:228`).
   - SIMBAD, the source of the four star names, is missing there. The app and EXPLORER.md:56 do credit it.
   - Scenario: someone who reuses the landmark file with the credit given there omits the CC BY credit.
3. **Four tasks have no recorded owner acceptance.** SS-04B, SS-05A, SS-05B and SS-05C are READY_FOR_OWNER in their records (line 2 of each) and in
   PROGRESS.md:48, 54, 60 and 66. PROGRESS.md:13 records authorization to do SS-04B to SS-09, which is not acceptance; ROADMAP.md:29 says the owner approves completion.
   Scenario: Milestone 1 is marked VERIFIED on dependencies that were never accepted. Confidence: high that no record exists; Amit may have said it elsewhere.
4. **SS-08 has no final reviewer statement.** [Its review](../../../SS-08/v1/review.md) stays "APPROVED pending test evidence", while AGENTS.md requires the reviewer to check the final
   evidence. PROGRESS.md:31 shortens it to "reviewer APPROVED". I have now read that evidence: its result files show no failed check or missing job, 187 of 187 fault runs are detected
   and the digest is right. I see no reason to withhold approval of SS-08. Confidence: high.

### Minor
5. **A click on the disk of a hidden moon can select a star behind it.** `public/explorer.js:494-496`: filtered bodies are skipped, then `pickStar` tests no disks.
   Scenario: focus Phobos, hide Mars's moons in Layers, click its disk; the camera may leave for a star. Already accepted by Amit in SS-07. Confidence: high.
6. **"True scale, no marker rings" shows while label dots remain.** `public/explorer.js:468`, `public/explorer.css:8`. Literally true, but the dots are not to scale and
   nothing in the panel says so. Accepted in SS-07. Confidence: high.
7. **Playback speed may disagree with its selector after a reload.** `public/explorer.js:172` always starts at 600 and never reads `#speed`; the note at `index.html:108` likewise ignores `#scale`.
   Browsers can restore a select after a reload. Scenario: choose ×86,400, reload: the selector may show ×86,400 while the button says "Play ×600" and plays at 600. The clock stays right.
   The code is traced; **the browser behaviour is not tested**. Confidence: medium. The tester can check it in a minute.
8. **More check pages use old cache tags than SS-08 recorded.** `verify-tools.js`, `verify-ephemeris.js` and `verify-budget.js` import `ephemeris.js?v=week1`, and `verify-sky.js` imports `renderer.js?v=travel2`;
   the app uses `stall1` for both. Scenario: a browser with old copies tests an old module and passes. The recorded runs used fresh profiles, so their results stand. Confidence: high.
9. **Smaller outdated text.** Confidence: high.
   - README.md:77 says "the two JavaScript files in public"; there are three blood-web adapters, all identical to the upstream copy here.
   - ROADMAP.md:40 still calls every task PENDING, and its last section asks for approval of SS-01. `Cosmic-Dive-Roadmap.md` is an exact duplicate.
   - PROGRESS.md:93 and 102 say a bad `orientation.json`, `earth.json` or `mars.json` stops the explorer. It no longer reads them; the manifest and first week have that role.
   - ARCHITECTURE.md:39 says `bodySpecs` defines the bodies. The 20 moons other than Earth's come from the manifest, as its line 23 says.
   - GAIA.md:13, 35 and 38 link to files that `.gitignore` excludes. They work here and would be broken in a published copy.
10. **Two shipped WASM files were not rebuilt.** `orbit.wasm` and `stars.wasm` belong to the old benchmarks. `tasks/SS-08/v1/test/blood.txt` covers only `sky` and `atlas`, and the sources in
    `gpu/`, `browser/` and `field/` are not in this candidate. No effect on the explorer. Confidence: high.
11. **Evidence is not in version control.** The repository has no commits, so digests are the only revision record and there is no history to fall back on. Confidence: high.

## Check 7: scientific core

**No correctness defect found.** Traced:
- **Positions:** the Hermite weights in `mars.js:12-13` are right, including the factor of the step on both velocities. Moon and planet are added at the same second. Week ownership, both ends and refusals are right.
- **Rotation:** the slerp takes the shorter arc and normalizes; its matrix is v_body = M v_ICRF; `renderer.js:162` transposes it as WebGL needs. Longitude 0° is at the map center with east to the right.
- **Time:** TDB − UTC = 37 + 32.184 s, which agrees with the Horizons samples in the manifest. Now rounds up by less than 1 s. Earth's label changes at 26 Mar 2027 00:00 UTC (7,516,869.184 s).
- **Picking and drawing:** same camera axes, origin and focal length; the view is not mirrored. The nearest body is tested first. Finding 5 is the one mismatch.

**A check that earlier tests do not share.** They all compare with Horizons or SPICE, so a common mistake in convention could pass. I wrote separate code that reads the shipped weekly files and compared the result with
events and facts recalled from general knowledge, not looked up:

| Quantity from the shipped files | Result | Expected |
|---|---|---|
| Annular eclipse of 6 Feb 2027, shadow axis nearest Earth's center | 16.03 h TDB; 31.1° S, 48.7° W; 0.294 Earth radii | about 16.01 h; 31° S, 48° W; 0.295 |
| Latitude under the Sun at the March equinox | 0.002° | 0 |
| Longitude under the Sun, 29 Dec 2026 00:00 TDB | 179.3° W | near 180° |
| Longitude facing the planet, 18 moons with a rotation model, three dates | within 11° of 0° | near 0° (locked rotation) |

The eclipse tests Earth, Moon, Earth's rotation and the time scale together. Geometric positions explain its difference of about 40 s. This is a coarse check of convention and sign, not of precision.
It does not cover Phobos, Deimos and Nereid, which have no rotation model, or anything drawn on screen.

## Open items: do they block Milestone 1?

| Item | Decision | Reason |
|---|---|---|
| Owner walkthrough | **Blocks** until done or accepted as open by Amit | Required by the roadmap (SS-07, SS-09); no person has signed off the visuals |
| Physical phone, Safari | **Blocks** until done or accepted as open by Amit | Never run. The roadmap lets them stay pending, not count as passed |
| Four missing acceptances (3) | **Blocks** | The milestone rests on them; one decision from Amit settles all four |
| README and license summary (1, 2) | **Blocks this approval** | Checks 4 and 5 fail as written; the fixes are small |
| Click through a hidden moon (5) | Accept | Needs a filter plus a click on that disk; Refocus or search returns; no value is wrong |
| "No marker rings" with label dots (6) | Accept | Wording; the Layers text says physical sizes do not change |
| Start fails below about 75 kbit/s | Accept | Far below the agreed 5 Mbit/s; it ends with a message. The figure is arithmetic, not a measurement |
| Speed selector after reload (7) | Accept; ask the tester to confirm | The button shows the speed really used |
| Frame times from headless Chrome only | Accept | Chosen by Amit; state it with any performance claim |
| Small-moon steadiness not measured in pixels | Accept | The numbers sent to the GPU are steady; the walkthrough includes it |
| Earth's rotation after 27 Mar 2027 | Accept | Labelled lower accuracy in the app; only a same-source check exists |
| Horizons data license, Gaia non-commercial terms | Accept now; **blocks publication** | Milestone 1 does not publish |

## Check 4: what is shipped, and its credit

"App" is the Sources dialog (`explorer.js:549-555`) unless another page is named.

| In `public/` | Source and license | DATA-LICENSES | EXPLORER | App |
|---|---|---|---|---|
| `ephemeris/`, `horizons.json` | NASA/JPL Horizons; rotation from NAIF kernels, Earth's from Horizons. **No data license stated by JPL** | Yes, says so | Yes | Yes |
| `earth`, `mars`, `planets`, `orientation`, `satellites-*` and `check-*` JSON, except landmarks | Same | Yes | Yes | Not used by the app |
| `check-landmarks.json` | Solar System Scope pictures (CC BY 4.0), USGS Gazetteer positions | **Wrong** (2) | Maps yes, USGS no | Not used by the app |
| `dr4/` | ESA/Gaia/DPAC via Gaia@AIP, CC BY-NC 3.0 IGO | Yes | Yes | Yes; also `gaia.html`, `coverage.html` |
| `maps/`, 13 JPEG maps and `rings.png` | Solar System Scope, CC BY 4.0 | Yes | Yes, with changes made | Yes, with changes made |
| `maps/neutral.png` | This project | **Wrong** (2) | Yes | Called illustrative |
| Four star names | SIMBAD | **Missing** (2) | Yes | Yes |
| `blood-dom.js`, `blood-gpu.js`, `blood-canvas2d.js` | blood-web, MIT | Yes | Named | No; the license file is shipped |
| `sky`, `atlas`, `orbit`, `stars` `.wasm` | This project's Blood code with the Blood library, MIT, same copyright holder | Library not named | Build described | No |
| Other scripts, pages and style | This project, MIT | Yes | Yes | No |
| Fonts | System fonts; none shipped | Not needed | Not needed | Not needed |

**Cannot be confirmed offline:** current JPL reuse terms; the license of Gaia DR4 as stated by ESA (the cached pages do not show one, and CC BY-NC comes from the AIP mirror); the credit wording that SIMBAD and
USGS ask for; which third-party parts of the Blood library reach the WASM files. The cached Solar System Scope page does confirm CC BY 4.0.

## Check 5: other results

- All local links and anchors in the main guides and task records resolve here. The scripts and pages named in the commands exist; I did not run them. The walkthrough uses port 8770 because 8765 is taken on this Mac.
- Coverage is the same in the code, date picker, manifest, EXPLORER.md and PROGRESS.md: 29 Dec 2026 to 30 Mar 2027 00:00 TDB. The last selectable date is 29 Mar, which includes the end.
- Nothing calls this a live sky. README.md:9, EXPLORER.md:24 and the details dialog say the opposite.
- Surfaces, loops, flights, markers, star colors and the panorama are identified as illustrative.

## Check 6: records

Every accepted digest equals the SHA-256 of its `candidate.txt`. Owner decisions are known only from the task records.

| Task | Owner decision | Version | Tester | Reviewer | Evidence and limitations |
|---|---|---|---|---|---|
| SS-01 | Accepted 30 Dec, technical | `810b89f5` | PASS | APPROVED, no separate file | Present. Visual and device open |
| SS-02 | Approved 30 Dec, technical | v3 `b59bc592` | PASS | APPROVED on that condition, no separate file | Present. Visual and device open |
| SS-03 | Approved 30 Dec, technical | v3 `1d0f71da` | PASS | APPROVED, no separate file | Present; numerical gates ran on v1 and v2, stated. Two weak landmarks |
| SS-04A | Approved 31 Dec, technical | v1 `d4c34680` | PASS | APPROVED, no separate file | Present. Visual and device open |
| SS-04B | **Not recorded** | v2 `206b518e` | PASS | APPROVED, final | Present. A brighter map edge on Jupiter can go unseen: **not in PROGRESS.md** |
| SS-05A | **Not recorded** | v1 `1eaf23ed` | PASS | APPROVED, final | Present. The altered-row gap was closed by hashes in SS-06B |
| SS-05B | **Not recorded** | v2 `3830df20` | PASS | APPROVED, final | Present. Markers show through the rings, disclosed |
| SS-05C | **Not recorded** | v1 `0f4a70f3` | PASS | APPROVED, final | Present. Nereid has no rotation, disclosed |
| SS-06A | Approved 31 Dec, 13 weeks first | Research, no digest | None recorded | None recorded | Present; load and seek times came from Node, later measured in Chrome |
| SS-06B | Accepted 31 Dec with a known defect | v3 `34f2173e` | **FAIL**, reload loop | APPROVED, pending a complete run that did not happen | Defect fixed and full suite run in SS-07 |
| SS-07 | Accepted 31 Dec with limitations | v3 `f07a6cbe` | PASS | **CHANGES_REQUIRED**, slow loading | Slow loading fixed in SS-08. Two limitations open (5, 6) |
| SS-08 | Accepted 31 Dec with limitations | v1 `fb561152` | PASS | APPROVED, pending evidence (4) | Present. The 75 kbit/s limit is in the record, **not in PROGRESS.md** |

- No verdict was given on a different version than the accepted one. SS-06B and SS-07 were accepted against one adverse verdict each, and PROGRESS.md says so.
- Numerical roadmap requirements have evidence. Those without it are the owner walkthrough, physical touch and Safari, all recorded as open.
- For SS-01 to SS-04A the reviewer's verdict exists only as a line in the task record, so I could not check its reasoning.
