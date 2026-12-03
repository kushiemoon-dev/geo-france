import { describe, it, expect } from 'vitest'
import {
  ROCK_TYPE_STYLE,
  buildRockLayer,
  createLayersForRegion,
  getRegionLayerIds,
  faultsMajorLayer,
  faultsMinorLayer,
  surchargeLayer,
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
    expect((faultsMinorLayer as Record<string, unknown>).minzoom).toBe(8)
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

describe('rock type layers', () => {
  it('default to the pattern style', () => {
    expect(ROCK_TYPE_STYLE).toBe('pattern')
  })

  it('builds a pattern fill that only keeps features with a ROCK_TYPE', () => {
    const layer = buildRockLayer('pattern') as Record<string, unknown>
    expect(layer.id).toBe('rock-pattern')
    expect(layer.type).toBe('fill')
    expect(layer['source-layer']).toBe('S_FGEOL')
    expect(layer.filter).toEqual(['has', 'ROCK_TYPE'])
    const paint = layer.paint as Record<string, unknown>
    expect((paint['fill-pattern'] as unknown[])[0]).toBe('match')
    expect(paint['fill-opacity']).toBe(0.5)
  })

  it('builds an outline line coloured by ROCK_TYPE', () => {
    const layer = buildRockLayer('outline') as Record<string, unknown>
    expect(layer.id).toBe('rock-outline')
    expect(layer.type).toBe('line')
    expect(layer.filter).toEqual(['has', 'ROCK_TYPE'])
    const paint = layer.paint as Record<string, unknown>
    expect(paint['line-width']).toBe(1.5)
    expect(JSON.stringify(paint['line-color'])).toContain('#7B1FA2')
  })

  it('adds the configured layer right after geology-fill, once', () => {
    const ids = createLayersForRegion('bretagne').map((l) => l.id)
    expect(ids.indexOf('rock-pattern__bretagne')).toBe(ids.indexOf('geology-fill__bretagne') + 1)
    expect(ids.filter((id) => id.startsWith('rock-'))).toHaveLength(1)
    expect(getRegionLayerIds('bretagne')).toContain('rock-pattern__bretagne')
  })
})
