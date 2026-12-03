<div align="center">

<img src="docs/banner.png" alt="Geo-France" width="600">

### Interactive Geological Map of France

[![Live Demo](https://img.shields.io/badge/demo-geo--france.kushie.dev-blue?style=flat-square)](https://geo-france.kushie.dev)
[![Version](https://img.shields.io/github/v/release/kushiemoon-dev/geo-france?style=flat-square&color=green)](https://github.com/kushiemoon-dev/geo-france/releases)
[![License](https://img.shields.io/github/license/kushiemoon-dev/geo-france?style=flat-square&color=gray)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9+-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![MapLibre](https://img.shields.io/badge/MapLibre_GL-6.x-396CB2?style=flat-square&logo=maplibre&logoColor=white)](https://maplibre.org)

</div>

---

## Overview

Interactive geological map of metropolitan France: 14 regions, ~1 million geological entities from the **BD Charm-50** dataset published by BRGM, rendered client-side with MapLibre GL JS and served from regional PMTiles archives. No tile server required.

---

## Screenshots

<div align="center">
<img src="docs/screenshots/overview.png" alt="Full France geological map with color-coded formations" width="800">
<br><br>
<img src="docs/screenshots/formation-detail.png" alt="Formation sheet in the drawer with stratigraphy and photo" width="800">
</div>

---

## Features

- **14 regions**: Search a region, a sheet, a town or a place (IGN) to navigate across metropolitan France
- **Geological formations**: ICS colors (International Chronostratigraphic Chart), from Precambrian to Quaternary
- **Tectonic structures**: Faults, folds, and dip points with degree values
- **Instrument panel**: Ages, rock types, dominant formations, dip and fault roses and the printed sheet, all computed on the current view; hover an age to isolate it on the map
- **Formation sheet**: Readable name, notation code, age and position in its period, lithology, minerals, and fossils (~110 detected terms)
- **Settings**: Printed or interactive background, layer groups, sheet grid, dark and light themes
- **Geological notices**: 1059 BRGM notice PDFs, each attached to every region its 1:50,000 sheet overlaps
- **Local mode**: 1:50,000 WMS raster overlay from BRGM with formation identification via BD Charm-50 vectors
- **Installable PWA**: offline-capable via `vite-plugin-pwa`
- **Error tracking**: Sentry, client-side

---

## Data

**BD Charm-50**: Geological map of France at 1:50,000 published by [BRGM](https://www.brgm.fr/).

| | |
|---|---|
| **Coverage** | 14 metropolitan regions (excluding overseas territories) |
| **Source** | [data.cquest.org/brgm/bd_charm_50](https://data.cquest.org/brgm/bd_charm_50/2019/) |
| **Projection** | EPSG:2154 (Lambert 93) → EPSG:4326 (WGS84) |
| **Layers** | Formations (S_FGEOL), Boundaries (L_FGEOL), Structures (L_STRUCT, P_STRUCT), Overlays (S_SURCH) |
| **Size** | ~838 MB (14 PMTiles files, stored via Git LFS) |

---

## Stack

| Component | Role |
|-----------|------|
| [Vite](https://vitejs.dev/) + TypeScript | Build & dev server |
| [MapLibre GL JS](https://maplibre.org/) | Vector map rendering |
| [PMTiles](https://protomaps.com/docs/pmtiles) | Single-file tile archive |
| [OpenStreetMap](https://www.openstreetmap.org/) | Basemap |
| [Tippecanoe](https://github.com/felt/tippecanoe) | GeoJSON → vector tiles conversion |
| [GDAL](https://gdal.org/) | Shapefile reprojection & merging |
| [Vitest](https://vitest.dev/) | Test runner |
| [Sentry](https://sentry.io/) | Client-side error tracking |

---

## Quick start

```bash
git clone https://github.com/kushiemoon-dev/geo-france.git
cd geo-france
pnpm install
pnpm dev
```

Server starts at `http://localhost:5173`. PMTiles files (~838 MB) are downloaded automatically via Git LFS.

### Production build

```bash
pnpm build
```

Static files in `dist/` can be served by any web server. A static server with byte-range support is recommended for PMTiles files.

PMTiles are served with a 30-day `immutable` cache header (see `public/.htaccess`), busted by a `?v=<package version>` query param on the PMTiles URL (`src/map/region-manager.ts`). Deploy order matters: upload regenerated `public/data/*.pmtiles` before the new `dist/` build. If the JS ships first, visitors who load it before the tiles land get the new `?v=` URL pointing at files that aren't there yet; if the tiles ship after a version bump that already went out, some visitors keep the old cached tiles under the new URL for the rest of the 30 days. Always pair a tile regeneration with a version bump in `package.json`, even if no other code changed.

---

## Data pipeline

Scripts in `scripts/` handle the full per-region conversion, plus enrichment and auditing of secondary datasets:

1. `scripts/regions.sh`: Region-to-department mapping
2. `scripts/convert.sh`: Single region conversion (download, reprojection, merge, PMTiles)
3. `scripts/convert-all.sh`: Runs conversion for all 14 regions

**Requirements:** `gdal`, `tippecanoe`, `curl`, `unzip`

```bash
cd scripts && bash convert-all.sh
```

**Enrichment & audits** (separate from the core tile pipeline):

- `fetch-fossil-enrichment.mjs` / `audit-fossils.mjs`: fossil term detection data
- `fetch-rock-images.mjs` / `validate-rock-images.mjs` / `audit-rock-images.mjs`: rock sample images
- `build-notices.mjs`: regenerates `src/config/notices.generated.json` (loaded by `src/config/notices.ts`) with `pnpm data:notices`; modes `--fetch-catalogue` and `--compute-fractions`; catalogue of 1059 sheets

---

## Credits

- [BRGM](https://www.brgm.fr/): Geological data (BD Charm-50)
- [International Commission on Stratigraphy](https://stratigraphy.org/): Chronostratigraphic chart & ICS colors
- [data.cquest.org](https://data.cquest.org/): Open mirror of French public data
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright): Basemap

---

<div align="center">

**MIT License** · [Demo](https://geo-france.kushie.dev)

</div>
