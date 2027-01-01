# Working on Cosmic Dive

Cosmic Dive is a local universe explorer, not a live ephemeris. Read the
[handoff](PROGRESS.md) for open tasks, verified results and scientific limits.
Use the [code map](ARCHITECTURE.md) to locate the affected modules. The default experience starts near Earth.

## Run and test

Run from the repository root. The prebuilt viewer needs HTTP and WebGL2,
not an archive connection or a compiler.

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Open [the explorer](http://127.0.0.1:8765/). For Blood changes use the
project's Blood 0.0.26 toolchain (if installed locally as below). The workspace
also needs blood-web at a fixed commit; without it every `blood` command stops.
Once per checkout, if `.blood-web` is missing:

```sh
git clone https://github.com/anomalyco/blood-web.git .blood-web
git -C .blood-web checkout 49f7dca595840836a4edbdd2894113de9f5e3cd0
```

With an empty Blood cache, the first command also downloads the packages pinned
in [package.lock](package.lock) from GitHub.


```sh
export PATH="$PWD/.toolchain/toolchains/v0.0.26:$PATH"
blood test science/
blood test explorer/
blood test atlas/
blood build explorer.root -o public/sky.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3
blood build atlas.root -o public/atlas.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3
```

Rebuild the affected WASM targets before browser checks; shared coordinate
changes affect both viewers. JS, CSS and HTML changes need no Blood build.
Reload without stale cached modules when testing.

- **Camera or GPU:** run [projection checks](http://127.0.0.1:8765/verify-sky.html).
  Look for 100,000 rows, eight nonempty views, zero misses and no GL errors.
  Also fly Earth → Solar system → Nearby stars → Proxima Centauri → Earth.
  Check the ruler, drag, zoom, refocus, selection and catalog details.
- **Catalog:** with the cached archive and DuckDB 1.4.5 available, run
  `PYTHONPATH=.sky-tools python3 acquisition/check_sample.py`.
  `python3 acquisition/coverage_check.py` regenerates the coverage report
  from both CSVs. Inspect [the maps](http://127.0.0.1:8765/coverage.html).
  See [Gaia reproduction steps](GAIA.md#reproduce) for a full rebuild.
- **Performance:** distinguish the [synthetic GPU benchmark](WEBGL.md)
  from the explorer. Record browser, hardware, viewport and workload when
  reporting timings. Do not infer explorer FPS from benchmark results.

## Scientific and implementation conventions

- Keep network acquisition offline from the render loop. Preserve raw
  responses, queries, hashes, attribution and the original comparison sample.
  Regenerate derived data through the acquisition scripts, not hand edits.
- Keep source IDs as strings in JS and exact integers or strings offline.
  Never synthesize missing measurements, jitter positions, or fill gaps.
  Names are aliases, not replacements for release-specific identifiers.
- Keep units, frames and epochs explicit. Use the shared Blood transform,
  preserve double precision for close focus, and keep picking consistent
  with the GPU camera. Do not rescale physical coordinates to enlarge objects.
- Identify illustrative graphics and approximations in the UI and docs.
  Verify Blood and blood-web capabilities against the installed code before
  using an API. Keep browser-specific rendering behind the renderer boundary.
- Record material changes, test evidence and unresolved limitations in
  [PROGRESS.md](PROGRESS.md). Update the relevant technical guide when
  changing data selection, runtime behavior or rebuild steps.  
  
## Multi-agent development workflow

The main session orchestrates. Amit Pareek owns scope, product, scientific
and architecture decisions, merging and publication. Work only on approved
tasks with completed prerequisites. Do not expand scope.

### Prepare once

Read the relevant [roadmap](ROADMAP.md) and handoff sections, code map and
affected guides. Check prior claims against the relevant source or diff.
Use the [template](tasks/TASK-TEMPLATE.md) for one compact record in
`tasks/`: ID, approval, dependencies, allowed files and exclusions, assumptions,
requirements, fixed tolerances, acceptance criteria, test commands (including
the mandatory full suite), visual/device gates and evidence paths. Give agents
the record and their specific assignment, not repeated background summaries.

Before implementation, review scientific tests against the roadmap's validation
contract. Check source versions, provenance, reference independence, withheld
samples, endpoints, error metrics and justified budgets. Reuse validated
architecture, compatible authoritative caches and evidence only after checking
identity, coverage and applicability. Prior reports are not independent audits.
Resolve gaps before coding; refer unsettled science or architecture to Amit.

### Assign only necessary work

- Handle routine coordination directly. Use the researcher only for unresolved
  source or physics questions. Research ahead only within approved bounds,
  without shared-code writes. Use tester and reviewer for required read-only
  baseline audits; wait for findings. Assign implementation to one developer
  per shared area once requirements are settled.
- Use low effort for bounded edits and scripted checks, medium for multi-file
  reasoning, scientific validation and independent review. Named roles have
  fixed effort. Increase effort only for a demonstrated blocker: record the
  failed approach and escalate just that issue in the main session, without
  replacing independent verdicts.
- Reuse the assigned agent for follow-ups. No duplicate research or reviews,
  recursive delegation or more than three concurrent subagents. Parallel work
  requires separate artifact paths and no file or service contention.
- Inspect relevant files and diffs only. Use deterministic scripts for repeated
  calculations and regressions. Keep large data and logs in evidence files;
  inspect summaries, hashes, counts, extrema and targeted failure samples.

### Verify and approve

1. Wait for implementation. Record the candidate revision or exact tree digest
   and file list. An independent tester and a separate reviewer must evaluate
   the same unchanged candidate. Neither may fix the implementation.
2. Wait for both verdicts. On FAIL, CHANGES_REQUIRED or BLOCKED, route
   reproducible defects to the developer and report unresolved blockers.
   After changes to code, data or tests, identify the new candidate, rerun
   affected tests and review the diff and affected assumptions. Limit repair
   and reverification to two cycles; if still failing, stop and report to Amit.
3. Before approval, the tester must run the **entire mandatory regression
   suite on the final candidate**. A complete run on that exact candidate
   counts once; earlier revisions and focused checks cannot substitute.
   The reviewer must check final evidence before approval. Never relax
   thresholds, omit gates or count unexecuted checks as passed.
4. READY_FOR_OWNER requires tester PASS, reviewer APPROVED, evidence and all
   required scientific and visual gates. Unavailable manual/device checks
   remain pending or BLOCKED. Do not mark VERIFIED, merge, push, deploy or
   advance dependencies without owner approval. After evidence review and
   approval, update the handoff and existing checklist with the decision,
   tested revision, evidence paths and limitations. Avoid parallel records.

Keep each agent report and the consolidated final response under 100 words.
Give task, revision, findings, commands/results, evidence links, limitations,
verdict and next action as applicable. Put detail in files. Avoid routine
narration; consolidate unresolved decisions and the approval request once.

Roles grant no permissions. Respect parent permissions; restrict sensitive
files and network access. No implicit escalation, commits, external actions,
publication or isolated branches/worktrees without authorization.
