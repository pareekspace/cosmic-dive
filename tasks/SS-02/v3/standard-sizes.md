# SS-02 v3 · standard screen sizes · 2026-12-30

Requested by the owner. Run by the orchestrator, not the independent tester. Candidate `b59bc592`, unchanged.
Built-in browser, same-origin frame resized live, about 1.9 s settling per size, Earth, Moon and Mars (63 cases).
Each tool, playback, layers, search, details and trip control was hit-tested at its centre and 3 px inside
each edge. Disk size and cover come from the GPU camera and the panel box; values can differ by about
2 percentage points from the settled figures in the [test report](retest/report.md).

- Phones: 360x800, 375x667, 390x664, 390x844, 393x852, 412x915, 430x932
- Sideways phones: 667x375, 800x360, 844x390, 932x430
- Tablets: 768x1024, 820x1180, 1024x768, 1180x820
- Desktop: 1280x720, 1366x768, 1440x900, 1536x864, 1920x1080, 2560x1440

**Result:** 63/63 correct body and GPU focus, GL 0, no control blocked or off screen, no sideways scrolling.

| Exception | Where |
|---|---|
| Panel covers part of the body | 667x375: Earth and Moon 43%, Mars 23%. 800x360: Earth and Moon 17%. Zero elsewhere. |
| Ruler line runs under "Solar system" | Some bodies at all seven upright phone sizes |

Emulated sizes only. Physical-device touch and owner visual approval remain pending.
