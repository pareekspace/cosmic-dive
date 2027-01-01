# SS-07 v3 test procedure

From the repository root, on the frozen candidate: `zsh tasks/SS-07/v3/test/parallel.sh`.

- Same runners, pages, assertions and fault cases as [v2](../../v2/test/RUN.md). Only the scheduling differs: five independent
  jobs at a time, each with its own server, then the budgets, then startup (80 alone, 3 x 120 concurrent), each with nothing else running.
- One change to a test: the eight `new-behind` faults crashed the page (`system` undefined) in v2, which is no proof of detection.
  They now use `system?.parent.id`, so the check itself has to notice them.
- Exit code 0 means that a job ran. Verdicts are in the files; the summary lists every FAIL, undetected fault and missing job.
- `arrival-late` (ephemeris and clock) is a known undetected fault, carried over from SS-06B v1 and v2.
