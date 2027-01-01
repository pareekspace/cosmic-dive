# SS-06B v3 — independent review
Reviewer, 31 Dec 2026. Candidate [manifest](candidate.txt) `34f2173e…36ac`, 708 files, all hashes match.
**Verdict: APPROVED, pending the tester's complete run and startup gate on this candidate. No finding blocks.** One reload loop (finding 1) should be known to the owner.

Read code and ran one Node simulation only; no browser, as asked.

## Changed since v2
`explorer.js`, `ephemeris.js`, `renderer.js`, `index.html`, `verify-clock.js`, EXPLORER.md, ARCHITECTURE.md; new `load.js`, `verify-loading.{html,js}`.
All data, the data manifest, its pin, WASM and CSS are identical. I compared `explorer.js`, `ephemeris.js` and `verify-clock.js` with v2 and `renderer.js` with the baseline line by line: only loading and its messages differ.

## Findings, none blocking
1. **Medium: the page can reload without end** (`public/index.html:7,14`). If `sessionStorage` can be read but a write throws (full, or older private windows), the setter ignores the error, the count stays 0 and
   every loss reloads again. Simulated with the page's own script: 50 of 50 loads. It needs that browser state and a script or style that is lost every time, and ends when the connection returns, so I do not block on it.
   The other cases are bounded: normal 4 loads and a message; storage blocked, or a count left at 3, 1 load and a message. `verify-loading` does not test storage faults.
   **Remedy, first thing in SS-07:** write the count, read it back, and reload only if it was kept; add the three storage cases.
2. **Low: guide incomplete** (`EXPLORER.md:122`). Stalled connections, loss of `index.html` and the atlas, coverage and benchmark pages are named only in the task record and notes. **Remedy:** one sentence in the guide.
3. **Low: older browsers without `responseStatus`** (`public/index.html:13`) treat a missing script as a lost one: at most three needless reloads, then a less exact message. **Remedy:** say so in the comment.
4. **Low: a missing style after the explorer has started** (`public/explorer.js:50`) keeps its own message and suppresses the clock's. The page is then unstyled and asks for a reload; the clock still shows the true time.
   **Remedy:** let the clock's message through.

## Checked
- **load.js:** only a rejected fetch or broken body is retried, three times at most. HTTP errors are thrown outside the `try`. An abort ends the request and the wait, and is never retried. Hash and content checks are in the callers,
  after `load()`, on the same bytes that are unpacked; a mismatch is not retried. Every fetch of the explorer goes through it; no direct `fetch` or map URL is left in the viewer.
- **renderer.js:** same bytes to `Image`, `decode`, resize and `texImage2D` as before. The blobs of the four shared maps are revoked; those of body maps are kept on purpose for the dock. The duplicate check moved to the caller, which uses a set.
  A map that cannot be decoded leaks its blob, but then the start has failed.
- **State:** `lost()` is called only by the page's own script and style, which load before the explorer starts, so I see no path that discards a user's state later.
- **Clock messages:** priority unchanged; retries, late catalog and "Loading Earth…" come below them. Exception: finding 4.
- **verify-loading.js:** 104 cases with fixed counts per category; requests and waits are counted, and a lost, broken, missing and damaged file are each distinguished. I found no check that passes without its subject, by reading; faults not replanted.
- **verify-clock.js:** two edits, both justified: maps are now fetched, and the catalog's failure advises a reload, compared exactly. Still 44 cases.

## Unprotected cases
Acceptable. The old viewer had none of this protection, a stall never shows a wrong position, and `index.html` cannot protect itself. Finding 2 makes it honest for users.

## Not run
Browsers, budgets, startup gate, full suite, other browsers and devices.
