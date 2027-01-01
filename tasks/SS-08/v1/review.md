# Independent SS-08 v1 review

**APPROVED pending test evidence** for `fb5611521d7fffa17e0ae261460972aa11ad3bd97b417bc30a388953aae823a9` (recomputed and matched).
No high or medium defect found. Source review only: I ran no browser or server, and the tester's suite was still running.
The approval lapses if the final suite has failures, undetected faults or missing jobs.

## Findings

1. **Low, new. Browsers are closed before their GL and console checks.** [stress.mjs:42](test/stress.mjs#L42), line 57, and the only check, line 59.
   - `play` closes the browser that played 13 weeks, then checks only the second one, which did a direct seek. `data` checks only the `late` case.
   - Scenario: a WebGL error or uncaught exception in week 9 that leaves the clock and positions right. `stress-play.txt` still says PASS.
   - Do not cite these two files as proof of no GL errors. Checking before each `close()` fixes it.
2. **Low, new. The reports do not separate everything the README promises.** [perf.mjs:15](test/perf.mjs#L15) to line 20.
   - README measurement 1 wants flights, week seams and steady views reported separately. Flights are. The seams are inside one ×86,400 part, and no
     part has a steady view. ×86,400 is measured without drag. The 100 ms limit still covers seam frames, but the p95 of that part can hide them.
   - README "three runs each" holds for perf and slow only; every stress mode runs once.
   - The slow starts run beside four other jobs, so their times are indicative. Whether they start is still a valid result.
3. **Low, new. A stall partway through a file, or beside files that progress, has no test.** drops.mjs section 5 (`stall`) never answers at all, on a fast server.
   - Scenario: an error in the abort path of `read()` ([load.js:19](../../../public/load.js#L19)) would pass the suite. I traced that path and it is right today.
4. **Low, new. Headers do not count as arrival, but a new request does.** [load.js:39](../../../public/load.js#L39) and line 41.
   - Scenario A: with nothing else loading, headers come after 9 s and the first body bytes at 11 s. The file is ended at 10 s although something had arrived.
   - Scenario B: a stalled file is reported later than 10 s if other requests keep starting or failing. Retries are bounded, so it still ends.
   - Both differ slightly from EXPLORER.md:133. Calling `progress()` after `fetch` resolves would close A.
5. **Low, new. A changed check keeps its old cache tag.** [verify-playback.html:4](../../../public/verify-playback.html#L4) still loads `verify-playback.js?v=6`.
   - Scenario: someone who opened the page before may run the old check and miss the second-day trails. The runners use fresh profiles without cache.
6. **Low, older (SS-07). The startup watchdog is still a fixed 10 s.** [index.html:47](../../../public/index.html#L47).
   - Style, scripts and page are about 92 KB, so it fires below roughly 75 kbit/s, or somewhat above that with high latency. It then stops the start even if the scripts arrive later.
   - At 5 Mbit/s they need about 0.15 s, before the maps are requested, so Amit's requirement is not affected. EXPLORER.md:136 states the limit.

**Notes, no change needed**
- A 204 answer has no body, so `getReader` throws, and the file is retried and reported as a failed connection. The viewer's static files never give one.
- A slow start shows only "Loading…", without progress, for its whole length (29 s at 5 Mbit/s in the developer's check).
- After a computer sleeps during loading, an overdue timer could end requests early on systems whose timers count sleep. Not verified. The message offers a reload, or the clock a retry.

## load.js, traced

- **Shared timer:** cleared and rearmed on each chunk, start and end; not rearmed when the set is empty, so none is left running. A stall ends every active request.
  One started during a stall rearms the timer, so it always gets its full 10 s.
- **Caller aborts:** checked before the stall flag, so a dropped week is an abort, not a timeout. Listeners are removed. An abort during a retry wait ends it.
- **Dropped body:** partial data is discarded and the file is asked for again, at most four times in all, as before. During the wait its old controller stays in the set; aborting it is
  harmless, because the retry makes a new one.
- **HTTP errors:** final, thrown outside the `try`, not retried.
- **Rejections:** startup requests are in `Promise.all`, the catalog has `alertError`, and weeks have a catch of their own. None is unhandled.
- **Memory:** the parts and the joined copy exist together, about 9 MB for the largest map, then the parts are freed.
- **Background tab:** throttled timers can only delay the message.
- **What the user sees:** at startup "Timed out loading <file>: nothing arrived for 10 seconds. Reload the page to try again."; for a week, the clock's message with that reason, and Play retries.
  If maps and catalog stall together, the later message wins; both are correct.
- **One instance:** explorer.js, renderer.js, ephemeris.js and verify-loading.js all import `load.js?v=stall1`. No other tag of load.js is left.

## Checks and faults

- **Nothing weaker.** verify-clock, verify-ephemeris and verify-playback only gain statements against the SS-07 v3 files. verify-weeks.js is v3 plus lines 378 to 410
  (removing them gives the v3 hash). verify-loading.js changed in its tags only.
- **Late week:** the added step ends before the seam, which is exactly where the fault moved the clock. Sound.
- **Second-day trails:** each marker is compared with its own point of day 1, with at least 8 of 13 visible. Sound.
- **Pixels:** real framebuffer reads in weeks 6 and 12. They cover the Moon and one moon in each of the five other systems, not the shader branches of Earth and Saturn or the disks of any planet.
- **gapfaults.py:** each fault replaces a string that must occur exactly once. The four shader faults leave the uniforms right, as claimed.
- **app.mjs, slow.mjs, parallel.sh:** the hooks only watch; missing jobs, nonzero exits and FAIL lines are listed. slow.mjs also requires the catalog to finish without a message.

## Unchanged

- Restoring the old cache tags in renderer.js, ephemeris.js, explorer.js and index.html gives the exact SS-07 v3 hashes, so renderer, clock, physics and interface are the same.
- Both WASM files, the ephemeris, maps, catalog and cached responses have equal hashes in both lists. No limit changed.
- EXPLORER.md:132 to 139 matches the code, apart from finding 4. No v3 copy exists, so I could not confirm that this is its only change.
- SS-07 findings 2 and 3 (pick through a hidden moon, label dots at true scale) remain, as accepted by Amit.

## Open

- Complete tester evidence on this digest, including `arrival-late` and `f5-trail-next` detected, and all twelve slow starts.
- Safari, a physical phone, and the owner walkthrough.
