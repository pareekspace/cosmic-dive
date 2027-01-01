# Gaia DR4 · all-sky sample

[Explorer](http://127.0.0.1:8765/) → Layers → Gaia DR4 ·
[3D atlas](http://127.0.0.1:8765/gaia.html) ·
[Before/after maps](http://127.0.0.1:8765/coverage.html) ·
[Run projection checks](http://127.0.0.1:8765/verify-sky.html).

## Diagnosis

The [original query](acquisition/sample.adql) took the first 100,000 qualifying
records without ordering. It did not sample the whole sky. Both the source
IDs and measured directions showed patches **before rendering**. Archived
[ESA response](cache/gaia-dr4.csv) and [job record](cache/provenance.json)
remain unchanged. That sample is no longer used by either viewer.

| Check | Before | After |
|---|---:|---:|
| Unique DR4 sources | 100,000 | 100,000 |
| Order-3 HEALPix cells occupied | 17 / 768 | 768 / 768 |
| Independent equal-area bins occupied | 20 / 384 | 384 / 384 |
| Declination span | +35.77° to +78.24° | −89.48° to +89.64° |
| North / south | 100,000 / 0 | 49,829 / 50,171 |
| Minimum / median / maximum per HEALPix cell | 0 / 0 / 18,772 | 87 / 130 / 228 |

[Coverage audit](acquisition/coverage_check.py) uses the nested level-12 key in
[Gaia's source identifier](https://gea.esac.esa.int/archive/documentation/GDR4/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html):
shift an integer ID right by 35 + 2×(12−3) bits. The key approximates position;
it is **not** used to place stars. The independent grid uses 24 equal RA
intervals × 16 equal intervals in sin(dec) from measured coordinates. The
[map data](public/dr4/coverage.json) also includes a finer 144 × 72 histogram.

## Replacement selection and provenance

[Gaia@AIP DR4](https://doi.org/10.17876/gaia/dr.4/1), table
`gaiadr4.gaia_source`, via [14 cached Parquet responses](cache/allsky/).
[Metadata](public/dr4/provenance.json) contains each job URL, query, UTC
completion, row count and SHA-256, plus exact local selection SQL and the
[merged sample](cache/allsky/gaia-dr4.csv) hash. AIP lists CC BY-NC 3.0 IGO;
check reuse terms before redistribution or commercial use.

**The distance selection changed.** Archive timeouts prevented a complete
random-index scan at the original 2 mas limit. Use measured parallax ≥12 mas
(naive distance ≤83.33 pc instead of 500 pc). No angular restriction. Each
[ADQL](acquisition/allsky.adql) partition is lower-inclusive, upper-exclusive
with no TOP and an open final interval. Keep positive parallax error, parallax
S/N ≥20, RUWE <1.4, ≥12 visibility periods, both unreliable flags false,
G flux S/N ≥20, BP/RP flux S/N ≥10 and non-null G, BP, RP and BP−RP.

130,324 distinct candidates passed. For each order-3 cell allocate its
proportion of 100,000 using largest remainders, breaking ties by cell number.
Choose the lowest catalog random indices within each cell, then source ID as
tie-breaker. This is not equal counts per cell. No positional jitter, mirroring,
synthetic stars, interpolated catalog rows or extra stars in empty bins.
All-sky coverage does not imply completeness or absence of selection effects.
31,116 missing radial velocities remain unreported. The 41 queried columns
include errors, fluxes, solution/origin fields, flags and three correlations;
not a full covariance matrix. IDs stay integer or text, never stored as doubles.

## Coordinates and validation

The shared [Blood transform](science/coordinates.blood) uses barycentric ICRS
at J2017.5, r = 1000/parallax(mas) pc and XYZ =
r(cos δ cos α, cos δ sin α, sin δ). No bias correction, motion propagation,
extinction correction or uncertainty propagation. Both viewers use 3D
positions. The explorer subtracts the camera position before normalizing
the sightline, so translation changes the view. The separate atlas's [GPU and picker](atlas/backend.blood) now orbit the origin from
250 pc with the same focal scale (936 pixels at default zoom), removing the
previous +250 pc vertical target. G and BP−RP provide illustrative compressed
brightness and color, not calibrated RGB. Picking is by screen proximity.

[Browser check](public/verify-sky.js): all 100,000 WASM coordinates agreed with
independent JS trigonometry to within 7.82×10⁻¹⁴ pc per component. The real
WebGL2 renderer was read back at 1024×768. At 0.3× zoom in four equatorial
directions and near both poles, visible interior counts were 25,748, 25,874,
25,559, 26,615, 25,934 and 26,387. At 2× toward RA 315°, Dec +53°: 1,985.
An eighth view from (3, −7, 4) pc checked 7,351 visible sources.
Zero expected visible centers lacked a lit pixel within one pixel per axis.
This checks alignment, not one-to-one pixel separation; points can overlap.
Wide perspective still stretches the field near screen edges.

## Reproduce

Serve [public](public/) as described in [the explorer guide](EXPLORER.md).
To rebuild, use Python with DuckDB 1.4.5 and the existing Blood toolchain:
```sh
export PYTHONPATH=.sky-tools
# On a fresh machine: python3 -m pip install --target .sky-tools duckdb==1.4.5
python3 acquisition/allsky.py
python3 acquisition/prepare.py
python3 acquisition/coverage_check.py
python3 acquisition/check_sample.py
# Needs .blood-web as well: see AGENTS.md, Run and test.
export PATH="$PWD/.toolchain/bin:/opt/homebrew/opt/llvm/bin:/opt/homebrew/bin:$PATH"
blood test science/
blood test atlas/
blood build atlas.root -o public/atlas.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3
```
The [batch retriever](acquisition/slices.py) reuses completed jobs and files.
`cache/allsky/` and `cache/gaia-dr4.csv` are kept on the author's Mac and are not in
the repository. In a fresh copy the links to them do not work, `allsky.py` must
download the partitions again, and a new archive reply may differ.
The comparison requires the archived original CSV. [Integrity checks](acquisition/check_sample.py)
compare the published geometry, photometry and ID joins against the original
Parquet inputs. Do not mix different generations of browser chunks.

## Attribution

Data: ESA/Gaia/DPAC. Gaia is an ESA mission; national institutions, particularly
those participating in the Gaia Multilateral Agreement, funded DPAC processing.
For publications use the prescribed acknowledgement and LaTeX in the
[DR4 credit and citation instructions](https://gea.esac.esa.int/archive/documentation/GDR4/Miscellaneous/sec_credit_and_citation_instructions/).
Cite **both** Gaia Collaboration et al. (2016), *The Gaia mission*, and Gaia
Collaboration et al. (2026), *Gaia Data Release 4: content and properties*,
plus relevant processing, validation and performance papers as specified there.
See [ESA's DR4 credits, acknowledgements and dataset DOI links](https://www.cosmos.esa.int/web/gaia-users/credits).
Retain the release, table, query, processing description and ESA/Gaia/DPAC
credit with derived visualizations. The software adapter license does not
license the Gaia catalog.
