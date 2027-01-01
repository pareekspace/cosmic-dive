# SS-02 v3 independent retest

**Verdict: PASS** for the automated and emulated checks. Owner visual approval and physical-device touch: PENDING.

Candidate b59bc592…e290: 304 files, 0 mismatches [before](manifest-before.txt) and [after](manifest-after.txt).

## Results
- **Six pages:** all pass on v3 files ([hashes](modules.json)). [Sky](sky.txt): 100,000 rows, eight nonempty views, 0 misses, GL 0.
- **Numbers:** [PASS](numeric.txt), output identical to v2.
- **R1 and R2: fixed.** [Comparison](compare-grid.txt) of v1 and v3 over 5,624 settled layouts (19 widths, 74 heights, 4 bodies), including heights 419/420/421, 630/631 and widths 760/761:
  no control less reachable than v1; 0 blocked at 560+; no tool button under the header or off screen; no disk more hidden than v1;
  Earth/Moon radius at least 5.7% of window height (minimum 24.9 px). Blocked cases: v1 1,820, v3 1,061, all at heights 419 or less and all also blocked in v1.
- **Real clicks:** [667x375 Nearby](click-667x375.json) and [375x667 zoom-out](click-375x667.json) hit their buttons and act.
- **D1–D4: still fixed** at the sizes reported for v1. [Zoom choice kept, refocus restores](zoom-v3.json) for five bodies. [Arcs](arcs-v3.json). Moon trail present at 1920x1080 ([settled redo](moon-1920-redo.json), 6,964 km).
- **Route at 1024x768:** [stops](route.json) with real input: Earth, Solar system, Nearby stars, Proxima and its catalog dialog, Earth, then Moon and Mars while playing, three interrupted flights, drag, zoom, refocus. GL 0, no script errors. [Five resize-in-flight cases](resize-in-flight.json) end at the right distance.
- **Bad earth.json:** [nine cases](missing-data.json) all stop with a message; the unmodified control starts. As in v1, the whole explorer is then unusable.

## Startup reliability ([data](startup.json))
- Foreground: 10/10 fresh loads (nine at 0.38–0.52 s; the first read 7.6 s, including time before its tab was fronted) and 10/10 reloads (under 1 s).
- Background tab: 5/10 reloads timed out at 30 s. Loading had finished; status hidden, GL 0, context not lost.
- Compared with v1: v1 also timed out in a background tab (0 frames, blank ruler). A v3 tab in this state finished once it gained focus.
- Conclusion: the browser gives an undisplayed tab no animation frames. A user looking at the tab should not see this. Not a v3 regression.
- The harness text "Startup: Loading Gaia DR4…" is misleading: it prints the leftover text of a hidden element whenever no frame callback is pending.
  This fits the developer's two failures, but I did not reproduce those, so their cause is not proven.

## Remaining issues (none blocking)
1. **Low, ruler line under "Solar system":** confirmed. The bar's right end is hidden, so its length cannot be read there; the label and button still work.
   My finer grid finds 14 newly affected layouts (Earth 452x660–680, Moon 390–452 x 690–760, up to 22.6 px) and 47 cleared; total 495 against 528 in v1. Some already affected get worse (Moon 390x760: 4 to 40.6 px).
   At 375x640–710 the Earth label also touches the button box by 6.5 px (350 label overlaps against 342).
2. **Low, documented in EXPLORER.md:** the panel still covers part of Earth/Moon in short windows, exactly as in v1: 41.5% at 667x375, 28.9% at 375x600. At 375 wide, Earth jumps from 101 px radius (631 high) to 38 px (640 high).
3. **Low, test harness:** the misleading startup message above.
4. Deimos marker overlap: deferred to SS-07.

## Notes
- [trails-v3](trails-v3.json) was recorded while the tab ran at about 1 frame/s; its 1920x1080 Moon row was still in flight and is replaced by the redo. The first resize-in-flight run was also slow and was overwritten by a 60 fps rerun.
- The missing-data cases use a fetch override in a test frame; no project file was edited.
- Not executed: physical devices, other browsers, Blood VM tests (not requested for v3; no Blood source changed).

## For owner review
[Earth](earth-playing-1024x768.jpg), [Moon](moon-playing-1024x768.jpg), [Mars](mars-playing-1024x768.jpg) playing at 1024x768; Earth at [375x667](earth-375x667.jpg) and [667x375](earth-667x375.jpg).
