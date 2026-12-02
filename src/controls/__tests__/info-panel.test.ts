// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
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
vi.mock('../detail-panel.ts', () => ({
  openDetailPanel: vi.fn(),
  setupDetailPanel: vi.fn(),
  closeDetailPanel: vi.fn(),
}))

import { setupInfoPanel } from '../info-panel.ts'
import { openDetailPanel } from '../detail-panel.ts'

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
    vi.mocked(openDetailPanel).mockClear()
  })

  it('opens the detail panel for a formation of the only loaded region', () => {
    const { map, fire } = makeMap(['geology-fill__grand-est'], {
      'geology-fill__grand-est': [formation],
    })
    setupInfoPanel(map)
    expect(() => fire('click', click)).not.toThrow()
    expect(openDetailPanel).toHaveBeenCalledWith(formation, undefined, click.lngLat)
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
    expect(openDetailPanel).not.toHaveBeenCalled()
    expect(canvas.style.cursor).toBe('')
  })
})
