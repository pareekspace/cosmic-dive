# SS-05C — Uranus and Neptune satellite systems
Status: ACCEPTED by Amit on 2026-12-31, visual and device gates open (v1, no repair cycle) · owner authorized 2026-12-31.
Dependency: SS-05B v2 `3830df20` ([record](../SS-05B/README.md)), tester PASS and reviewer APPROVED; the regression baseline.
Requirements, sources and acceptance: the [shared record](../SS-05A/README.md), for Ariel 701, Umbriel 702, Titania 703,
Oberon 704, Miranda 705, Triton 801 and Nereid 802. At most two repair cycles.

Position limits (mm, relative to the planet): 89.7, 17.5, 10, 10, 620, 10, 10. Sun-centered adds Uranus 8 or Neptune 10 mm.
Solutions: ura184_merged and nep098_merged for moons, planet and Sun, as recorded in SS-04A; stop on any other.
Orientation 0.01" for all but Nereid, which has no IAU model: it stays unrotated and every text about rotation says so.
Actual orbital directions: Triton is retrograde and Uranus's system is strongly tilted. Test the sense of motion.

**First, close these test gaps** (reviewer, SS-05B v2; each must be shown to fail on its fault):
1. Reference axes are required whenever a track has orientation, and must be absent only for Nereid.
2. A hidden marker counts as occluded only if its trail point lies on the planet's disk and behind it.
3. A label must sit beside its own marker, within the explorer's own offsets, not merely exist.

Also:
- Nereid moves very little in a day. If the visible-motion check cannot apply, replace it for Nereid with an explicit check
  that its position follows the ephemeris; keep the existing check for every other moon.
- Nereid's orbit reaches about 9.7 million km: check trails, arc distance and the dock at 375x812, 1024x768 and 1440x900.
- State that 21 moons are shown in total and that this is a selection, not a complete list.

## Candidate v1
[Manifest](v1/candidate.txt), 532 files, SHA-256 `0f4a70f3c01ff4163879aa499d5e12c94c16b531a4a09b86897bdb7907bd6d97`.
Reproduce with `ruby --disable-gems tasks/SS-05C/candidate.rb`.
Developer limitations: the loader accepts a self-consistent reversed orbit (only the check page catches it);
Neptune's heliocentric arc starts at 5 million km; Nereid's full orbit never fits the view.

**v1 verdicts, 2026-12-31:** tester [PASS](v1/test/README.md), reviewer [APPROVED](v1/review.md), full mandatory suite.
Worst off-knot error relative to the planet (mm): Miranda 311, Ariel 44.7, Umbriel 8.36, Triton 2.81, Titania 0.72,
Oberon 0.17, Nereid 0.006. Orientation at most 0.0004". Software agreement, not physical accuracy.
Known: a self-consistent reversed orbit is accepted by the loader for every moon (SS-06B must refuse it by hash);
the moon page misses a marker wrongly shown behind Saturn or Neptune (closed first in SS-06B; the tester found the product correct).
Not run: check_sample.py (no Gaia change). Owner visual review, physical devices and other browsers remain pending.
