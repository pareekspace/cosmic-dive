# Independent SS-07 v3 review

**CHANGES_REQUIRED** for `f07a6cbe8d407b822a4dc233ed924892e96c6fb8ef223fa510afcf1bef79669c` (recomputed and matched): one new medium defect.
Both repair cycles are used, so this goes to Amit: authorize a fix, or accept it as a recorded limitation.
Source review only. I ran no browser or server, and the v3 test evidence was not finished.

## Findings

1. **Medium, new in SS-07 (v1, missed by the v1 and v2 reviews). Slow connections can no longer start the viewer.**
   [load.js:17](../../../public/load.js#L17) and line 23. The 10 s limit covers the whole request: queueing for a connection, headers and body.
   It fires even while bytes are arriving, and a timeout is not retried. Startup requests all maps at once
   ([explorer.js:589](../../../public/explorer.js#L589)), about 12 MB, beside the Gaia parts, and any rejection stops the start.
   - Scenario: a phone or remote host at 5 Mbit/s. 12 MB takes about 20 s, so maps are aborted and the message is "Timed out loading maps/…".
     Reloading helps only as far as finished files stay cached. 8k_earth_daymap.jpg (4,565,076 bytes) alone needs about 3.7 Mbit/s;
     below that the viewer never starts. The baseline had no limit and would start late.
   - EXPLORER.md:133 states the limit but not this consequence. The drops runner stalls connections completely; I found no runner for a slow but moving one.
   - Suggested fix: time out on lack of progress (restart the timer on each body chunk, allow for queueing), and test a throttled start.
   - Speeds are arithmetic from file sizes, not measurements.
2. **Low, new. A click on a hidden moon's visible disk selects a star behind it.**
   [explorer.js:494](../../../public/explorer.js#L494) and line 496. Filtered bodies are skipped, then `pickStar` runs without testing for disks in front.
   - Scenario: focus the Moon, turn off Earth in Layers, click the Moon's disk. The baseline opened its details. Now the nearest Gaia source
     within 10 px is chosen and the camera leaves for it. At about 2.4 sources per square degree a hit is likely.
   - The `unobscured` test has the same effect on the visible part of a moon whose center is covered.
   - Skipping the moon is as specified; picking through an opaque disk is not. A disk under the pointer should stop the star pick.
3. **Low, new in v3. "True scale, no marker rings" is not quite true with labels on.**
   [explorer.js:468](../../../public/explorer.js#L468), [explorer.css:8](../../../public/explorer.css#L8). Each label still draws a 6 px circle at the body's position.
   - Scenario: overview, True scale, Object labels on: every labeled planet has a circle far larger than its disk, and the "not to scale" wording is gone.
     Say, for example, "True scale · label dots not to scale".
4. **Low, new. The cache tag of load.js was not changed.** [explorer.js:5](../../../public/explorer.js#L5), renderer.js and ephemeris.js still import
   `load.js?v=retry1`, the baseline's tag, although the file changed. A returning browser may keep the old file and have no timeout. It still works otherwise.
5. **Note, older. A style error before the body is parsed** ([index.html:10](../../../public/index.html#L10)) finds no `#status`; "Loading Earth…" then stays.
   It needs index.html itself to stall for over 100 ms after its first part. EXPLORER.md:137 lists a stalled index.html as unprotected.

## Checked in the source, no defect found

- **Physics unchanged:** renderer.js, ephemeris.js, mars.js, orientation.js, orbits.js and sky.wasm are byte-identical to the baseline. Filters, trails, labels and
  scale are read only for overlays and picking, and the per-frame `enhanced` and `unobscured` flags are set after the draw. Speed only multiplies the
  clock's advance. `range()` changes camera distance only.
- **Saturn 7 to 8 zoom steps: legitimate.** The arc still appears at the unchanged 9 million km. At the test's 960×640 the new layout may open Saturn as near as
  about 0.50 million km. Seven steps (×13.5) then reach 6.7 million and eight (×19.5) reach 9.7 million. The point count, 0.08 px and 5 px limits are
  unchanged. No other existing assertion changed; verify-weeks.js only gains checks.
- **Reloads:** at most three, only if the count reads back. Blocked or full storage, HTTP errors and browsers without `responseStatus` stop with a message.
  The watchdog and `lost()` exclude each other. The watchdog gives small scripts and the style 10 s, then prompts, as documented.
- **Messages:** clock, then resource failure, then other, then start. The moon notice has its own live region.
- **Clock:** day steps start from the requested time while a week loads, are clamped at both ends, and pause playback. Changing speed does not seek.
  At 86,400× one frame advances at most 8,640 s, so no week can be skipped.
- **Moon filters:** search and refocus restore the system; the focused moon may be hidden, as documented. Hidden dock entries are not scrolled to.
- **Selects:** bounded steps, modifiers left alone, global shortcuts ignored while a field has focus.
- **Disclosure:** apart from finding 3, Layers, Sources and EXPLORER.md match the code.

## Open

- Tester evidence for the complete suite on v3, including the panel note at all five sizes.
- Select keys while a native menu is open on Windows, Linux and Firefox; Safari; a physical phone; owner walkthrough.
