# SS-08 v1 independent test

**PASS.** 31 Dec 2026. Candidate `fb5611521d7fffa17e0ae261460972aa11ad3bd97b417bc30a388953aae823a9`; 709 files match [before](hashes.txt) and [after](final-hashes.txt), and the digest was the same again after my additions.

Command: `zsh tasks/SS-08/v1/test/parallel.sh`, 15:50 to 16:23. [Summary](summary.txt): no missing job, no nonzero exit, no failure, so nothing was repeated. Afterwards I ran [supplement.mjs](supplement.mjs) alone, to close gaps in the runner: [67 checks pass](supplement.txt).

## Results
| Item | Result |
|---|---|
| Science | [raw](raw.txt) 316,673 and [engine](engine.txt) 23,109, equal to SS-07 v3; [15 of 15 files](rebuild.txt) and [both WASM files](blood.txt) identical; [Gaia sample](check_sample.txt) matches |
| [Pages](browser/) | all 17 at 2x and Earth playback at 1x pass; [star projection](browser/sky.txt) 100,000 rows, 8 views, 0 misses; [weeks](browser/weeks.txt) 915 cases plus 12 lit moons |
| Other runners | [interaction](interaction.txt) 203, [edges](edges.txt) 116, [drops](drops.txt) 107, [viewer](viewer.txt) 51, [note](note.txt) 36, [messages](messages.txt) 32, [keyboard](keyboard.txt), [HTTP](http.txt), [route](route/route.txt), [dock](dock/dock.txt); shots text equal to SS-07 v3 |
| [Startup](startup.txt) | [80 of 80 alone](startup-alone.txt), at most 0.82 s; 360 of 360 concurrent, at most 1.46 s, one lost connection recovered |
| [Budgets](budget.txt), p95 | week load 5.9 ms (limit 50), seek 4.6 (150), sampling 0.030 (0.5); startup data 1.27 MB (1.5), weekly file 1.22 MB (1.3); [budget page](browser/budget.txt) passes |
| Small moons, [scale](stress-scale.txt) | [five moons](stress-moons.txt) at 1.045 radii, at most 4.2e-6 px off center; ten returns from 260 pc with the same distance and centering |
| Long playback | [13 weeks](stress-play.txt) in 91 s, none skipped, end equal to a direct seek; [one week at x3,600](stress-hour.txt) in 168.0 s |
| [Damaged data](stress-data.txt) | missing, truncated, altered, late: clock holds, says so, recovers |
| Console, GL | no GL errors; only the missing favicon and errors that tests cause on purpose |

## Performance, worst of three runs
[1](perf-1.txt), [2](perf-2.txt), [3](perf-3.txt), and the [supplement](supplement.txt).

| Measure | Worst | Limit |
|---|---:|---:|
| Frame interval p95 | 16.8 ms | 20 |
| Longest interval | 33.4 ms, one frame in a flight of run 1; otherwise 16.8 | 100 |
| JS heap | 44.7 MB; 49.7 in the budget run | 150 |
| Interval p99 | 16.8 ms | recorded |
| Script per frame, p95 / max | 1.5 / 5.6 ms | recorded |
| GPU per frame, p95 / max | 5.0 / 7.6 ms | recorded |
| Heap growth, navigation rounds 2 to 10 | 0.07 MB | recorded |
| GPU objects, DOM nodes, listeners | constant at 19, at most 552, 113 | recorded |
| Process memory, MiB | renderer 729, browser 223, GPU 187, utility 97 | recorded |

Slowest of three starts, all successful, no message from the catalog: [5 Mbit/s](slow-5.txt) 28.9 s, [10](slow-10.txt) 14.6 s, [20](slow-20.txt) 7.7 s, [50](slow-50.txt) 3.3 s.

## Planted faults: 187 of 187 runs detected
[Results](faults/). I read every diagnostic: each matches its fault, none is a crash or timeout. The other 177 diagnostics equal those of SS-07 v3 (first 90 characters compared).
- Missed until SS-07, now detected: `arrival-late` on ephemeris ("Playback moved while waiting") and clock ("Waiting, shorter frames"); `f5-trail-next` on playback ("ring/trail alignment on the second day").
- All 7 `gap-*` runs detected. `dark-side`, `mirrored`, `unlit` and `one-pixel` fail on the pixels of the Moon.
- Against the SS-07 v3 copies, the changed clock, ephemeris, playback and loading checks only gained assertions or new cache tags. I had no v3 copy of `verify-weeks.js` to compare.

## Weaknesses in the runner
Closed by the supplement, all passing:
- `perf.mjs` dragged during playback only at Saturn and x600, and had no steady views. Now Earth, Saturn and stars at both speeds, three runs. A paused view draws nothing.
- `stress.mjs` closed the browsers of the 13-week playback and of three damaged-data cases without checking GL or console errors.
- The scale test did not show that it reached 260 pc. It does: 848.0 light years.
- Repeated navigation ran once; now [three](supplement-navigation-2.txt) [times](supplement-navigation-3.txt).

Still open:
- Centering and jitter of small moons come from the numbers sent to the GPU, not from pixels. The camera follows the body, so these are near zero by construction.
- The comparison with a direct seek uses real displayed positions (0.1 km), but for the Moon, Io and Triton only. Both paths share the sampler, so it finds lost state, not wrong data; the raw and weeks checks cover the data.
- `slow.mjs` waits for the catalog, but would pass if that wait ran out after 90 s. It did not: the three starts at 5 Mbit/s took 117 s in all.
- The new performance and stress runners have no planted faults of their own. The slow test is backed only by the developer's record that v3 stops at 5 and 10 Mbit/s.
- Heap is read at the end, not at its peak. Budgets, long playback, moons and scale ran once, not three times as the README asks.
- `parallel.sh` does not delete old `stress-*` and `perf-*` files. There were none before this run.

## Seen by eye
Eight screenshots, 320x568 to 1440x900 (Earth, Moon, Mimas, Enceladus, Saturn system, stars): no obvious defect. Cosmetic: the search hint is cut off at 320 and 800 px; the title Enceladus is pale over Saturn; trails cross the disk of a focused moon.

## Limitations
Headless Chrome 159 on one Mac (M5); its frame intervals do not prove what a display shows. Touch is emulated. An idle headless Chrome from an earlier developer run (PID 4083, 0% CPU) was open throughout; I left it alone.
**NOT RUN:** owner walkthrough, physical phone, Safari. The visible Chrome run was dropped by the owner.
