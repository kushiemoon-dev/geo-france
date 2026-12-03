import * as maplibregl from 'maplibre-gl'
import { SHEETS, type Sheet } from '../config/notices.ts'
import { store } from '../core/state.ts'
import { findSheetAtPoint } from '../utils/sheet-at-point.ts'
import type { Place } from '../utils/place-search.ts'
import { loadRegion } from './region-manager.ts'

/** Loads the first region of a sheet unless the France view or one of its regions is active. */
async function ensureRegionFor(map: maplibregl.Map, regions: readonly string[]): Promise<void> {
  const active = store.getState().regionId
  if (active === 'france' || regions.includes(active) || regions.length === 0) return
  await loadRegion(map, regions[0]!)
}

export async function goToSheet(map: maplibregl.Map, sheet: Sheet): Promise<void> {
  await ensureRegionFor(map, sheet.regions)
  map.fitBounds(
    [
      [sheet.bbox[0], sheet.bbox[1]],
      [sheet.bbox[2], sheet.bbox[3]],
    ],
    { padding: 24, duration: 1200 }
  )
}

let marker: maplibregl.Marker | null = null

export async function goToPlace(map: maplibregl.Map, place: Place): Promise<void> {
  const sheet = findSheetAtPoint(SHEETS, place.lng, place.lat)
  if (sheet) await ensureRegionFor(map, sheet.regions)
  marker?.remove()
  const element = document.createElement('div')
  element.className = 'repere'
  marker = new maplibregl.Marker({ element }).setLngLat([place.lng, place.lat]).addTo(map)
  map.flyTo({ center: [place.lng, place.lat], zoom: 12, duration: 1600 })
}
