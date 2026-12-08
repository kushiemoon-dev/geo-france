import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import {
  createLayersForRegion,
  getRegionLayerIds,
  faultsMajorLayer,
  faultsMinorLayer,
  surchargeLayer,
  FILL_OPACITY,
  STRUCT_DETAIL_MIN_ZOOM,
} from '../styles.ts'
import type { LayerSpecification } from 'maplibre-gl'

describe('faultsMajorLayer', () => {
  it('a le filtre CODE = 1', () => {
    expect((faultsMajorLayer as Record<string, unknown>).filter).toEqual(['==', ['get', 'CODE'], 1])
  })

  it("n'a pas de minzoom", () => {
    expect((faultsMajorLayer as Record<string, unknown>).minzoom).toBeUndefined()
  })
})

describe('faultsMinorLayer', () => {
  it('a le filtre CODE = 2', () => {
    expect((faultsMinorLayer as Record<string, unknown>).filter).toEqual(['==', ['get', 'CODE'], 2])
  })

  it('a minzoom: 8', () => {
    expect(STRUCT_DETAIL_MIN_ZOOM).toBe(8)
    expect((faultsMinorLayer as Record<string, unknown>).minzoom).toBe(STRUCT_DETAIL_MIN_ZOOM)
  })
})

describe('surchargeLayer', () => {
  it('a minzoom: 7', () => {
    expect((surchargeLayer as Record<string, unknown>).minzoom).toBe(7)
  })
})

describe('createLayersForRegion', () => {
  it('génère faults-major__bretagne avec filter CODE = 1', () => {
    const layers = createLayersForRegion('bretagne')
    const major = layers.find((l) => l.id === 'faults-major__bretagne')
    expect(major).toBeDefined()
    expect((major as Record<string, unknown>).filter).toEqual(['==', ['get', 'CODE'], 1])
  })

  it('génère faults-minor__bretagne avec minzoom 8', () => {
    const layers = createLayersForRegion('bretagne')
    const minor = layers.find((l) => l.id === 'faults-minor__bretagne')
    expect(minor).toBeDefined()
    expect((minor as Record<string, unknown>).minzoom).toBe(8)
  })

  it('génère surcharge__bretagne avec minzoom 7', () => {
    const layers = createLayersForRegion('bretagne')
    const surcharge = layers.find((l) => l.id === 'surcharge__bretagne')
    expect(surcharge).toBeDefined()
    expect((surcharge as Record<string, unknown>).minzoom).toBe(7)
  })

  it('ne génère pas de layer faults__bretagne (ancien nom)', () => {
    const layers = createLayersForRegion('bretagne')
    const old = layers.find((l) => l.id === 'faults__bretagne')
    expect(old).toBeUndefined()
  })

  it('assigne la bonne source à chaque layer', () => {
    const layers = createLayersForRegion('bretagne')
    for (const layer of layers) {
      expect((layer as LayerSpecification & { source: string }).source).toBe('geology-bretagne')
    }
  })
})

const paintOf = (id: string): Record<string, unknown> =>
  (createLayersForRegion('bretagne').find((l) => l.id === id) as unknown as Record<string, unknown>)
    .paint as Record<string, unknown>

describe('console rendering', () => {
  it('draws formations at the original fill opacity, so the basemap shows through as before', () => {
    expect(FILL_OPACITY).toBe(0.65)
    expect(paintOf('geology-fill__bretagne')['fill-opacity']).toBe(FILL_OPACITY)
  })

  it('draws contours at a fixed width and opacity at every zoom, as before', () => {
    const outline = createLayersForRegion('bretagne').find(
      (l) => l.id === 'geology-outline__bretagne'
    ) as unknown as Record<string, unknown>
    expect(outline.minzoom).toBeUndefined()
    const paint = outline.paint as Record<string, unknown>
    expect(paint['line-width']).toBe(0.5)
    expect(paint['line-opacity']).toBe(0.6)
  })

  it('keeps faults at 1 px below zoom 8 so they read on the national view, thicker when zoomed in', () => {
    const width = ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 3]
    expect(paintOf('faults-major__bretagne')['line-width']).toEqual(width)
    expect(paintOf('faults-minor__bretagne')['line-width']).toEqual(width)
  })

  it('draws faults in the original red, apart from the highlight outline', () => {
    expect(paintOf('faults-major__bretagne')['line-color']).toBe('#CC0000')
    expect(paintOf('faults-minor__bretagne')['line-color']).toBe('#CC0000')
    expect(paintOf('faults-major__bretagne')['line-opacity']).toBe(0.8)
  })

  it('highlights by MI_PRINX (tiles have no OBJECTID), nothing selected at first', () => {
    const layer = createLayersForRegion('bretagne').find(
      (l) => l.id === 'geology-highlight__bretagne'
    ) as unknown as Record<string, unknown>
    expect(layer.filter).toEqual(['==', ['get', 'MI_PRINX'], -1])
    const paint = layer.paint as Record<string, unknown>
    expect(paint['line-color']).toBe('#B5281C')
    expect(paint['line-width']).toBe(2.5)
  })
})

describe('text layers', () => {
  it('use the font served from public/fonts, not the MapLibre default that answers 404', () => {
    const textLayers = createLayersForRegion('bretagne').filter(
      (l) => (l as { layout?: Record<string, unknown> }).layout?.['text-field'] !== undefined
    )
    expect(textLayers.map((l) => l.id)).toEqual([
      'dip-labels__bretagne',
      'formation-labels__bretagne',
    ])
    for (const layer of textLayers) {
      expect((layer as { layout: Record<string, unknown> }).layout['text-font']).toEqual([
        'Noto Sans Regular',
      ])
    }
    expect(
      existsSync(new URL('../../../public/fonts/Noto Sans Regular/0-255.pbf', import.meta.url))
    ).toBe(true)
  })
})

describe('rock type layers', () => {
  it('builds a pattern fill that only keeps features with a ROCK_TYPE', () => {
    const layer = createLayersForRegion('bretagne').find(
      (l) => l.id === 'rock-pattern__bretagne'
    ) as unknown as Record<string, unknown>
    expect(layer.id).toBe('rock-pattern__bretagne')
    expect(layer.type).toBe('fill')
    expect(layer['source-layer']).toBe('S_FGEOL')
    expect(layer.filter).toEqual(['has', 'ROCK_TYPE'])
    const paint = layer.paint as Record<string, unknown>
    expect((paint['fill-pattern'] as unknown[])[0]).toBe('match')
    expect(paint['fill-opacity']).toBe(0.5)
  })

  it('adds the rock pattern layer right after geology-fill, once', () => {
    const ids = createLayersForRegion('bretagne').map((l) => l.id)
    expect(ids.indexOf('rock-pattern__bretagne')).toBe(ids.indexOf('geology-fill__bretagne') + 1)
    expect(ids.filter((id) => id.startsWith('rock-'))).toHaveLength(1)
    expect(getRegionLayerIds('bretagne')).toContain('rock-pattern__bretagne')
  })
})
