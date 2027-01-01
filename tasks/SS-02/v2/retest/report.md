# SS-02 v2 independent retest · verdict FAIL (short landscape windows regressed)

2026-12-30. Candidate `../candidate.txt`, SHA-256 286ea3dba56e6259c880d4f1f824bc1269178410ddd1b8a101f936b7848b95e6,
304 files matched before and after ([before](manifest-before.txt), [after](manifest-after.txt)). Only this folder and scratch were written.
Claude built-in browser, macOS 27.3.1, Apple M5, DPR 2. Physical-device touch and owner visual approval: **PENDING**.
v1 comparisons ran from a scratch copy on port 8770, whose 269 public files matched the v1 manifest.

## Defects

**R1 · High · new in v2 · tool buttons sit under the header or off the top in short landscape windows up to 760 px wide.**
Reproduce: 667x375, open `/?t=x`, click Nearby stars at (591,28). Layers opens instead. [v2](DEFECT-v2-earth-667x375.jpg), [v1](v1-earth-667x375.jpg).
It affects every destination, including Venus, which has no panel. Cause: `explorer.css:78`, `calc(100% - 309px)` has no lower limit.

| Size | v2 buttons with a blocked centre | v1 |
|---|---|---|
| 568x320 | all six; Nearby and Refocus wholly off screen | Home, on Earth, Moon and Mars only |
| 640x360, 740x360 | Nearby, Refocus, Home, Overview | none |
| 667x375 | Nearby, Refocus | none |
| 812x375, 844x390 | none (rule stops at 760) | none |

Bands, the same at every width tested from 320 to 760 (heights 300-640, step 2): Nearby and Refocus lose their centre or an edge at 414 px
and below, Home and Overview at 376 and below, zoom buttons at 338 and below. All are clear from 416 up.
v1 had none of this at widths 640-760, but at 320-452 its zoom buttons did collide with the panel. [v2](band-reach-v2.json), [v1](band-reach-v1.json).

**R2 · Medium · new in v2 · Earth and the Moon shrink to a dot at or behind the panel in the same windows.** Cause: the 0.02 floor in `range()`.

| Size | v2 radius, hidden | v1 radius, hidden | Mars, both |
|---|---|---|---|
| 568x320 | 6.4 px, 100% | 51.2 px, 56% | 14.4 px, 100% |
| 640x360, 740x360 | 7.2 px, 52% | 57.6 px, 47% | 16.2 px, 51% |
| 667x375 | 7.5 px, 2.7% | 60 px, 41% | 16.9 px, 26% |
| 812x375 | 27.6 px, 0 | 60 px, 10.8% | 16.9 px, 0 |
| 844x390 | 35.8 px, 0 | 62.4 px, 6.4% | 17.6 px, 0 |

The disk centre is (0.49 W, 0.548 H) up to 760 px wide, otherwise (0.604 W, 0.457 H). Venus is 75-88 px and has no panel.
In 20 px height steps the floor is reached at 400 for widths 568 and 700, and at 420 for width 375. Hiding starts between 380 and 375 px,
and by 400 px at width 375. v1 already hid part of the disk; v2 trades that for a dot. Mars is unchanged. [v2](band-radius-v2.json), [v1](band-radius-v1.json).

## Earlier defects

- **D1: fixed for heights 560-1000.** My sweep: 13 widths (320-761, including all requested), step 4, Earth, Moon, Mars, 4,329 layouts, centre and
  3 px inside each edge: no blocked control ([data](sweep-v2.json)). The exact 375x667 click now reaches minus and zooms out (10,000 to 20,000 km ruler).
  Fresh loads at ten sizes and live resize agree. No new overlap found. "Solar system" over the ruler at widths up to 452 is not caused by the new CSS and is in the v1 screenshot too.
- **D2: fixed at all the sizes I reported for v1, but see R2.** 0% hidden, 12 px gap, fresh and resized ([fresh](portrait-fresh-v2.json), [resized](portrait-resize-v2.json)).
  Radius: 375x667 50.5 px (was 106.7), 452x607 37.4 px (was 97.1); the developer's numbers are right. 375x812 is 116, 1024x768 unchanged at 169.
  View: 50 px is small but clearly readable as Earth; 37 px is usable but modest. At 375x600 it is 20 px, which I find poor. Owner decides.
- **Zoom:** a chosen zoom survives 375x667 and 1440x900 for Earth, Moon, Mars, Venus and Jupiter, and refocus restores the arrival distance ([data](zoom-v2.json)).
  Resizing during four flights ended on the right body with the right framing ([data](resize-in-flight.json)).
- **D3: fixed.** The lunar trail is drawn on arrival at 1920x1080 (6,964 km) and 2560x1440 (6,415 km). v1 drew none at either. Phobos, Deimos and Mars match v1.
- **D4: fixed.** Overview arcs measure 0.1-0.2 px, as the new text says. Earth's arc is 277 px at 4.2 million km, Mars's 91 px at 10.6 million km.

## Passed

- All six pages: [earth](earth.txt), [earth-playback](earth-playback.txt), [mars](mars.txt), [playback](playback.txt), [sun](sun.txt), [sky](sky.txt)
  (100,000 rows, eight populated views, zero misses, GL 0 inside the page and from my own call).
- The browser ran v2: `explorer.js?v=earth2`, `explorer.css?v=earth2`, `index.html` and `mars.js` hash to the candidate, nothing was in the HTTP cache ([hashes](modules.json)).
- [Numerical check](numeric.txt): output identical to v1, RESULT PASS.
- [Route](route.json) at 1024x768: 27 recorded stops, GL 0 at each, no script errors, Proxima 5853498713190525696 shown, clock kept +12:43:48,
  interrupted flights end on the right body, playback started in flight begins on arrival.

## Method notes

- The developer's harness starts at 560 px high, so it cannot see R1 or R2.
- A first v1 run in a background tab stopped drawing and gave stale distances; I discarded and repeated it in the foreground.
- `sweep-v1css.json` is v2 code with only the three new CSS rules removed, not v1 itself.
- I once opened `/LICENSE-blood-web`, which the browser treated as a download, so a save dialog may have appeared. Nothing was needed from it.
- Exact sizes used same-origin iframes; 375x667, 667x375 and 1024x768 were also tested at top level with real clicks.

Not executed: physical touch, pinch, other browsers, Blood tests and missing-data cases (Blood sources and `mars.js` unchanged from v1), WASM rebuild.
