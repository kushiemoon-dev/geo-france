// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

vi.mock('maplibre-gl', () => ({
  Popup: class {
    remove() {
      return this
    }
    setLngLat() {
      return this
    }
    setHTML() {
      return this
    }
    addTo() {
      return this
    }
  },
}))
vi.mock('../../ui/console/formation-page.ts', () => ({
  openFormation: vi.fn(),
  closeFormation: vi.fn(),
}))

import { setupInfoPanel, openFormationFeature } from '../info-panel.ts'
import { openFormation } from '../../ui/console/formation-page.ts'
import { store } from '../../core/state.ts'
import { bus } from '../../core/events.ts'

type Handler = (e: unknown) => void

// Like MapLibre: querying a layer that is not in the style throws.
function makeMap(existing: string[], hits: Record<string, unknown[]>) {
  const handlers = new Map<string, Handler>()
  const canvas = { style: { cursor: '' } }
  const map = {
    getLayer: vi.fn((id: string) => (existing.includes(id) ? {} : undefined)),
    getCanvas: () => canvas,
    setFilter: vi.fn(),
    queryRenderedFeatures: vi.fn((_point: unknown, opts: { layers: string[] }) => {
      for (const id of opts.layers) {
        if (!existing.includes(id)) throw new Error(`The layer '${id}' does not exist`)
      }
      return opts.layers.flatMap((id) => hits[id] ?? [])
    }),
    on: vi.fn((event: string, h: Handler) => {
      handlers.set(event, h)
    }),
  }
  return {
    map: map as unknown as maplibregl.Map,
    canvas,
    fire: (e: string, a: unknown) => handlers.get(e)?.(a),
  }
}

const click = { point: { x: 1, y: 2 }, lngLat: { lng: 4.03, lat: 49.25 } }
const formation = { properties: { OBJECTID: 7, DESCR: 'Craies (Crétacé supérieur)' } }

describe('setupInfoPanel with regions not yet loaded', () => {
  beforeEach(() => {
    vi.mocked(openFormation).mockClear()
  })

  it('opens the detail panel for a formation of the only loaded region', () => {
    const { map, fire } = makeMap(['geology-fill__grand-est'], {
      'geology-fill__grand-est': [formation],
    })
    setupInfoPanel(map)
    expect(() => fire('click', click)).not.toThrow()
    expect(openFormation).toHaveBeenCalledWith(formation, click.lngLat)
  })

  it('does not throw on hover and shows the pointer over a formation', () => {
    const { map, canvas, fire } = makeMap(['geology-fill__grand-est'], {
      'geology-fill__grand-est': [formation],
    })
    setupInfoPanel(map)
    expect(() => fire('mousemove', click)).not.toThrow()
    expect(canvas.style.cursor).toBe('pointer')
  })

  it('does not throw when no region layer exists at all', () => {
    const { map, canvas, fire } = makeMap([], {})
    setupInfoPanel(map)
    expect(() => fire('click', click)).not.toThrow()
    expect(() => fire('mousemove', click)).not.toThrow()
    expect(openFormation).not.toHaveBeenCalled()
    expect(canvas.style.cursor).toBe('')
  })
})

describe('formation highlight', () => {
  const picked = { properties: { MI_PRINX: 4242, DESCR: 'Craies (Crétacé supérieur)' } }

  it('filters every loaded highlight layer on MI_PRINX of the clicked formation', () => {
    const { map, fire } = makeMap(
      ['geology-fill__grand-est', 'geology-highlight__grand-est', 'geology-highlight__bretagne'],
      { 'geology-fill__grand-est': [picked] }
    )
    setupInfoPanel(map)
    fire('click', click)
    expect(map.setFilter).toHaveBeenCalledWith('geology-highlight__grand-est', [
      '==',
      ['get', 'MI_PRINX'],
      4242,
    ])
    expect(map.setFilter).toHaveBeenCalledWith('geology-highlight__bretagne', [
      '==',
      ['get', 'MI_PRINX'],
      4242,
    ])
  })

  it('lifts the highlight when the formation sheet closes', () => {
    const { map } = makeMap(['geology-highlight__grand-est'], {})
    setupInfoPanel(map)
    bus.emit('detail:close')
    expect(map.setFilter).toHaveBeenCalledWith('geology-highlight__grand-est', [
      '==',
      ['get', 'MI_PRINX'],
      -1,
    ])
  })

  it('does not touch highlight layers that are not in the style', () => {
    const { map, fire } = makeMap(['geology-fill__grand-est'], {
      'geology-fill__grand-est': [picked],
    })
    setupInfoPanel(map)
    expect(() => fire('click', click)).not.toThrow()
    expect(map.setFilter).not.toHaveBeenCalled()
  })
})

