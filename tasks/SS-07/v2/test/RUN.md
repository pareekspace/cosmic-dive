# SS-07 candidate test procedure

Run from repository root after freezing the candidate. The script prints the exact private scratch directory and command arguments. Each batch uses its own loopback server and fresh temporary Chrome profiles. The offline batch checks the candidate, the prepared SS-06B public snapshot and the SS-05C public snapshot used by the older day-one sampler. Every relative test path below refers to this evidence directory.

```sh
V=tasks/SS-07/v2/test
zsh "$V/combined.sh"
# Expanded batch commands
zsh "$V/suite.sh" offline
zsh "$V/suite.sh" focus
zsh "$V/suite.sh" budgets
zsh "$V/suite.sh" startup
zsh "$V/suite.sh" pages
zsh "$V/suite.sh" other 18766 viewer http messages route late-mobile
zsh "$V/suite.sh" other 18767 drops
zsh "$V/suite.sh" other 18768 dock moonpick
zsh "$V/suite.sh" other 18769 behind occlusion
zsh "$V/suite.sh" faults
python3 "$V/hashes.py"
```

Budget and startup batches each run alone. Other batches may overlap on separate ports. The 16-page SS-06B 2x suite plus verify-loading runs across focus, budgets and pages, with 1x earth-playback also in focus. All use the application unmodified and HTTP caching disabled. The script maps the old local server URL to dedicated ports. CDP device metrics and touch events are emulation.

- Interaction inspects body records through Map insertion and the projected list through its sort. Controlled animation timestamps exercise exact speeds, flight completion, resize, and per-frame tracking. The bit check reads all body radii, positions, light and orientation as binary64 for all 256 display combinations at one fixed instant. A separate edges runner uses real animation time and held network responses.
- Independent checks moonpick, behind and dock advance RAF timestamps past flight easing and use 100 ms steps for convergence. The viewer, route, occlusion, late-mobile, budgets, startup, pages, messages and network-runner clocks remain real time except for the applications of test clocks inside the original check pages and injected UTC dates.
- Drop assertions require exactly the expected number of requests for each transient script or CSS loss. Chrome can reissue a dropped request without reloading, so page counts may be smaller. Permanent losses remain bounded. Full storage must now give a message after one page load.
- Negative cases use disposable directories that symlink public files, substituting only one changed module or data set per fault. 46 historical cases, 101 viewer faults, 8 self-check faults and additional weeks 6 and 12 interaction faults. A failure counts as detection only if the diagnostic matches the fault. No timeout counts as detection.
