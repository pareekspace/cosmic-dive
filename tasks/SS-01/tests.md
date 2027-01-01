# SS-01 — independent regression verdict: PASS

2026-12-30. Checked all 290 entries in [candidate.txt](candidate.txt), SHA-256
`810b89f53bd7634e88fc207a21f2da0cebe5cfe4605eb7761a19a1be1beee01b`.
No failed assertions. Browser tools were not accessible in the tester thread;
the orchestrator executed the three fresh pages below. I checked their outputs
against source assertions and independently checked cached measurements and interpolation.
No new acquisition, compilation or physical-device test. See orchestrator's visual record
for actual appearance and navigation; simulated picks do not prove touch behavior.

## Browser checks

Serve `public/` as in [AGENTS.md](../../AGENTS.md#run-and-test), open each page
with cache disabled and wait for the final report.

- [verify-sky.html](../../public/verify-sky.html) → [output](sky.txt): 100,000 rows,
  max component difference 7.81597e-14 pc (<1e-9); eight populated views including
  translated eye, 165,453 cumulative visible projections, zero misses and no GL
  error at checks. 3×3 lit-pixel test, not uniqueness.
- [verify-playback.html](../../public/verify-playback.html) → [output](playback.txt):
  Mars, Phobos and Deimos PASS. [Harness](../../public/verify-playback.js)
  exercises real host/WASM/WebGL2 with controlled 960×640 iframe and synthetic events.
  Position rejects −1, 86401, Infinity and NaN; slider clamps. Checked XYZ picks
  at +0/6/12/18/24 h, arc and visible ring alignment, moving picks, tracked focus,
  names/IDs, pause/resume, stop/replay, scrub and GL 0.
- [verify-mars.html](../../public/verify-mars.html) → [output](mars.txt):
  each body 145 knots (<5e-8 km max), 144 withheld midpoints (<20 m).
- [verify-sun.html](../../public/verify-sun.html) → [prior output](sun.txt):
  reused, not rerun or independently revision-stamped. 432 withheld + 49 shared
  times per body; shared maxima below 0.001 m. Same Horizons solutions; not physical uncertainty.

All errors below are 3D metres; order is maximum / RMS where both available.
Geometric ICRF, 2026-12-29 00:00 → 2026-12-30 00:00 TDB. Mars relative to Sun;
moons relative to Mars except final column (all relative to Sun).

| Body | Browser midpoint max | Independent midpoint max / RMS | Prior direct withheld max / RMS |
|---|---:|---:|---:|
| Mars | 0.000122878 | 0.000126441 / 0.000058323 | 0.000149755 / 0.000063123 |
| Phobos | 9.646900 | 9.646894 / 8.619112 | 9.640984 / 5.791525 |
| Deimos | 0.087401 | 0.087394 / 0.087233 | 0.087456 / 0.058617 |

## Independent reproduction

From project root, with local cache present, run `ruby --disable-gems -rjson -rdigest`
with this script on stdin. Independent checks use the Hermite midpoint identity
in native center coordinates, not runtime composition; operation ordering and
subtracting moving Mars in the browser explain small last-digit differences.

```ruby
File.foreach("tasks/SS-01/candidate.txt") do |line|
  file, sum = line.match(/^SHA256\((.*)\)= (.*)$/).captures
  abort file unless Digest::SHA256.file(file).hexdigest == sum
end
grid = JSON.parse(File.read("public/mars.json"))
ref = JSON.parse(File.read("public/check-sun.json"))
[grid["planet"], *grid["tracks"], *ref["references"]].each do |t|
  direct = t.key?("xyz")
  id = t["id"]
  suffix = direct ? "-sun-check" : (id == 499 ? "-day" : "")
  raw = File.binread("cache/jpl/#{id}#{suffix}.json")
  abort unless Digest::SHA256.hexdigest(raw) == t["sha256"]
  rows = JSON.parse(raw)["result"].split("$$SOE")[1].split("$$EOE")[0].strip.lines
  n = direct ? 480 : 288
  abort unless rows.length == n+1
  rows.each_with_index do |line,i|
    f = line.split(",")
    expected = direct ? t["xyz"][i] : t[i.even? ? "states" : "checks"][i/2]
    abort unless (f[0].to_f-2461403.5-i.to_f/n).abs < 1e-9
    abort unless f[2,direct ? 3 : 6].map { |x| Float(x) } == expected
  end
  next if direct
  errors = t["checks"].each_with_index.map do |r,j|
    a,b = t["states"][j,2]
    1000*Math.sqrt((0..2).sum { |k|
      ((a[k]+b[k])/2.0 + grid["step"]*(a[k+3]-b[k+3])/8.0 - r[k])**2
    })
  end
  p [id,errors.size,errors.max,Math.sqrt(errors.sum { |e| e*e }/errors.size)]
end
```

All six raw SHA-256 values and all 289 state/check rows and 481 direct XYZ rows
per body matched the published files, including endpoint times.
