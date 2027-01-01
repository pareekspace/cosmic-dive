# SS-06B candidate v3: test of the changed parts only
31 Dec 2026. Manifest `34f2173e6b9ac8aac50a08e0b228f1e30ec13eda10da88a718f40a6cb3bc36ac`, equal to the README entry; 708 files match before and after (`hashes.txt`).
The owner reduced the scope to what changed since v2. This is not a full-suite result.

## Verdict: FAIL, one defect
**The page can reload without end.** `public/index.html:7` ignores a failed write to sessionStorage, and `:14` reloads while the count is below three. If the tab's storage can be read but not written (full), the count stays at 0.
With storage really filled and `explorer.js` always dropped: 56 page loads in 15 s, 75 in 20 s, and no message (`drops.txt`). It needs both a lost script or style and full storage, so it is rare. With storage blocked entirely the page loads once and shows the message.

## Passed
- Startup gate (`startup.txt`, `startup-alone.txt`): three browsers, fresh Python servers, balanced order. v3 failed 0 of 360, although 54 loads lost a connection (96 files); slowest start 2.4 s. The baseline failed 9 of 360; 8 of its loads lost a connection. Alone: v3 0 of 80, none lost a connection.
- Dropped connections, by a server that really cuts them (`drops.mjs`, `drops.txt`): map, rings, Gaia part, WASM, horizons.json, manifest and first week recover from one, two and three drops, cut before the answer or half way. Four give a message that names the file. 404 and wrong hashes are asked for once.
- A clock message stays while the catalog is tried again. Scripts and the style: always lost gives four page loads, then a message; 404 gives one.
- 15 textures: pixels identical to v2.
- verify-loading 104 cases and verify-clock 44 cases at 2x; short run Earth, Saturn, 24 Feb 2027, Now without page or GL errors (`short.txt`).
- Run before the scope change: raw audit 316,673 checks, engine 23,109, offline rebuild 15 of 15 identical, Blood tests and both WASM, check_sample.py.

## Notes
- `drops.txt` also lists three FAIL lines for scripts and the style (cut 1 or 3 times: "pages"). My check expected one reload per drop; Chrome repeated some requests itself. The page started and every drop was followed by one more request, so these are not defects.
- `drops-first.txt` is an earlier run with faults in my script: Gaia read too early, drops used up by the page before, and storage that was not quite full.
- A stalled connection has no limit: "Loading Earth…" stays. A stalled catalog part shows nothing; the stars just stay absent (`drops.txt`, known and not a gate).

## Not run on v3
Budgets; every other verify page at 2x (satellites, satellites-playback, weeks, ephemeris, earth, mars, orientation, planets, sun, sky, playback, planets-playback, orientation-playback, earth-playback); earth-playback at 1x; flight route; dock; planted faults, including verify-weeks; viewer, HTTP, message, label, picking and hidden-marker scripts; day-one comparison. Owner visual review, physical devices, other browsers.
