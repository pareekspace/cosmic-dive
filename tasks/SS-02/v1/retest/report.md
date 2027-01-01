# SS-02 independent retest · verdict FAIL (one layout regression)

2026-12-30. Candidate `../candidate.txt`, SHA-256 b3e0e431ed5cce334af37d6d695e2d1c1433f1ba56c2f703eba7652b250f0709.
All 303 files matched before and after ([after](manifest-after.txt)). No project file outside this folder was written.

Environment: Claude built-in browser, Chrome 156.0.8078.159 engine, macOS 27.3.1, Apple M5, ANGLE Metal, DPR 2.
Server http://127.0.0.1:8765/ (already running). Physical-device touch and owner visual approval: **PENDING**, not tested.

## Defects

**D1 · Medium · new in SS-02 · the zoom-out button cannot be clicked on the default view on small phone-size windows.**
Reproduce: viewport 375x667, open `/?t=x`, wait for Earth, click the centre of the minus button (346,457 CSS px).
The click lands on `#marsPanel` and the scale does not change (5,000 km, 82.9272 px before the next action).
Zoom-in next to it works, and on Venus, where the panel is hidden, the same click zooms out.
[Screenshot](DEFECT-earth-375x667.jpg). `elementFromPoint` finds 0% of the minus button reachable at 375x667, 390x664,
360x640 and 452x650, on fresh load and after live resize; at 360x640 zoom-in is also down to 56%, and at 412x732 zoom-out is 56%.
Sweep of heights 560-800 in steps of 2 ([data](minus-sweep.json)): its centre is blocked at 54 heights between 582 and 728
for widths 320-430 (not one continuous range), at 632-698 for width 452, and never for widths 500-760.
Mars has the same overlap, so the panel/button collision is older. Hiding the panel on Earth, which I take to be the
pre-SS-02 default layout, makes every button reachable. SS-02 therefore brought the collision to the start screen.
Keyboard and wheel zoom do not depend on the button; pinch was not tested.

**D2 · Low · new in SS-02 · the panel covers the bottom of Earth and the Moon on short, narrow windows.**
452x607: 19.1% of the disk, 47.7 px ([Moon](moon-452x607.jpg)). 360x640: 20%. 375x667: 14.6%. 812x375: 11.3%. 375x812: 1.9 px, under 0.1%.
None at 1024x768 or 768x1024. Mars is framed farther out and is not covered. Likely cause (from source, not tested):
the 0.16 lower bound in `range()` overrides the measured room above the panel. The comment there says it frames the sphere above the controls.

**D3 · Low · lunar trail absent on arrival at 1920x1080** (reviewer claim a). Camera distance is 6,964 km, under the
`distance>7000` limit; `#paths path` d is empty. It appears after one zoom-out (10,098 km).
The claim is **refuted at 1440x900** (8,338 km, drawn), and it is also drawn at 1280x800 and 1024x768.

**D4 · Low · Earth's arc is not visible in the overview** (reviewer claim b). At 1440x900 its length is 0.30 px
(0.22 px end to end), while System details says both planets show 24 h arcs. The source gives Earth no two-body guide curve
there. The Earth-focused arc does work: 436.7 px at 2.64 million km, 144 px at 11.7 million km. Mars's overview arc is also 0.30 px.

## Requested layout sizes

Every tool button, play and slider had a reachable centre at all four sizes, for Earth, Moon and Mars. Fresh load and live resize gave the same results.

| Size | Earth and Moon disk under panel | Mars |
|---|---|---|
| 1024x768 | 0 | 0 |
| 768x1024 | 0 | 0 |
| 375x812 | 1.9 px | 0 |
| 452x607 | 47.7 px, 19.1% | 0 |

At exactly 452x607 the minus button is just above the panel and clickable, so I did not reproduce the coordinator's covered button
at that size. It is covered from 632 px of height at that width. Exact sizes were set with same-origin iframes; 375x667, 452x607 and
375x812 were also viewed at top level. Data: [layout.json](layout.json), [summary](layout-summary.txt).

