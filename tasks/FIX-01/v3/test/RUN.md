# FIX-01 v3 test procedure

From the repository root, on AC power: `zsh tasks/FIX-01/v3/test/parallel.sh`. About 35 minutes. Nothing else heavy may run beside it.

Runners are copies of v2, with one path in a comment changed. Same limits. `baseline/coverage.html` was added so that SS-09 v2 can still be rebuilt; its hash is checked.
Read the verdicts in the files and the summary; exit code 0 means only that a job ran. NOT RUN: dayone.mjs, as in [v1](../../v1/test/RUN.md).
