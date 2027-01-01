# SS-09 v2 independent review

**APPROVED**, with the owner gates open: walkthrough, physical phone, Safari and Amit's sign-off. Milestone 1 is not VERIFIED until Amit decides on these.
Candidate `d78099ef42dcddf5ac6f4174efa00a48e6d9ae66ed19cdf926c410b41bcede82`, recomputed and matched. 1 Jan 2027. Files read only; no browser, build or network.

## 1. What changed
Between the two lists only README, DATA-LICENSES, AGENTS, GAIA, EXPLORER, ARCHITECTURE and ROADMAP differ. Application, data, Blood sources, scripts and check pages have equal hashes,
so the SS-08 v1 suite and the SS-09 v1 test still apply.

## 2. Earlier findings

| Finding | Result |
|---|---|
| Review 1 and tester 4, README scope | Resolved: 13 weeks, eight planets, 21 moons, dates as in the manifest |
| Review 2, credits | Resolved: landmark file, `neutral.png`, SIMBAD and USGS |
| Review 3, four acceptances | Resolved in the four task records, the SS-09 record and PROGRESS.md |
| Review 9, outdated text | Resolved in README, ROADMAP, PROGRESS, ARCHITECTURE and GAIA |
| Tester 3, missing setup steps | Resolved. The blood-web commit equals the local clone. Python 3.13, numpy 2.6.0, spiceypy 8.4.0 and all four kernel hashes equal the installed ones. GAIA.md says which files are not published |

**Correction to my v1 finding 9.** I called `Cosmic-Dive-Roadmap.md` a duplicate. `ROADMAP.md` is a link to it, so they are one file.
It was therefore updated too, and is not an outdated copy. Nothing needs fixing; do not delete it.

## 3. Evidence
- **Tester, checks 1 to 3: supports PASS.** [science.json](../v1/test/science.json): 10,626 checks, no failures, 39,388 withheld rows, 29 bodies, 26 rotations. The control with a 1 s clock error fails, as it should.
  All four WASM files and the rebuilt `public/` are identical. The desktop and phone runs pass 291 and 286 checks.
- **Limits are the approved ones.** I compared the values in `compare.py` with the records of SS-02, SS-04A (including RMS) and SS-05A, and with EXPLORER.md for Mars, Phobos and Deimos. None is looser.
  For moons measured from the Sun the planet's limit is added, as SS-05A states; for Earth's Moon this gives 11 mm, but its own 10 mm is met.
- **Tester findings 1 and 2 do not block.** The speed selector after history back, and typed dates: both are real faults, but the button, clock and date field show the state really used,
  and no position is wrong for the time shown. Amit chose to leave them. I recommend fixing them first in the next code change.
- **SS-08 final evidence: confirmed.** On `fb561152`: no missing job, no nonzero exit, 187 of 187 fault runs detected, no failure in the result files I read, 709 files matching.
  This completes the "pending test evidence" in the SS-08 review.

## 4. Known limitations
Honest, and complete for everything that affects correctness when the SS-09 record and PROGRESS.md are read together. The SS-09 record alone lists only the three items left by the last decision.

## Minor, none blocking
1. PROGRESS.md omits the tester's cosmetic notes: the control bar covers the lower edge of Phobos and Deimos on arrival; on the phone size the refusal message covers two tool buttons and
   the label Jupiter overlaps the title Moon. They are in the [test report](../v1/test/README.md); look at them in the walkthrough.
2. EXPLORER.md:152 says "three pinned NAIF kernels". The rebuild also reads a fourth, the Earth kernel, for the check file (`acquisition/ephemeris.py:265`). The linked list has all four, so the setup works.
3. The setup steps were compared with this Mac, not run on a fresh one with downloads.

## Open
Owner walkthrough, physical phone, Safari, sign-off. Before publication: JPL reuse terms, Gaia's non-commercial license, and the SIMBAD acknowledgement.
