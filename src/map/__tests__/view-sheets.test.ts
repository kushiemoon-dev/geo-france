import { describe, it, expect, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { store } from '../../core/state.ts'
import { SHEET_MIN_ZOOM, sheetAtCenter, sheetsInView } from '../view-sheets.ts'

function makeMap(lng: number, lat: number, zoom: number, half = 0.3) {
  return {
    getCenter: () => ({ lng, lat }),
    getZoom: () => zoom,
    getBounds: () => ({
      getWest: () => lng - half,
      getSouth: () => lat - half,
      getEast: () => lng + half,
      getNorth: () => lat + half,
    }),
  } as unknown as maplibregl.Map
}

describe('sheetAtCenter', () => {
  beforeEach(() => store.setState({ regionId: 'bretagne' }))

  it('finds the printed sheet under the centre once zoomed in enough', () => {
    expect(SHEET_MIN_ZOOM).toBe(9.6)
    expect(sheetAtCenter(makeMap(-3.5616, 48.2686, 12))?.sheet).toBe('0277')
    expect(sheetAtCenter(makeMap(-3.5616, 48.2686, 9.6))?.sheet).toBe('0277')
  })

  it('returns null when zoomed out', () => {
    expect(sheetAtCenter(makeMap(-3.5616, 48.2686, 9.5))).toBeNull()
  })

  it('returns null on a raster territory', () => {
    store.setState({ regionId: 'martinique' })
    expect(sheetAtCenter(makeMap(-3.5616, 48.2686, 12))).toBeNull()
  })

  it('returns null outside the catalogue', () => {
    expect(sheetAtCenter(makeMap(0, 0, 12))).toBeNull()
  })
})

describe('sheetsInView', () => {
  it('lists the sheets of the active region that intersect the view, sorted by number', () => {
    store.setState({ regionId: 'bretagne' })
    const sheets = sheetsInView(makeMap(-3.5616, 48.2686, 10))
    expect(sheets.length).toBeGreaterThan(1)
    expect(sheets.every((s) => s.regions.includes('bretagne'))).toBe(true)
    expect(sheets.map((s) => s.sheet)).toEqual([...sheets.map((s) => s.sheet)].sort())
    expect(sheets.some((s) => s.sheet === '0277')).toBe(true)
  })

  it('lists sheets of every region in the France view', () => {
    store.setState({ regionId: 'france' })
    const sheets = sheetsInView(makeMap(2.2, 46.6, 6, 3))
    const regions = new Set(sheets.flatMap((s) => s.regions))
    expect(regions.size).toBeGreaterThan(1)
  })

  it('lists nothing on a raster territory', () => {
    store.setState({ regionId: 'reunion' })
    expect(sheetsInView(makeMap(55.5, -21.1, 10))).toEqual([])
  })
})
