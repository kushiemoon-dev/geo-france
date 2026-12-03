import { describe, it, expect, vi } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { SHEETS } from '../../config/notices.ts'
import { addSheetsLayers, focusSheet, setSheetsVisible } from '../sheets-layer.ts'

function makeMap() {
  return {
    addSource: vi.fn(),
    addLayer: vi.fn(),
    setFilter: vi.fn(),
    setLayoutProperty: vi.fn(),
    getLayer: vi.fn(() => ({})),
  }
}

describe('addSheetsLayers', () => {
  it('adds one rectangle per sheet as a GeoJSON source', () => {
    const map = makeMap()
    addSheetsLayers(map as unknown as maplibregl.Map)
    const [id, source] = map.addSource.mock.calls[0]!
    expect(id).toBe('sheets')
    expect(source.type).toBe('geojson')
    expect(source.data.features).toHaveLength(SHEETS.length)
    const first = source.data.features[0]
    expect(first.properties).toEqual({ sheet: SHEETS[0]!.sheet, name: SHEETS[0]!.name })
    expect(first.geometry.coordinates[0]).toHaveLength(5)
  })

  it('adds the outline, label and focus layers in that order', () => {
    const map = makeMap()
    addSheetsLayers(map as unknown as maplibregl.Map)
    const layers = map.addLayer.mock.calls.map(([l]) => l)
    expect(layers.map((l) => l.id)).toEqual(['sheets-line', 'sheets-label', 'sheet-focus'])
    expect(layers[0].minzoom).toBe(7.5)
    expect(layers[1].minzoom).toBe(9)
    expect(layers[1].layout['text-font']).toEqual(['Noto Sans Regular'])
    expect(layers[2].filter).toEqual(['==', ['get', 'sheet'], ''])
  })
})

describe('focusSheet', () => {
  it('filters the focus layer on a sheet number, or on nothing', () => {
    const map = makeMap()
    focusSheet(map as unknown as maplibregl.Map, '0277')
    expect(map.setFilter).toHaveBeenLastCalledWith('sheet-focus', ['==', ['get', 'sheet'], '0277'])
    focusSheet(map as unknown as maplibregl.Map, null)
    expect(map.setFilter).toHaveBeenLastCalledWith('sheet-focus', ['==', ['get', 'sheet'], ''])
  })
})

describe('setSheetsVisible', () => {
  it('shows or hides the three layers', () => {
    const map = makeMap()
    setSheetsVisible(map as unknown as maplibregl.Map, false)
    expect(map.setLayoutProperty.mock.calls.map((c) => [c[0], c[2]])).toEqual([
      ['sheets-line', 'none'],
      ['sheets-label', 'none'],
      ['sheet-focus', 'none'],
    ])
    setSheetsVisible(map as unknown as maplibregl.Map, true)
    expect(map.setLayoutProperty).toHaveBeenLastCalledWith('sheet-focus', 'visibility', 'visible')
  })
})
