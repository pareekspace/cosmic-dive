# SS-08 — Integrated performance and scientific regression
Status: ACCEPTED by Amit on 2026-12-31, with the known limitations below (v1 `fb5611521d7fffa17e0ae261460972aa11ad3bd97b417bc30a388953aae823a9`) · Amit asked to start on 2026-12-31 after accepting SS-07 v3, then changed the plan (see Owner decisions).
Dependency: SS-07 v3 `f07a6cbe8d407b822a4dc233ed924892e96c6fb8ef223fa510afcf1bef79669c` (accepted with known limitations).
Lead: tester, then an independent reviewer. Two repair cycles at most.

## Scope
Fix loading on slow connections, measure the explorer, and close the known test gaps. No other application change without asking Amit first;
a missed limit is reported as a measured blocker, not relaxed.
Allowed files: `public/load.js` and the cache tags of the files that import it, `tasks/SS-08/`, `public/verify-*.js` (stronger checks only), EXPLORER.md.
Excluded: renderer behaviour, data, Blood/WASM, existing limits, publication, and the other limitations accepted in SS-07.

## Conditions
Apple M5, macOS 27.3, Chrome 159, AC power, local server. Real clock and the unmodified application; performance runs have the machine to themselves.
- **Headless,** 1280×800 at 2x: every measurement, three runs each. The worst run counts.
- No visible Chrome window: Amit dropped it on 2026-12-31. Headless frame times do not prove what a display shows.
- Workload: all 29 bodies, trails, labels and the 100,000 Gaia sources on.

## Limits, fixed before measuring
| Measure | Limit | Basis |
|---|---|---|
| Frame interval, p95 | 20 ms | approved in SS-06A |
| Frame interval, longest | 100 ms | approved in SS-06A |
| Startup, local, fresh profile | 3 s | approved in SS-06A |
| JS heap | 150 MB | approved in SS-06A |
| Week load, uncached seek, sampling, p95 | 50, 150, 0.5 ms | approved in SS-06B |
| Startup ephemeris, weekly file | 1.5, 1.3 MB | approved in SS-06B |
| Weeks in memory | 3 | SS-06B design |
| Start at 5 Mbit/s, 20 ms latency | starts, however long it takes | chosen by Amit, 2026-12-31 |

**Recorded without a limit,** as Amit chose: frame interval p99, script and GPU time per frame, heap growth and GPU objects, DOM nodes and
listeners over repeated navigation, process memory (RSS), and start times on slow connections.

## Slow loading, the one application fix
A file may only time out when nothing has arrived for any file for 10 s. Slow or queued downloads that still make progress never time out.
Must still hold: a stalled connection ends with a message, dropped connections are retried as before, an HTTP error is final.

## Measurements
1. **Journeys:** Earth → Solar system → Nearby stars → Proxima → Earth; continuous drag and zoom at Earth, Saturn and the star field;
   at ×600 and ×86,400. At least 600 frames each. Flights, week seams and steady views are reported separately.
2. **Close to small moons:** Phobos, Deimos, Mimas, Miranda, Nereid: nearest zoom, playing at ×600; centering within 0.5 px, no jitter, no GL errors.
3. **Scale:** nearest moon to 260 pc and back ten times; camera state finite, same framing on return.
4. **Repeated navigation:** ten rounds over all 29 bodies, overview and stars, with filters, scale and speed changes.
5. **Long playback:** all 13 weeks at ×86,400 and one week at ×3,600. No skipped week, correct stop at the end, positions at the end equal to a direct seek.
6. **Missing or damaged data during playback:** a missing, truncated, altered and late week; clock holds at the last valid time, says so, recovers.
7. **Slow connections:** 50, 20, 10 and 5 Mbit/s with 20 ms latency, three starts each: all must start; times recorded.

## Test gaps to close, each shown to fail on its planted fault
- `arrival-late` on the ephemeris or clock page; `f5-trail-next` on the playback page (trails after day 0).
- Shaded pixels in weeks 6 and 12: lit side against the Sun direction, for the Moon and one body in each planet system.

