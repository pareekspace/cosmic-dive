# FIX-01 v1 test procedure

From the repository root, on the frozen candidate: `zsh tasks/FIX-01/v1/test/parallel.sh`.

- Every job of the [SS-08 v1 suite](../../../SS-08/v1/test/RUN.md), six at a time with the long ones first. Budgets, performance and startup run alone, as before.
- New: [controls.mjs](controls.mjs), real key events in the date field and history back to a page that is built again; six faults at the end of [gapfaults.py](gapfaults.py).
- Exit code 0 means that a job ran. Verdicts are in the files; the summary lists every FAIL, undetected fault and missing job.
- **Reference copies lost:** the Mac restarted on 2027-01-01 and emptied /private/tmp, with the SS-05C and SS-06B copies. None was kept in the project.
  - The map pixels given to the GPU (drops) are now compared with SS-09 v2, rebuilt and checked by hash with [baseline.py](baseline.py).
  - **NOT RUN:** dayone.mjs, first-day positions against the SS-05C code. It passed in SS-08 v1; its inputs here are identical to that version by hash.
