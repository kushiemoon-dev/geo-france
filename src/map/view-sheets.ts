import type * as maplibregl from 'maplibre-gl'
import { SHEETS, type Sheet } from '../config/notices.ts'
import { isRasterRegion } from '../config/regions.ts'
import { store } from '../core/state.ts'
import { findSheetAtPoint } from '../utils/sheet-at-point.ts'
import { filterSheetsInView } from '../utils/sheets-in-view.ts'

/** Below this zoom the map shows many sheets: none is "the" sheet of the view. */
export const SHEET_MIN_ZOOM = 9.6

/** The printed sheet under the centre of the map, when zoomed in on a region. */
export function sheetAtCenter(map: maplibregl.Map): Sheet | null {
  if (isRasterRegion(store.getState().regionId) || map.getZoom() < SHEET_MIN_ZOOM) return null
  const c = map.getCenter()
  return findSheetAtPoint(SHEETS, c.lng, c.lat)
}

/** Sheets in view: every region in the France view, otherwise those of the active region. */
export function sheetsInView(map: maplibregl.Map): Sheet[] {
  const { regionId } = store.getState()
  if (isRasterRegion(regionId)) return []
  const b = map.getBounds()
  const only = regionId === 'france' ? undefined : regionId
  return filterSheetsInView(SHEETS, [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], only)
}
