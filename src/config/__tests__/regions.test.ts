import { describe, it, expect } from 'vitest'
import {
  REGIONS,
  DATA_REGIONS,
  RASTER_NOTICE,
  getRegion,
  isRasterRegion,
  rasterNoticeText,
  zoomRangeForScales,
} from '../regions.ts'

const OVERSEAS = ['guadeloupe', 'martinique', 'guyane', 'reunion', 'mayotte']

describe('overseas regions', () => {
  it.each(OVERSEAS)('%s is configured as a raster region', (id) => {
    const region = getRegion(id)
    expect(region?.wms?.layers).toBeTruthy()
    expect(isRasterRegion(id)).toBe(true)
  })

  it('keeps the 13 vector regions as the only data regions', () => {
    expect(DATA_REGIONS).toHaveLength(13)
    for (const id of OVERSEAS) {
      expect(DATA_REGIONS.some((r) => r.id === id)).toBe(false)
    }
    expect(DATA_REGIONS.some((r) => r.id === 'france')).toBe(false)
  })

  it.each(OVERSEAS)('%s has valid bounds, a centre inside them and a usable zoom', (id) => {
    const region = getRegion(id)!
    const [[west, south], [east, north]] = region.bounds as [[number, number], [number, number]]
    const [lng, lat] = region.center as [number, number]
    expect(west).toBeLessThan(east)
    expect(south).toBeLessThan(north)
    expect(lng).toBeGreaterThan(west)
    expect(lng).toBeLessThan(east)
    expect(lat).toBeGreaterThan(south)
    expect(lat).toBeLessThan(north)
    expect(region.zoom).toBeGreaterThanOrEqual(region.wms!.minzoom - 1)
  })

  it('uses the verified BRGM layer names', () => {
    expect(getRegion('martinique')?.wms?.layers).toBe('GEOL_MART')
    expect(getRegion('guadeloupe')?.wms?.layers).toBe('GEOL_GUAD_ANNE')
    expect(getRegion('guyane')?.wms?.layers).toBe('GEOL_GUYTest')
    expect(getRegion('reunion')?.wms?.layers).toBe('GEOL_REU_100K,GEOL_REU_50K')
    expect(getRegion('mayotte')?.wms?.layers).toBe('GEOL_MYT_30K')
  })

  it('flags the Guyane map scale', () => {
    expect(getRegion('guyane')?.wms?.scaleNote).toContain('1/500 000')
  })

  it('derives tile zoom ranges from the server scales', () => {
    expect(zoomRangeForScales(9000, 251000)).toEqual({ minzoom: 11, maxzoom: 14 })
    expect(getRegion('martinique')?.wms?.minzoom).toBe(11)
    expect(getRegion('reunion')?.wms?.minzoom).toBe(10)
    expect(getRegion('mayotte')?.wms?.minzoom).toBe(12)
    expect(getRegion('guyane')?.wms).toMatchObject({ minzoom: 9, maxzoom: 11 })
  })
})

describe('isRasterRegion', () => {
  it('is false for metropolitan, france and unknown ids', () => {
    expect(isRasterRegion('bretagne')).toBe(false)
    expect(isRasterRegion('france')).toBe(false)
    expect(isRasterRegion('nope')).toBe(false)
  })

  it('exposes the notice text', () => {
    expect(RASTER_NOTICE).toBe('Carte BRGM en image, formations non interrogeables')
    expect(REGIONS.length).toBe(1 + 13 + 5)
  })
})

describe('rasterNoticeText', () => {
  it('is the bare notice, plus the scale note when the territory has one', () => {
    expect(rasterNoticeText('martinique')).toBe(RASTER_NOTICE)
    expect(rasterNoticeText('guyane')).toBe(`${RASTER_NOTICE}. Échelle 1/500 000`)
  })
})
