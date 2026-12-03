import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getRegion } from '../../config/regions.ts'

const showToast = vi.fn()
vi.mock('../../ui/shared/toast.ts', () => ({ showToast: (...a: unknown[]) => showToast(...a) }))

type Listener = (e: unknown) => void

function makeMap() {
  const sources = new Map<string, Record<string, unknown>>()
  const layers = new Map<string, Record<string, unknown>>()
  const listeners: Listener[] = []
  return {
    addSource: vi.fn((id: string, spec: Record<string, unknown>) => sources.set(id, spec)),
    getSource: vi.fn((id: string) => sources.get(id)),
    removeSource: vi.fn((id: string) => sources.delete(id)),
    addLayer: vi.fn((l: { id: string }) => layers.set(l.id, l as Record<string, unknown>)),
    getLayer: vi.fn((id: string) => layers.get(id)),
    removeLayer: vi.fn((id: string) => layers.delete(id)),
    on: vi.fn((evt: string, fn: Listener) => {
      if (evt === 'error') listeners.push(fn)
    }),
    emitError: (e: unknown) => listeners.forEach((fn) => fn(e)),
    _sources: sources,
    _layers: layers,
  }
}

async function load() {
  vi.resetModules()
  return import('../overseas.ts')
}

describe('overseasTileUrl', () => {
  it('builds a WMS 1.3.0 EPSG:3857 request with 512 px tiles', async () => {
    const { overseasTileUrl } = await load()
    const url = overseasTileUrl('GEOL_MART')
    expect(url).toContain('geoservices.brgm.fr/geologie')
    expect(url).toContain('VERSION=1.3.0')
    expect(url).toContain('LAYERS=GEOL_MART')
    expect(url).toContain('CRS=EPSG:3857')
    expect(url).toContain('WIDTH=512&HEIGHT=512')
    expect(url).toContain('BBOX={bbox-epsg-3857}')
  })
})

describe('showOverseas / hideOverseas', () => {
  beforeEach(() => showToast.mockClear())

  it('adds one raster source and layer from the region config', async () => {
    const { showOverseas } = await load()
    const map = makeMap()
    showOverseas(map as never, getRegion('martinique')!)
    const source = map._sources.get('brgm-overseas')!
    expect(source).toMatchObject({ type: 'raster', tileSize: 256, minzoom: 11, maxzoom: 14 })
    expect(String(source['attribution'])).toContain('Licence Ouverte Etalab 2.0')
    expect(map._layers.get('brgm-overseas-layer')).toMatchObject({
      type: 'raster',
      source: 'brgm-overseas',
      paint: { 'raster-opacity': 0.85 },
    })
  })

  it('does nothing for a region without wms', async () => {
    const { showOverseas } = await load()
    const map = makeMap()
    showOverseas(map as never, getRegion('bretagne')!)
    expect(map.addSource).not.toHaveBeenCalled()
  })

  it('round trip martinique, bretagne, mayotte leaves a single source', async () => {
    const { showOverseas, hideOverseas } = await load()
    const map = makeMap()
    showOverseas(map as never, getRegion('martinique')!)
    hideOverseas(map as never)
    expect(map._sources.size).toBe(0)
    expect(map._layers.size).toBe(0)
    showOverseas(map as never, getRegion('mayotte')!)
    expect(map._sources.size).toBe(1)
    expect(String(map._sources.get('brgm-overseas')!['tiles'])).toContain('GEOL_MYT_30K')
  })

  it('replaces the previous territory when switching directly', async () => {
    const { showOverseas } = await load()
    const map = makeMap()
    showOverseas(map as never, getRegion('martinique')!)
    showOverseas(map as never, getRegion('reunion')!)
    expect(map._sources.size).toBe(1)
    expect(map._layers.size).toBe(1)
    expect(String(map._sources.get('brgm-overseas')!['tiles'])).toContain('GEOL_REU_100K')
  })

  it('hideOverseas is safe when nothing was added', async () => {
    const { hideOverseas } = await load()
    const map = makeMap()
    expect(() => hideOverseas(map as never)).not.toThrow()
    expect(map.removeLayer).not.toHaveBeenCalled()
    expect(map.removeSource).not.toHaveBeenCalled()
  })

  it('toasts only once on source errors and ignores other sources', async () => {
    const { showOverseas } = await load()
    const map = makeMap()
    showOverseas(map as never, getRegion('martinique')!)
    map.emitError({ sourceId: 'other' })
    expect(showToast).not.toHaveBeenCalled()
    map.emitError({ sourceId: 'brgm-overseas' })
    map.emitError({ sourceId: 'brgm-overseas' })
    expect(showToast).toHaveBeenCalledTimes(1)
    showOverseas(map as never, getRegion('mayotte')!)
    expect(map.on).toHaveBeenCalledTimes(1)
  })
})
