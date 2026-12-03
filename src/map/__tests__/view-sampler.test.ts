import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { store } from '../../core/state.ts'
import { DATA_REGIONS } from '../../config/regions.ts'
import {
  sampleView,
  peekAt,
  dipsInView,
  faultLinesInView,
  legendFeatures,
} from '../view-sampler.ts'

type Feature = { properties: Record<string, unknown>; geometry?: unknown }

function makeMap(existing: string[], answer: (point?: unknown, opts?: unknown) => Feature[]) {
  return {
    getLayer: vi.fn((id: string) => (existing.includes(id) ? {} : undefined)),
    getCanvas: () => ({ getBoundingClientRect: () => ({ width: 240, height: 160 }) }),
    queryRenderedFeatures: vi.fn(answer),
  }
}
const asMap = (m: ReturnType<typeof makeMap>) => m as unknown as maplibregl.Map

const carb = {
  NOTATION: 'h2bS',
  DESCR: 'Schistes (Formation de Pont-Buis). Viséen',
  AGE_UNIT: 'carbonifere',
}

describe('sampleView', () => {
  beforeEach(() => store.setState({ mode: 'national', regionId: 'bretagne' }))

  it('samples a 24 x 16 grid on the fill layers and summarises it', () => {
    const map = makeMap(['geology-fill__bretagne'], () => [{ properties: carb }])
    const view = sampleView(asMap(map))
    expect(map.queryRenderedFeatures).toHaveBeenCalledTimes(24 * 16)
    expect(map.queryRenderedFeatures.mock.calls[0]![1]).toEqual({
      layers: ['geology-fill__bretagne'],
    })
    expect(view.covered).toBe(1)
    expect(view.units[0]!.unit.key).toBe('carbonifere')
  })

  it('uses a coarser 16 x 10 grid when more than three regions are active', () => {
    store.setState({ regionId: 'france' })
    const ids = DATA_REGIONS.map((r) => `geology-fill__${r.id}`)
    const map = makeMap(ids, () => [{ properties: carb }])
    const view = sampleView(asMap(map))
    expect(map.queryRenderedFeatures).toHaveBeenCalledTimes(16 * 10)
    expect(view.covered).toBe(1)
  })

  it('keeps the fine grid with up to three active regions', () => {
    store.setState({ regionId: 'france' })
    const ids = DATA_REGIONS.slice(0, 3).map((r) => `geology-fill__${r.id}`)
    const map = makeMap(ids, () => [{ properties: carb }])
    sampleView(asMap(map))
    expect(map.queryRenderedFeatures).toHaveBeenCalledTimes(24 * 16)
  })

  it('returns an empty view when no fill layer exists', () => {
    const map = makeMap([], () => [])
    expect(sampleView(asMap(map)).covered).toBe(0)
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled()
  })

  it('returns an empty view in local mode', () => {
    store.setState({ mode: 'local' })
    const map = makeMap(['geology-fill__bretagne'], () => [{ properties: carb }])
    expect(sampleView(asMap(map)).covered).toBe(0)
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled()
  })
})

describe('peekAt', () => {
  beforeEach(() => store.setState({ mode: 'national', regionId: 'bretagne' }))

  it('gives the unit, displayed notation and readable name under a point', () => {
    const map = makeMap(['geology-fill__bretagne'], () => [{ properties: carb }])
    const peek = peekAt(asMap(map), [3, 4])
    expect(peek?.unit?.key).toBe('carbonifere')
    expect(peek?.name).toBe('Formation de Pont-Buis')
    expect(peek?.notation).toBeTruthy()
  })

  it('returns null over nothing', () => {
    const map = makeMap(['geology-fill__bretagne'], () => [])
    expect(peekAt(asMap(map), [3, 4])).toBeNull()
  })
})

describe('legendFeatures', () => {
  it('queries the fill layers even in printed mode', () => {
    store.setState({ mode: 'local', regionId: 'bretagne' })
    const map = makeMap(['geology-fill__bretagne'], () => [{ properties: carb }])
    expect(legendFeatures(asMap(map))).toHaveLength(1)
    expect(map.queryRenderedFeatures.mock.calls[0]![0]).toEqual({
      layers: ['geology-fill__bretagne'],
    })
  })

  it('returns nothing without fill layers', () => {
    store.setState({ mode: 'local', regionId: 'bretagne' })
    expect(legendFeatures(asMap(makeMap([], () => [])))).toEqual([])
  })
})

describe('dipsInView', () => {
  beforeEach(() => store.setState({ mode: 'national', regionId: 'bretagne' }))

  it('returns azimuth and dip once per coordinate', () => {
    const point = (coords: number[], AZIMUT: number, PENDAGE: number): Feature => ({
      properties: { AZIMUT, PENDAGE },
      geometry: { type: 'Point', coordinates: coords },
    })
    const map = makeMap(['dip-points__bretagne'], () => [
      point([1, 2], 45, 30),
      point([1, 2], 45, 30),
      point([3, 4], 90, 60),
      { properties: { AZIMUT: 'x', PENDAGE: 1 }, geometry: { type: 'Point', coordinates: [5, 6] } },
    ])
    expect(dipsInView(asMap(map))).toEqual([
      { azimut: 45, pendage: 30 },
      { azimut: 90, pendage: 60 },
    ])
  })

  it('returns nothing without dip layers', () => {
    expect(dipsInView(asMap(makeMap([], () => [])))).toEqual([])
  })
})

describe('faultLinesInView', () => {
  beforeEach(() => store.setState({ mode: 'national', regionId: 'bretagne' }))

  it('flattens LineString and MultiLineString geometries', () => {
    const map = makeMap(['faults-major__bretagne', 'faults-minor__bretagne'], () => [
      {
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [
            [0, 0],
            [0, 1],
          ],
        },
      },
      {
        properties: {},
        geometry: {
          type: 'MultiLineString',
          coordinates: [
            [
              [0, 0],
              [1, 0],
            ],
            [
              [2, 2],
              [3, 3],
            ],
          ],
        },
      },
      { properties: {}, geometry: { type: 'Point', coordinates: [0, 0] } },
    ])
    const lines = faultLinesInView(asMap(map))
    expect(lines).toHaveLength(3)
  })

  it('counts a fault once when tile borders return it in several pieces of the same geometry', () => {
    const line = {
      type: 'LineString',
      coordinates: [
        [0, 0],
        [0, 1],
      ],
    }
    const map = makeMap(['faults-major__bretagne'], () => [
      { properties: {}, geometry: line },
      { properties: {}, geometry: { ...line } },
      {
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [
            [0, 0],
            [1, 1],
          ],
        },
      },
    ])
    expect(faultLinesInView(asMap(map))).toHaveLength(2)
  })

  it('returns nothing without fault layers', () => {
    expect(faultLinesInView(asMap(makeMap([], () => [])))).toEqual([])
  })
})
