#!/usr/bin/env bash
set -euo pipefail

# BD Charm-50 data pipeline: Download, convert, merge, generate PMTiles
# Usage: ./convert.sh [region-slug]
# Example: ./convert.sh normandie
#          ./convert.sh bretagne
# Env: ONLY_LAYERS="S_FGEOL" restricts the layers; SKIP_TILES=1 stops before PMTiles.
#      Use ONLY_LAYERS together with SKIP_TILES=1: alone it rebuilds a one-layer PMTiles.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
OUTPUT_DIR="$PROJECT_DIR/public/data"

source "$SCRIPT_DIR/regions.sh"

BASE_URL="https://data.cquest.org/brgm/bd_charm_50/2019"
LAYERS=(${ONLY_LAYERS:-S_FGEOL L_FGEOL L_STRUCT P_STRUCT S_SURCH})

REGION="${1:-normandie}"

if [ -z "${REGION_DEPTS[$REGION]+x}" ]; then
  echo "Unknown region: $REGION"
  echo "Available regions:"
  printf '  %s\n' "${ALL_REGIONS[@]}"
  exit 1
fi

read -ra DEPARTMENTS <<< "${REGION_DEPTS[$REGION]}"
WORK_DIR="$PROJECT_DIR/data-work/$REGION"

mkdir -p "$WORK_DIR" "$OUTPUT_DIR"

echo "=== Region: ${REGION_NAMES[$REGION]} (${#DEPARTMENTS[@]} departments) ==="
echo "    Departments: ${DEPARTMENTS[*]}"

# ---- Step 1: Download ----
echo "=== Step 1: Downloading BD Charm-50 departments ==="
for dept in "${DEPARTMENTS[@]}"; do
  # Check if this dept is in a combined ZIP
  if [ -n "${COMBINED_ZIPS[$dept]+x}" ]; then
    zip_name="${COMBINED_ZIPS[$dept]}"
  else
    zip_name="GEO050K_HARM_${dept}"
  fi
  zip_file="$WORK_DIR/${zip_name}.zip"
  if [ -f "$zip_file" ]; then
    echo "  [skip] $zip_file already exists"
  else
    echo "  [download] Department $dept ($zip_name)..."
    wget -q --show-progress -O "$zip_file" "$BASE_URL/${zip_name}.zip" || {
      echo "  [warn] Failed to download department $dept — skipping"
      rm -f "$zip_file"
      continue
    }
  fi
done

# ---- Step 2: Extract ----
echo "=== Step 2: Extracting shapefiles ==="
for dept in "${DEPARTMENTS[@]}"; do
  if [ -n "${COMBINED_ZIPS[$dept]+x}" ]; then
    zip_name="${COMBINED_ZIPS[$dept]}"
    dept_dir="$WORK_DIR/dept_${zip_name}"
  else
    zip_name="GEO050K_HARM_${dept}"
    dept_dir="$WORK_DIR/dept_${dept}"
  fi
  zip_file="$WORK_DIR/${zip_name}.zip"
  if [ ! -f "$zip_file" ]; then
    echo "  [skip] No ZIP for department $dept"
    continue
  fi
  if [ -d "$dept_dir" ]; then
    echo "  [skip] $dept_dir already extracted"
  else
    echo "  [extract] Department $dept ($zip_name)..."
    mkdir -p "$dept_dir"
    unzip -qo "$zip_file" -d "$dept_dir"
  fi
done