## Acceptance
- [x] All limits met, or each miss reported with numbers and its cause.
- [x] The three missed fault runs of SS-07 are detected; no existing assertion or tolerance weaker.
- [x] Entire mandatory suite ([SS-07 v3 runner](../SS-07/v3/test/RUN.md) plus the new checks) on the final candidate, no failures, no unexpected GL errors.
- [x] Scientific numbers equal to SS-07 v3: raw 316,673 and engine 23,109 checks, both WASM files and 15 ephemeris files identical.
- [x] Independent tester and reviewer verdicts on the same digest. The 1M-point benchmark is not used as evidence.
Not runnable here, stay open: owner walkthrough, physical phone, Safari. Results from this Mac do not carry over to phones.

## Owner decisions, 2026-12-31
- New performance measures are recorded, without pass or fail. Slow loading is to be fixed and must start at 5 Mbit/s.
- Left unanswered: which other app fixes are allowed, so each needs asking; and what to leave out, so the full scope stands.
- The visible Chrome run is dropped; everything else stays in scope. SS-08 v1 accepted, 2026-12-31.

## Slow loading: first developer checks
`load.js` now ends requests only when nothing has arrived for any file for 10 s (cache tags of its importers changed). One start each with
[slow.mjs](v1/test/slow.mjs), 20 ms latency, several checks running at once, so times are indicative:

| Mbit/s | SS-07 v3 | Now |
|---:|---|---|
| 5 | stopped, "Timed out loading maps/8k_earth_daymap.jpg" | started after 29.0 s |
| 10 | stopped, same message | started after 14.7 s |
| 20 | started after 7.5 s | started after 7.4 s |
| 50 | not run | started after 3.5 s |

The loading, clock, ephemeris and satellites-playback pages and the drops (107, with stalled files), viewer (51), messages (32) and HTTP runners pass.

## Test gaps: closed
- verify-clock and verify-ephemeris also wait for a late week with a step that ends before the seam: `arrival-late` now fails on both.
- verify-playback follows the markers on the trails of the second day: `f5-trail-next` now fails there.
- verify-weeks reads the pixels of six moons in weeks 6 and 12: bright toward the Sun, dark away, centered within 2 degrees on plain surfaces.
  Four faults that leave the uniforms right (dark side, mirrored, unlit, one pixel) fail.

## Candidate v1
[Files](v1/candidate.txt), made with `ruby tasks/SS-08/candidate.rb`. [Procedure](v1/test/RUN.md). 
**Tester: [PASS](v1/test/README.md).** **Reviewer: [APPROVED, pending test evidence](v1/review.md)**, low findings only; that evidence is now in.

| Measure | Worst | Limit |
|---|---:|---:|
| Frame interval, p95 / longest | 16.8 / 33.4 ms | 20 / 100 |
| Startup, alone / three at a time | 0.82 / 1.46 s, 440 of 440 | 3 s |
| JS heap | 53.2 MB | 150 |
| Week load, uncached seek, sampling, p95 | 5.9, 4.8, 0.030 ms | 50, 150, 0.5 |
| Startup ephemeris, weekly file | 1.27, 1.22 MB | 1.5, 1.3 |
| Start at 5, 10, 20, 50 Mbit/s | 28.9, 14.6, 7.7, 3.3 s | must start at 5 |
| Interval p99; script p95 / max; GPU p95 / max | 16.8; 1.5 / 5.8; 5.0 / 7.6 ms | recorded |
| Heap growth over navigation rounds 2 to 10; GPU objects | 0.07 MB; constant at 19 | recorded |
| Process memory, renderer | 729 MiB | recorded |

Planted faults: 187 of 187 runs detected.

**Added by the developer after the verdicts,** candidate unchanged, not independently checked ([extra.mjs](v1/test/extra.mjs), [repeats](v1/test/repeat/)):
- Second and third runs of budgets, small moons, scale and 13-week playback pass.
- [Frames](v1/test/extra-frames.txt), three runs: steady view and week seams reported separately, longest interval 16.8 ms.
- [GL and console](v1/test/extra-gl.txt): none after 13 weeks of playback and four data faults.
- [Stalls](v1/test/extra-stall.txt) on a real server: a file arriving over 16 s starts late; one stuck half way ends with a message
  10 s after the last arrival, also while another file progresses.

**Known limitations**
- Below about 75 kbit/s the startup watchdog in index.html still stops the page (older than SS-08). Response headers do not count as an arrival.
- `verify-playback.html` keeps its old cache tag: reload without cache when testing.
- Moon centering comes from GPU inputs, not pixels. The performance and stress runners have no planted faults of their own.
- The week at x3,600 ran once, not three times.