## Passed

**Pages, unchanged:** [earth](earth.txt), [earth-playback](earth-playback.txt), [mars](mars.txt), [playback](playback.txt),
[sun](sun.txt), [sky](sky.txt). Results equal the earlier evidence apart from trailing newlines and my added GL line.
Sky: 100,000 rows, eight populated views (1,985-26,615 stars), zero misses, max 7.816e-14 pc. GL was checked by the page after each
view and by my own `getError()` afterwards: 0, context not lost.

**Independent numbers:** `node tasks/SS-02/v1/retest/numeric.mjs` from the project root ([script](numeric.mjs), [output](numeric.txt)):
RESULT PASS, 67 checks. Expected values come from raw `cache/jpl`; positions from the real `mars.js` and `sky.wasm`.

| 481 direct times, maximum / RMS | Position mm | Limit | Velocity mm/s (limit 0.01) |
|---|---|---|---|
| Earth/Sun | 0.0913 / 0.0398 | 1 | 0.000281 / 0.0000889 |
| Moon/Earth | 0.0126 / 0.0069 | 10 | 0.0000417 / 0.0000281 |
| Moon/Sun | 0.1197 / 0.0438 | 10 | 0.000281 / 0.0000929 |

Each has 432 withheld, 49 knot, 2 endpoint and 40 seeded times (my own generator); knots and endpoints stay within 1 mm (worst 0.104 mm).
Separation is 374,214-380,291 km. Twelve invalid times and 24 corrupt grids were rejected; 0 and 86,400 s accepted.
My first run of this script failed its velocity and continuity lines because of a bug in my derivative helper
(different offsets subtracted per node). I fixed the helper; no limit changed. This is agreement with DE441, not physical uncertainty.

**Flight route, 1024x768** ([log](route.json), 29 stops, GL 0 at each, page visible): Earth 2,000 km; drag; scroll to 50,000 km; R restores
2,000 km; Moon and 301 (374,214.4 km); Moon marker click; play, pause, scrub to +12:43:48; O 10 AU; N 2 ly; Proxima 500 AU with
5853498713190525696 in Catalog details; close; H; 499, 401, 402; Earth. The clock kept +12:43:48 across destinations.
Two interrupted flights ended centred on the Moon, and an interrupted N ended on Earth. Playback started in flight waits
until arrival, then runs. No console errors. Frame gaps, Moon playing, 180 samples: p50 16.7, p95 16.8, max 17.7 ms.
Notes: the first drag sample was mixed with a real user input in the pane, so I repeated the drag. The pane changed size once, so
H and the 301 search were logged at 614x698, not 1024x768. One click of mine missed Catalog details and picked a star; repeated correctly.

**Module version** (reviewer claim c: stale copy **refuted for this browser**). `mars.js?v=4`, `?v=earth1` and no query all hash to
1014f16a..., the candidate's file. The module that ran matches that source text, loaded over the network (2,312 bytes), and nothing
was in the HTTP cache. Another browser holding an older `?v=4` copy could still run it, since the query was not bumped.

**Blood VM, scratch copy, 0.0.26** ([output](blood.txt)): science 3/3, explorer 1/1, atlas 2/2. No WASM rebuilt.

## Missing or corrupt earth.json ([data](missing-data.json))

With fetch overridden in a test iframe, 404, network failure, empty, truncated, short grid, null value, wrong solution,
wrong ID and missing Moon all stop startup with a message, for example "Unavailable: earth.json" ([screenshot](earth-json-missing.jpg)).
No wrong position is shown, but the whole explorer is unusable, including stars. A missing mars.json does the same, so this is
the existing design. Damaged JSON shows raw parser text. Finite but wrong numbers are accepted at runtime; the hashes are not checked there.

## Known and not executed

Deimos overlap is deferred to SS-07 and not judged. Not executed: physical touch, pinch, other browsers, WebGL context loss,
owner visual review, new JPL acquisition, `earth.rb` rebuild, WASM rebuild.