# ---- Step 3: Convert to GeoJSON (EPSG:2154 -> EPSG:4326) ----
echo "=== Step 3: Converting shapefiles to GeoJSON ==="
for layer in "${LAYERS[@]}"; do
  for dept in "${DEPARTMENTS[@]}"; do
    geojson_out="$WORK_DIR/${layer}_${dept}.geojson"
    if [ -f "$geojson_out" ]; then
      echo "  [skip] $geojson_out exists"
      continue
    fi

    if [ -n "${COMBINED_ZIPS[$dept]+x}" ]; then
      dept_dir="$WORK_DIR/dept_${COMBINED_ZIPS[$dept]}"
    else
      dept_dir="$WORK_DIR/dept_${dept}"
    fi
    if [ ! -d "$dept_dir" ]; then
      continue
    fi

    shp_file=$(find "$dept_dir" -name "*${dept}*${layer}*.shp" -print -quit 2>/dev/null || true)
    # Fallback for single-dept ZIPs where filename omits the dept code
    if [ -z "$shp_file" ]; then
      shp_file=$(find "$dept_dir" -name "*_${layer}_*.shp" -print -quit 2>/dev/null || true)
    fi
    if [ -z "$shp_file" ]; then
      echo "  [warn] No ${layer}.shp found for department $dept"
      continue
    fi

    echo "  [convert] ${layer} dept ${dept}..."
    ogr2ogr -f GeoJSON -t_srs EPSG:4326 -s_srs EPSG:2154 \
      "$geojson_out" "$shp_file" 2>/dev/null || {
        echo "  [error] Failed to convert ${layer} dept ${dept}"
        rm -f "$geojson_out"
      }
  done
done

