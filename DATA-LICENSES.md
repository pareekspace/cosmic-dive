# Data and third-party terms

Cosmic Dive's own code is under the [MIT licence](LICENSE). That licence does not
cover the material below, which keeps its own terms.

| Material | Location | Terms and credit |
|---|---|---|
| Gaia DR4 sample | `public/dr4/` | ESA/Gaia/DPAC via [Gaia@AIP](https://doi.org/10.17876/gaia/dr.4/1), [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/): **non-commercial**. Selected and reformatted; see [GAIA.md](GAIA.md). |
| Planet, Moon, ring and Milky Way maps | `public/maps/`, except `neutral.png` | [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized, reprojected and shaded at runtime; see [EXPLORER.md](EXPLORER.md#imagery-credits). |
| Ephemerides, orientation and check tables | `cache/jpl/`, `public/ephemeris/`, JSON files in `public/`, except `check-landmarks.json` | Credit NASA/JPL Horizons and NAIF. Values in `public/` are derived. The [service policy](https://ssd-api.jpl.nasa.gov/doc/) states no data licence; recheck before publication. |
| Landmark check | `public/check-landmarks.json` | Outlines and small brightness pictures taken from the Solar System Scope maps: same credit and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Published positions: [USGS Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/). |
| Star names | four names in `public/explorer.js` | Identified with [SIMBAD](https://simbad.cds.unistra.fr/), CDS, Strasbourg. Recheck the requested acknowledgement before publication. |
| blood-web adapters | `public/` | MIT, Copyright (c) 2026 Anomaly; see [licence](public/LICENSE-blood-web). |

`public/maps/neutral.png`, a flat gray, is Cosmic Dive's own, made by [satellites.py](acquisition/satellites.py).

This summary is not legal advice. The linked terms prevail.
