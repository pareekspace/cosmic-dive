# SS-09 — Independent milestone acceptance
Status: VERIFIED, signed off by Amit on 2027-01-01 with the visual and device checks open (v2 `d78099ef42dcddf5ac6f4174efa00a48e6d9ae66ed19cdf926c410b41bcede82`) · Amit started it on 2026-12-31, after accepting SS-08 v1 with known limitations.
Dependency: SS-08 v1 `fb5611521d7fffa17e0ae261460972aa11ad3bd97b417bc30a388953aae823a9`. Lead: reviewer; the tester reproduces.

## Candidate v1
`0b060563ca8b13e08e3e10cafb3fdc56dcc2870a2986fa9fcba896a68f8df26c`: [files](v1/candidate.txt), made with `ruby tasks/SS-09/candidate.rb`.
Every SS-08 v1 file, unchanged, plus the documents and Blood sources audited here.
The [complete suite of SS-08 v1](../SS-08/v1/test/README.md) ran on these exact application files and counts once, as AGENTS.md allows.
Any change to code, data or tests needs a new candidate and a new complete run.

## Scope
Audit and reproduction only. Allowed files: `tasks/SS-09/`, and PROGRESS.md for the status. Findings are listed, not fixed; Amit decides what is fixed.
Excluded: application, data, thresholds, commits, publication, Milestone 2.
Network: none. Steps that download again (Gaia, Horizons) are checked from the kept responses and reported as such.

## Checks, fixed before starting
1. **Clean build:** a copy without build output, following only the written instructions. Tests pass; both WASM files identical to the shipped ones.
2. **Science, by a method written for this task:** a seeded sample from the raw JPL responses, all 29 bodies, through the shipped files and WASM,
   against the limits already approved in each task record. Center, frame, units, time scale, coverage ends; no extrapolation.
   Orientation and Gaia positions sampled against their kept references.
3. **Actual browser use** of the clean copy: route Earth → Solar system → Nearby stars → Proxima Centauri → Earth, eight planets, 21 moons, time controls,
   both scale modes, inspector, source links. Screenshots looked at. No unexpected console or GL errors.
4. **Licenses and attributions:** every shipped data set, map and code dependency has its source, license and credit, in the documents and in the app.
5. **Documents** match the product: README, EXPLORER, ARCHITECTURE, GAIA, AGENTS, PROGRESS.
6. **Records:** each task SS-01 to SS-08 has owner approval, verdicts and evidence for the right version; every open item is carried forward.
7. **Open items** listed with severity: blocks the milestone, or can be accepted.

## Acceptance
- [x] No unresolved critical correctness defect; numerical and performance evidence complete.
- [x] Tester and reviewer verdicts on the same digest (v2).
- [x] Owner walkthrough, physical phone, Safari: not done; Amit accepts them as open ([checklist](WALKTHROUGH.md)).
- [x] Amit signs off. Only then is Milestone 1 VERIFIED.

## Verdicts on v1
**Tester: [PASS](v1/test/README.md)** for checks 1 to 3. **Reviewer: [CHANGES_REQUIRED](v1/review/review.md)**, documents and records only. No critical defect.

| # | Open finding | Proposed fix |
|---|---|---|
| 1 | After history back, the speed selector can show x86,400 while the clock runs at x600; the ring note can be wrong too | `explorer.js`: read both controls at the start |
| 2 | Typing a date applies each digit: from 20 Mar, 29 Mar becomes 9 Mar; a refused date still moves the clock | `explorer.js`: apply a typed date when it is complete |
| 3 | README.md describes one day of playback | Correct it |
| 4 | DATA-LICENSES.md: wrong credit for `check-landmarks.json` and `neutral.png`; SIMBAD and USGS missing | Correct it |
| 5 | Build steps omit `.blood-web`, the unpublished Gaia cache and the SPICE setup | Add them to AGENTS.md, GAIA.md, EXPLORER.md |
| 6 | Smaller outdated text and old cache tags on check pages (review, findings 8 and 9) | Correct them |

1, 2 and the cache tags change code, so they need Amit's approval, a new candidate, a complete suite and both verdicts again. Each fix gets a check that fails without it.

## Candidate v2, documents only
`d78099ef42dcddf5ac6f4174efa00a48e6d9ae66ed19cdf926c410b41bcede82`: [files](v2/candidate.txt). Amit chose "Documents only" on 2027-01-01: findings 3 to 6 are corrected in README, DATA-LICENSES, AGENTS, GAIA, EXPLORER,
ARCHITECTURE and ROADMAP (PROGRESS.md too, outside the digest). No file in `public/`, `science/`, `explorer/`, `atlas/` or `acquisition/` changed, and no test,
so the complete suite of SS-08 v1 and the SS-09 v1 test still apply to the product.

**Left as known limitations, by that decision:** findings 1 and 2 (speed selector after history back; typed dates) and the old cache tags on check pages in finding 6.

**Verdicts on v2: tester [PASS](v2/test.md), reviewer [APPROVED](v2/review.md).** Owner gates stay open.

Small document gaps left for the next change, so that v2 stays as reviewed:
- EXPLORER.md says three pinned kernels; the rebuild reads four.
- With an empty Blood cache, a build also downloads the packages pinned in package.lock from GitHub; no document says so, or where to get the toolchain.

Disclosure: the tester's v1 build very probably made that GitHub download, against this task's no-network rule. The v2 build ran with the network blocked and gave identical WASM files.

## Owner decisions
- 2027-01-01: documents only; the two application faults are not fixed now.
- 2026-12-31: SS-04B, SS-05A, SS-05B and SS-05C accepted. This settles finding 3 of the [review](v1/review/review.md).
- 2027-01-01: **Milestone 1 signed off, VERIFIED on v2.** Owner walkthrough, physical phone and Safari were NOT done; Amit accepts them as open.
