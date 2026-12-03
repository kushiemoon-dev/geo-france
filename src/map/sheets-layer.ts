import type * as maplibregl from 'maplibre-gl'
import { SHEETS } from '../config/notices.ts'
import { HIGHLIGHT_COLOR } from './styles.ts'

const SHEET_LAYERS = ['sheets-line', 'sheets-label', 'sheet-focus']

/** The 1/50 000 sheet grid: outlines, numbers and a focus outline for one sheet. */
export function addSheetsLayers(map: maplibregl.Map): void {
  map.addSource('sheets', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: SHEETS.map((s) => ({
        type: 'Feature',
        properties: { sheet: s.sheet, name: s.name },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [s.bbox[0], s.bbox[1]],
              [s.bbox[2], s.bbox[1]],
              [s.bbox[2], s.bbox[3]],
              [s.bbox[0], s.bbox[3]],
              [s.bbox[0], s.bbox[1]],
            ],
          ],
        },
      })),
    },
  })
  map.addLayer({
    id: 'sheets-line',
    type: 'line',
    source: 'sheets',
    minzoom: 7.5,
    paint: { 'line-color': '#17212B', 'line-width': 0.6, 'line-opacity': 0.35 },
  })
  map.addLayer({
    id: 'sheets-label',
    type: 'symbol',
    source: 'sheets',
    minzoom: 9,
    layout: {
      'text-field': ['get', 'sheet'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 11,
    },
    paint: {
      'text-color': HIGHLIGHT_COLOR,
      'text-halo-color': '#ffffff',
      'text-halo-width': 1.4,
      'text-opacity': 0.8,
    },
  })
  map.addLayer({
    id: 'sheet-focus',
    type: 'line',
    source: 'sheets',
    filter: ['==', ['get', 'sheet'], ''],
    paint: { 'line-color': '#17212B', 'line-width': 1.8 },
  })
}

/** Outlines one sheet (by number), or none. */
export function focusSheet(map: maplibregl.Map, sheet: string | null): void {
  map.setFilter('sheet-focus', ['==', ['get', 'sheet'], sheet ?? ''])
}

export function setSheetsVisible(map: maplibregl.Map, on: boolean): void {
  for (const id of SHEET_LAYERS) {
    map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none')
  }
}
