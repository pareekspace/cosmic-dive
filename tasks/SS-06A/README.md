# SS-06A — Coverage and data strategy experiment
Status: VERIFIED (research) · owner decided 2026-12-31. Research only; no runtime changes.
Dependency: SS-01. SS-06B may not start until the owner approves the results.

## Owner direction, 2026-12-31, to be tested by benchmark
- Coverage: one year, 29 Dec 2026 to 29 Dec 2027, 00:00 TDB.
- Earth orientation after the high-precision prediction ends (cached kernel: 27 Mar 2027): authoritative
  long-range prediction, visibly labelled lower accuracy. Measure the difference first.
- 18 new moons keep tight limits: the larger of 1 cm or twice the pre-fit interpolation estimate.
  Existing limits for all other bodies are unchanged.
- Performance (Apple M5, Chrome): 95% of frames within 20 ms, none over 100 ms, local startup under 3 s,
  JS heap under 150 MB.

## Owner decision, 2026-12-31
- Design approved, **smaller dataset first**: SS-06B builds 13 weekly files, 29 Dec 2026 to 30 Mar 2027 00:00 TDB
  (about 16 MB). It crosses 26 Mar 2027, so the Earth label change is tested. Extending to a year needs a later decision.
- Horizons for Earth throughout, with the lower-accuracy label after 26 Mar 2027. No NAIF download.
- SPICE as the rotation source for the other bodies, checked against Horizons at 0.01".

## Results, 2026-12-31
[Research and benchmarks](research.md). The main session re-ran sample.py, orient.py and earth_tail.py and recomputed
the sizes; the figures matched. Load, seek and sampling times are Node figures, not browser results.

**Proposed design** (research.md, with one change)
- Weekly binary files, existing cubic Hermite and slerp, steps of 600 to 3600 s per body, SHA-256 per file,
  previous/current/next week in memory.
- *Change from research.md:* no rotation for Phobos and Deimos. The roadmap does not ask for it, and Phobos would
  need a looser limit than 0.01". They stay unrotated and labelled; section 8 item 4 is withdrawn.
  This gives 1.22 MB per week and 63.6 MB per year; about 135 serial Horizons requests.
- Earth orientation from Horizons all year. After 26 Mar 2027 its Earth orientation parameters are held constant:
  label "long-range estimate, lower accuracy (about 2 arcseconds, 60 m)". That figure is an estimate, not a bound.
- Orientation of the other bodies built from the cached SPICE kernels and checked against Horizons axes
  (the reverse of SS-03). Whether Horizons accepts body-fixed sites on the new moons is unverified.
- Budgets and withheld plan: research.md section 7. Velocity limits from SS-02 and SS-04A also apply at the wider steps.