describe('setupInfoPanel with a slow BRGM request', () => {
  const formationA = { properties: { OBJECTID: 1 } }
  const formationB = { properties: { OBJECTID: 2, DESCR: 'Craies (Crétacé supérieur)' } }
  const layer = 'geology-fill__grand-est'

  beforeEach(() => {
    vi.mocked(openFormation).mockClear()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function setup() {
    const hits: Record<string, unknown[]> = { [layer]: [formationA] }
    const made = makeMap([layer], hits)
    setupInfoPanel(made.map)
    return { ...made, hits }
  }

  it('does not reopen the first formation when a newer click opened another', async () => {
    let resolveFetch!: (r: unknown) => void
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((r) => (resolveFetch = r)))
    )
    const { fire, hits } = setup()

    fire('click', click)
    hits[layer] = [formationB]
    fire('click', click)
    expect(openFormation).toHaveBeenCalledTimes(1)

    resolveFetch({ ok: true, json: async () => ({ features: [{ properties: { DESCR: 'A' } }] }) })
    await new Promise((r) => setTimeout(r, 0))

    expect(openFormation).toHaveBeenCalledTimes(1)
    expect(openFormation).toHaveBeenCalledWith(formationB, click.lngLat)
  })

  it('does not open the first formation when its request fails after a newer click', async () => {
    let rejectFetch!: (e: unknown) => void
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((_r, rej) => (rejectFetch = rej)))
    )
    const { fire, hits } = setup()

    fire('click', click)
    hits[layer] = [formationB]
    fire('click', click)

    rejectFetch(new Error('network'))
    await new Promise((r) => setTimeout(r, 0))

    expect(openFormation).toHaveBeenCalledTimes(1)
    expect(openFormation).toHaveBeenCalledWith(formationB, click.lngLat)
  })

  it('does not open the formation when the region changed while the request was pending', async () => {
    let resolveFetch!: (r: unknown) => void
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((r) => (resolveFetch = r)))
    )
    const { fire } = setup()

    fire('click', click)
    bus.emit('region:loaded', { regionId: 'martinique' })
    resolveFetch({ ok: true, json: async () => ({ features: [{ properties: { DESCR: 'A' } }] }) })
    await new Promise((r) => setTimeout(r, 0))

    expect(openFormation).not.toHaveBeenCalled()
  })

  it('still opens the formation when no newer click happened', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ features: [{ properties: { DESCR: 'A' } }] }),
      }))
    )
    const { fire } = setup()

    fire('click', click)
    await new Promise((r) => setTimeout(r, 0))

    expect(openFormation).toHaveBeenCalledTimes(1)
  })
})

describe('setupInfoPanel on a raster territory', () => {
  afterEach(() => {
    store.setState({ regionId: 'france', mode: 'national' })
    vi.unstubAllGlobals()
  })

  it('does not query features nor BRGM on click', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    store.setState({ regionId: 'martinique', mode: 'national' })
    vi.mocked(openFormation).mockClear()
    const layer = 'geology-fill__grand-est'
    const { map, fire } = makeMap([layer], { [layer]: [formation] })
    setupInfoPanel(map)
    expect(() => fire('click', click)).not.toThrow()
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(openFormation).not.toHaveBeenCalled()
  })
})

describe('openFormationFeature', () => {
  it('highlights the formation and opens its sheet at the given point', () => {
    const { map } = makeMap(['geology-highlight__grand-est'], {})
    const feature = { properties: { MI_PRINX: 12, DESCR: 'Craies' } }
    openFormationFeature(map, feature as never, { lng: 4, lat: 49 })
    expect(
      (map as unknown as { setFilter: ReturnType<typeof vi.fn> }).setFilter
    ).toHaveBeenCalledWith('geology-highlight__grand-est', ['==', ['get', 'MI_PRINX'], 12])
    expect(openFormation).toHaveBeenCalledWith(feature, { lng: 4, lat: 49 })
  })
})