# ---- Step 4: Merge departments per layer ----
echo "=== Step 4: Merging departments per layer ==="
for layer in "${LAYERS[@]}"; do
  merged="$WORK_DIR/${layer}_merged.geojson"
  if [ -f "$merged" ]; then
    echo "  [skip] $merged exists"
    continue
  fi

  inputs=()
  for dept in "${DEPARTMENTS[@]}"; do
    f="$WORK_DIR/${layer}_${dept}.geojson"
    if [ -f "$f" ]; then
      inputs+=("$f")
    fi
  done

  if [ ${#inputs[@]} -eq 0 ]; then
    echo "  [warn] No GeoJSON files found for layer $layer"
    continue
  fi

  echo "  [merge] ${layer} (${#inputs[@]} departments)..."

  tmp_gpkg="$WORK_DIR/${layer}_merged.gpkg"
  rm -f "$tmp_gpkg"
  for input in "${inputs[@]}"; do
    if [ ! -f "$tmp_gpkg" ]; then
      ogr2ogr -f GPKG -nln "$layer" "$tmp_gpkg" "$input"
    else
      ogr2ogr -f GPKG -append -nln "$layer" "$tmp_gpkg" "$input"
    fi
  done
  ogr2ogr -f GeoJSON "$merged" "$tmp_gpkg" "$layer"
  rm -f "$tmp_gpkg"

  # Clip to France border (avoid cross-border overflow on frontier maps)
  BORDER_FILE="$PROJECT_DIR/data/france-border.geojson"
  if command -v ogr2ogr &>/dev/null && [ -f "$BORDER_FILE" ]; then
    echo "  [clip] Clipping ${layer} to France border..."
    merged_clipped="$WORK_DIR/${layer}_merged_clipped.geojson"
    ogr2ogr -f GeoJSON "$merged_clipped" "$merged" \
      -clipsrc "$BORDER_FILE" \
      -nlt PROMOTE_TO_MULTI 2>/dev/null && mv "$merged_clipped" "$merged" || {
      echo "  [warn] Clip failed for ${layer} — using unclipped data"
      rm -f "$merged_clipped"
    }
  fi
done

# ---- Step 4b: Annotate S_FGEOL with AGE_UNIT and ROCK_TYPE ----
# Delete S_FGEOL_annotated.geojson to recompute it after a change of the rules.
FGEOL_MERGED="$WORK_DIR/S_FGEOL_merged.geojson"
FGEOL_ANNOTATED="$WORK_DIR/S_FGEOL_annotated.geojson"
if [ -f "$FGEOL_MERGED" ]; then
  echo "=== Step 4b: Annotating S_FGEOL (age unit, rock type) ==="
  if [ -f "$FGEOL_ANNOTATED" ]; then
    echo "  [skip] $FGEOL_ANNOTATED exists"
  else
    node "$SCRIPT_DIR/annotate-geology.mjs" "$FGEOL_MERGED" "$FGEOL_ANNOTATED"
  fi
fi

if [ "${SKIP_TILES:-}" = "1" ]; then
  echo "=== Skipping PMTiles (SKIP_TILES=1) ==="
  exit 0
fi

# ---- Step 5: Generate PMTiles ----
echo "=== Step 5: Generating PMTiles ==="
pmtiles_out="$OUTPUT_DIR/${REGION}.pmtiles"

tippecanoe_args=()
for layer in "${LAYERS[@]}"; do
  merged="$WORK_DIR/${layer}_merged.geojson"
  if [ "$layer" = "S_FGEOL" ] && [ -f "$FGEOL_ANNOTATED" ]; then
    merged="$FGEOL_ANNOTATED"
  fi
  if [ -f "$merged" ]; then
    tippecanoe_args+=("--named-layer=${layer}:${merged}")
  fi
done

if [ ${#tippecanoe_args[@]} -eq 0 ]; then
  echo "  [error] No merged GeoJSON files found!"
  exit 1
fi

echo "  [generate] ${REGION}.pmtiles..."
# --visvalingam: alternate simplification algorithm, keeps visually-significant
# points instead of a mechanical distance threshold — smoother contours at
# national/low zoom instead of the angular default (Douglas-Peucker).
# NOTE: --no-simplification-of-shared-nodes (the documented, non-deprecated
# replacement for --detect-shared-borders) crashes tippecanoe v2.79.0 with an
# out-of-bounds assertion on at least one region's real geometry (auvergne-
# rhone-alpes) — dropped. Shared-border consistency between adjacent regions
# is not addressed by this rebuild.
# --coalesce-densest-as-needed: merges excess dense features instead of
# dropping them, keeping full polygon coverage (no visual holes), which
# suits a geological map. Chosen over --drop-densest-as-needed after
# comparing both on ile-de-france (smallest region): coalesce came out
# slightly smaller (8,060,776 vs 8,074,808 bytes) with no visible quality
# loss.
# --drop-fraction-as-needed: tippecanoe's own suggested fallback for a tile
# coalesce-densest-as-needed still can't fit ("Try using
# --drop-fraction-as-needed or --drop-densest-as-needed."). Kept as a
# defensive no-cost addition; it did not change the outcome of the
# occitanie failure below (root cause was the byte budget, not a missing
# fallback strategy).
# --maximum-tile-bytes=2000000 (4x tippecanoe's 500000-byte default):
# direct MVT inspection found tippecanoe's default budget silently wiping
# out entire tiles instead of thinning them in the 4 largest/densest
# regions (auvergne-rhone-alpes, nouvelle-aquitaine, occitanie,
# provence-alpes-cote-dazur), e.g. a Normandie z8 tile going from 2900+
# features to 20, losing named formations b1G/b2G/j1-2M entirely. Worse,
# occitanie's tightest tile hard-fails tippecanoe (exit 100, "Can't
# increase feature gap threshold further") below 1,200,000-1,400,000
# bytes, corrupting the output file. Doubling the default to 1,000,000
# fixed Normandie but not the other 3 regions; 2,000,000 keeps every
# region's formation loss in the same range as tippecanoe's normal
# zoom-dependent simplification (no more near-total wipeouts). Tradeoff:
# the France view now transfers ~25.5 Mo instead of the ticket's 15 Mo
# target (still well under the 38.5 Mo pre-lot baseline), a deliberate
# choice of formation-level correctness over hitting that number exactly,
# confirmed with the user after testing 1,000,000 / 1,400,000 / 2,000,000.
tippecanoe \
  -zg \
  --projection=EPSG:4326 \
  --force \
  --coalesce-densest-as-needed \
  --drop-fraction-as-needed \
  --maximum-tile-bytes=2000000 \
  --visvalingam \
  -o "$pmtiles_out" \
  "${tippecanoe_args[@]}"

echo ""
echo "=== Done: $REGION ==="
echo "PMTiles output: $pmtiles_out"
pmtiles show "$pmtiles_out" 2>/dev/null || echo "(install pmtiles CLI to verify)"
echo "Total size: $(du -sh "$pmtiles_out" | cut -f1)"

# ---- Optional: Clean intermediate files ----
if [ "${CLEAN:-}" = "1" ]; then
  echo "  [clean] Removing intermediate files..."
  rm -rf "$WORK_DIR"
fi
