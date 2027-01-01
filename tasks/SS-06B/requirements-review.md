# SS-06B — requirements review before implementation
Reviewer, 2026-12-31. Draft [record](README.md) against the roadmap's validation contract and [SS-06A research](../SS-06A/research.md), sections 2, 3 and 7.
**Verdict: CHANGES_REQUIRED before coding.** The design is sound and the steps can meet the limits. The items below need text in the record.

## The proposed steps meet the limits
Own calculation: 5-minute rows of the cached day, thinned to each step, maximum error. All velocity limits hold with room to spare.

| Body, step | Position mm (limit) | Velocity mm/s (limit) |
|---|---:|---:|
| Mercury 600 s | 0.02 (1) | 0.00004 (0.01) |
| Venus 1800 s | 0.05 (1) | 0.00007 (0.01) |
| Earth 1800 s | 0.09 (1) | 0.00008 (0.01) |
| Moon 1800 s | 0.66 (10) | 0.0011 (0.01) |
| Jupiter 600 s | 0.27 (3) | 0.0006 (0.02) |
| Saturn 1800 s | 1.43 (5) | 0.0007 (0.03) |
| Uranus 1800 s | 1.92 (8) | 0.0012 (0.04) |
| Neptune 1800 s | 1.92 (10) | 0.0018 (0.05) |
| Callisto 1200 s | 4.21 (10) | 0.0105 (none) |
| Titan 1200 s | 2.81 (10) | 0.0070 (none) |
| Oberon 1200 s | 2.67 (10) | 0.0067 (none) |
| Nereid 1800 s | 0.45 (10) | 0.0007 (none) |
| Iapetus 1800 s | 0.09 (10) | 0.0002 (none) |

One day is not 13 weeks. SS-06A's longer rows agree for position; its midpoint-only rows cannot judge velocity, whose error is near zero there.
Orientation against the kernels at 200 random intervals: at most 0.0048" (Mimas, 600 s), so Mimas must stay at 600 s; Tethys and Miranda need
1800 s or less; the others pass at 3600 s.

Expected poles: Earth (0.003 of 0.2 degrees, to the kernel's end) and the Moon (1.59 of 2) stay inside their limits over the span.
Only Mimas, Tethys and Miranda need the date-dependent pole.

## Must fix in the record
1. **Velocity limits.** "Unchanged" is untestable for Mars, Phobos, Deimos and the 18 moons: no velocity limit exists. Say "reported, not gated", as in SS-05A.
   Name the RMS limits of SS-04A too.
2. **Withheld positions.** Give the numbers: 439 minutes over 91 days is 299 rows per body, of which about 269 miss a 600 s knot. The contract also wants seeded
   random samples and both exact ends; the last row falls short of the end. Add an end-point row and a seeded subset, reported separately.
3. **Withheld orientation.** Give source, count and epochs: Horizons +X and +Z at a stated number of non-knot epochs over all 13 weeks, +Y once per system. Since SPICE
   is now the source, the SPICE gate no longer tests these bodies independently; Horizons does.
4. **Earth after the kernel.** The cached ITRF93 kernel ends 27 March 2027 00:00 TDB, 88 days in. The 0.1" SPICE gate stops there. State that the last three days have only a
   same-source Horizons check, and give the exact TDB instant at which the label changes. Test the label on both sides, after a seek and in playback.
5. **Trust in the manifest.** A file hash proves nothing if the manifest is wrong. Pin the manifest's own SHA-256 in the code, and test an altered manifest, a wrong solution
   in it, and a file from another week. "Reversed orbit refused" is testable only with the manifest unchanged; say so.
6. **Hashing needs a secure context.** `crypto.subtle` exists on HTTPS and localhost, not on `http://` with a LAN address, which a phone test would use. Require a clear message
   there, never a skipped check, or a hash that works everywhere.
7. **Expected poles must not be circular.** Generate the expected pole and rate per body and week by a separate calculation from the kernel, keep them in the pinned manifest or the
   code, and keep today's margins. Test that a neighbouring week's rotation of Mimas is refused.
8. **UTC.** Fixed cases needed. Coverage starts 28 December 23:58:50.816 UTC, so a UTC display shows 28 December at the first instant, and it ends 29 March 23:58:50.816 UTC.
   Test both ends, a day boundary and the round trip; state the neglected TDB-TT term (under 2 ms).
9. **Trails and arcs.** Define the 24 h window (centered or trailing), its behaviour at a seam and at both ends of coverage, and a fixed switch distance per system. Today the distance
   follows the loaded track, so it would jump as Nereid moves. Replace every "24 h" and "29 Dec" text accordingly.
10. **Races and recovery.** Add tests: a newer seek cancels an older one, playback reaching a week that is not loaded, retry after a failure, failure of the next week while the current one
    plays. State which week owns a boundary, and the last instant.
11. **Budgets.** Give sample counts, cache state and server for each p95. Add the approved memory limit: three weeks, at most 4 MB. Playback over a whole seam must not exceed the frame budget
    because of loading; at least record it.
12. **"Existing checks still pass."** Say what this means when Earth, the Moon and others move to longer steps: old knots that remain must be bit-identical, everything else within the
    limits. Existing pages must test the new engine, not the old one-day files left in place.

The three inherited test gaps in the draft are right. Add that each check must count its cases and fail on zero.

## Leap seconds
No leap-second file is in the project: none of the cached kernels is one, and the SS-06A citation of IERS Bulletin C 72 has no stored copy. The value needed is TAI-UTC = 37 s
since 1 January 2017, so TDB-UTC = 69.184 s. SS-06A reads Bulletin C 72 as announcing no leap second at the end of December 2026. The span ends before 31 March 2027, so no later leap second can fall in it.
Store the source with its hash, and refuse to convert dates beyond its validity.

## Owner decisions
1. **Leap-second source.** One small download from IERS or NAIF, which existing approvals (JPL Horizons requests, no NAIF download) do not cover. Alternative: a cited constant without a stored source file.
2. **Opening date.** The record does not say whether the viewer opens at 29 December 2026 or at the current time when covered. SS-07 could decide; until then keep 29 December.

Requests: about 139, as in SS-06A; a shorter span changes the size, not the count. The coordinator should confirm that the owner's earlier answer covers them.
