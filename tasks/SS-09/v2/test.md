# SS-09 v2 independent test

**PASS.** 1 Jan 2027. Candidate `d78099ef42dcddf5ac6f4174efa00a48e6d9ae66ed19cdf926c410b41bcede82`, the same before and after.
Amit chose to leave my v1 findings 1 and 2 unfixed. This verdict does not say that they are fixed.

## 1. Only documents changed
Both lists have the same 714 files. Seven hashes differ: AGENTS, ARCHITECTURE, DATA-LICENSES, EXPLORER, GAIA, README, ROADMAP. Nothing in `public/`, `science/`, `explorer/`, `atlas/`, `acquisition/` or `cache/`, and no listed test.
My [v1 results](../v1/test/README.md) still apply to the product. I did not repeat its science and browser checks.

## 2. The written steps, in a new clean copy
The copy held only files that git would publish, without the WASM files.

| Step | Result |
|---|---|
| AGENTS.md: blood-web, tests, builds | Commit checked out; 9 + 1 + 2 tests pass; sky.wasm and atlas.wasm identical to the shipped files |
| GAIA.md and EXPLORER.md: the same with their PATH | The same, identical |
| EXPLORER.md: Python 3.13 environment | Created; numpy 2.6.0 and spiceypy 8.4.0 installed |
| EXPLORER.md: kernels | All four SHA-256 match [the record](../../SS-03/spice-inputs.txt) |
| Offline rebuild: `ephemeris.py`, `satellites.py` | I deleted the 13 weekly files and the check table first. `public/` came back identical; the only differences are stars.wasm and orbit.wasm, which I did not build |
| GAIA.md: note on the unpublished cache | Correct: `check_sample.py` stops in a published copy. With the kept cache the whole sequence passes and its output is identical |

**Local replacements:** blood-web cloned from `.blood-web`; Python packages from `.sky-tools/spice/wheels`; kernels, Gaia cache and DuckDB from this Mac; the Blood toolchain linked; Blood's pinned packages copied from `~/.cache/blood`. Other network access was blocked by a dead proxy.

## Still missing, minor
1. **Blood downloads packages too.** With an empty Blood cache the first `blood` command clones `github.com/anomalyco/blood` for the packages in `package.lock`, and stops if it cannot. AGENTS.md mentions only blood-web.
2. No document says where to get the Blood 0.0.26 toolchain; AGENTS.md says "if installed locally as below", README.md "install Blood 0.0.26".

Neither blocks: the builds work on this Mac, and with network access the first one resolves itself.

## 3. Known faults in the records
Described correctly in [the task record](../README.md) and [PROGRESS.md](../../../PROGRESS.md): the speed selector and ring note after history back, typed dates, and the refused date that still moves the clock. PROGRESS.md also gives the condition, that the browser did not keep the page; the task record only says "can".
Both record the decision not to fix them.

## Correction to my v1 test
**My v1 clean build very probably used the network, against the rule I was given.** I started it with an empty Blood cache and did not block the network. The same start now needs GitHub, so Blood must have fetched its pinned packages from there. It would have been a read-only download of public packages that `package.lock` fixes by hash; nothing of the project was sent by me.
My v1 report wrongly lists Blood downloads as not run and does not mention this. The v1 result stands: today's builds, without network, are identical too.

## NOT RUN
Real downloads (GitHub, PyPI, NAIF, Gaia, Horizons), the full mandatory suite, Safari, Firefox, a physical phone, the owner walkthrough.
