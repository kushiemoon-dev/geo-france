import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { store } from '../../core/state.ts'
import { DATA_REGIONS } from '../../config/regions.ts'
import { gridPoints, summariseSamples } from '../../utils/view-content.ts'
import {
  SAMPLE_GRID,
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
  afterEach(() => vi.restoreAllMocks())
  const live = (): AbortSignal => new AbortController().signal

  it('samples the SAMPLE_GRID points on the fill layers and summarises them', async () => {
    const map = makeMap(['geology-fill__bretagne'], () => [{ properties: carb }])
    const view = (await sampleView(asMap(map), live()))!
    expect(map.queryRenderedFeatures).toHaveBeenCalledTimes(SAMPLE_GRID.cols * SAMPLE_GRID.rows)
    expect(map.queryRenderedFeatures.mock.calls[0]![1]).toEqual({
      layers: ['geology-fill__bretagne'],
    })
    expect(view.covered).toBe(1)
    expect(view.units[0]!.unit.key).toBe('carbonifere')
  })

  it('keeps the same grid whatever the number of active regions', async () => {
    store.setState({ regionId: 'france' })
    const ids = DATA_REGIONS.map((r) => `geology-fill__${r.id}`)
    const map = makeMap(ids, () => [{ properties: carb }])
    await sampleView(asMap(map), live())
    expect(map.queryRenderedFeatures).toHaveBeenCalledTimes(SAMPLE_GRID.cols * SAMPLE_GRID.rows)
  })

  it('gives the same result as a synchronous sampling', async () => {
    const grid = { cols: 5, rows: 4 }
    const answers = [carb, null, { ...carb, AGE_UNIT: 'quaternaire', NOTATION: 'Fz' }]
    let n = 0
    const next = () => {
      const p = answers[n++ % answers.length]
      return p ? [{ properties: p }] : []
    }
    const map = makeMap(['geology-fill__bretagne'], next)
    const view = await sampleView(asMap(map), live(), grid)
    n = 0
    const expected = summariseSamples(
      gridPoints(240, 160, grid.cols, grid.rows).map(() => {
        const p = answers[n++ % answers.length]
        return p ?? null
      })
    )
    expect(view).toEqual(expected)
  })

  it('cuts the work in slices that give the hand back', async () => {
    let t = 0
    vi.spyOn(performance, 'now').mockImplementation(() => (t += 60))
    const timeout = vi.spyOn(globalThis, 'setTimeout')
    const map = makeMap(['geology-fill__bretagne'], () => [{ properties: carb }])
    await sampleView(asMap(map), live(), { cols: 4, rows: 2 })
    // 60 ms per reading and a 100 ms budget: two points per slice, four slices, three pauses.
    expect(timeout).toHaveBeenCalledTimes(3)
  })

  it('returns null when the signal is cancelled between two slices', async () => {
    let t = 0
    vi.spyOn(performance, 'now').mockImplementation(() => (t += 60))
    const controller = new AbortController()
    const map = makeMap(['geology-fill__bretagne'], () => {
      controller.abort()
      return [{ properties: carb }]
    })
    expect(await sampleView(asMap(map), controller.signal, { cols: 4, rows: 2 })).toBeNull()
    expect(map.queryRenderedFeatures.mock.calls.length).toBeLessThan(8)
  })

  it('returns an empty view when no fill layer exists', async () => {
    const map = makeMap([], () => [])
    expect((await sampleView(asMap(map), live()))!.covered).toBe(0)
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled()
  })

  it('returns an empty view in local mode', async () => {
    store.setState({ mode: 'local' })
    const map = makeMap(['geology-fill__bretagne'], () => [{ properties: carb }])
    expect((await sampleView(asMap(map), live()))!.covered).toBe(0)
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
