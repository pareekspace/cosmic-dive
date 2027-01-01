# SS-08 v1 test procedure

From the repository root, on the frozen candidate: `zsh tasks/SS-08/v1/test/parallel.sh`. About 35 minutes.

- Everything of [SS-07 v3](../../../SS-07/v3/test/RUN.md), with `note.mjs` and `shots.mjs`, five independent jobs at a time.
- New jobs: [stress.mjs](stress.mjs) (hour, play, navigation, data, scale, moons), [slow.mjs](slow.mjs) (5, 10, 20, 50 Mbit/s, three starts each)
  and the faults of [gapfaults.py](gapfaults.py). They use the real application; hooks in [app.mjs](app.mjs) only watch.
- Alone, one after another: budget, budget page, [perf.mjs](perf.mjs) three times (the worst run counts), then startup.
- `scale` and `navigation` speed up the animation time stamps; the other new jobs run on the real clock.
- Exit code 0 means that a job ran. Verdicts are in the files; the summary lists every FAIL, undetected fault and missing job.
- Limits: frame interval p95 20 ms and longest 100 ms, heap 150 MB. p99, script, GPU, growth and process memory are recorded only.
- `arrival-late` (ephemeris, clock) and `f5-trail-next` (playback), missed until SS-07, must now be detected.
