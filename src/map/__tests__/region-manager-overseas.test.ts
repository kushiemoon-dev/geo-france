import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../styles.ts', () => ({
  FILL_OPACITY: 0.8,
  createLayersForRegion: vi.fn((id: string) => [
    { id: `geology-fill-${id}`, type: 'fill', source: `geology-${id}`, paint: {} },
  ]),
  getRegionLayerIds: vi.fn((id: string) => [`geology-fill-${id}`]),
}))
const setMapMode = vi.fn()
vi.mock('../map-mode.ts', () => ({
  ensureModeAfterRegionLoad: vi.fn(),
  setMapMode: (...a: unknown[]) => setMapMode(...a),
}))
vi.mock('../../ui/shared/loading.ts', () => ({ showMapLoading: vi.fn(), hideMapLoading: vi.fn() }))
vi.mock('../../ui/shared/toast.ts', () => ({ showToast: vi.fn() }))
const state = { mode: 'national', regionId: 'france', layers: {} as Record<string, boolean> }
vi.mock('../../core/state.ts', () => ({
  store: {
    getState: () => state,
    setState: vi.fn((p: Partial<typeof state>) => Object.assign(state, p)),
  },
}))
const emit = vi.fn()
vi.mock('../../core/events.ts', () => ({ bus: { emit: (...a: unknown[]) => emit(...a) } }))

function makeMap() {
  const sources = new Map<string, object>()
  const layers = new Map<string, object>()
  return {
    addSource: vi.fn((id: string, spec: object) => sources.set(id, spec)),
    getSource: vi.fn((id: string) => sources.get(id)),
    removeSource: vi.fn((id: string) => sources.delete(id)),
    addLayer: vi.fn((l: { id: string }) => layers.set(l.id, l)),
    getLayer: vi.fn((id: string) => layers.get(id)),
    removeLayer: vi.fn((id: string) => layers.delete(id)),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
    hasImage: vi.fn(() => false),
    addImage: vi.fn(),
    isSourceLoaded: vi.fn(() => true),
    fitBounds: vi.fn(),
    jumpTo: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    _sources: sources,
    _layers: layers,
  }
}

const overseasSources = (m: ReturnType<typeof makeMap>) =>
  [...m._sources.keys()].filter((k) => k === 'brgm-overseas')

describe('loadRegion with overseas territories', () => {
  beforeEach(() => {
    vi.resetModules()
    state.mode = 'national'
    state.regionId = 'france'
    emit.mockClear()
    setMapMode.mockClear()
  })

  it('shows the raster map, frames the territory and emits region:loaded', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    const map = makeMap()
    await loadRegion(map as never, 'martinique')
    expect(overseasSources(map)).toHaveLength(1)
    expect(map.jumpTo).toHaveBeenCalledWith({ center: [-61.02, 14.64], zoom: 10.1 })
    expect(map.fitBounds).not.toHaveBeenCalled()
    expect(state.regionId).toBe('martinique')
    expect(emit).toHaveBeenCalledWith('region:loaded', { regionId: 'martinique' })
    expect([...map._sources.keys()].some((k) => k.startsWith('geology-'))).toBe(false)
  })

  it('leaves local mode before showing a raster territory', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    state.mode = 'local'
    await loadRegion(makeMap() as never, 'guyane')
    expect(setMapMode).toHaveBeenCalledWith(expect.anything(), 'national')
  })

  it('does not touch the mode when already national', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    await loadRegion(makeMap() as never, 'guyane')
    expect(setMapMode).not.toHaveBeenCalled()
  })

  it('round trip martinique, bretagne, mayotte keeps at most one overseas source', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    const map = makeMap()
    await loadRegion(map as never, 'martinique')
    expect(overseasSources(map)).toHaveLength(1)
    await loadRegion(map as never, 'bretagne')
    expect(overseasSources(map)).toHaveLength(0)
    expect(map._layers.has('brgm-overseas-layer')).toBe(false)
    await loadRegion(map as never, 'mayotte')
    expect(overseasSources(map)).toHaveLength(1)
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      'geology-fill-bretagne',
      'visibility',
      'none'
    )
  })

  it('removes the overseas map when returning to france', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    const map = makeMap()
    await loadRegion(map as never, 'reunion')
    await loadRegion(map as never, 'france')
    expect(overseasSources(map)).toHaveLength(0)
    expect(map._layers.has('brgm-overseas-layer')).toBe(false)
  })

  it('does not reload the current territory', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    const map = makeMap()
    await loadRegion(map as never, 'mayotte')
    await loadRegion(map as never, 'mayotte')
    expect(map.addSource).toHaveBeenCalledTimes(1)
  })

  it('initRegions adds no vector source for a raster launch region', async () => {
    const { initRegions } = await import('../region-manager.ts')
    const map = makeMap()
    initRegions(map as never, 'martinique')
    expect(map.addSource).not.toHaveBeenCalled()
  })
})

describe('loadRegion with concurrent requests', () => {
  type Handler = (e: { sourceId: string; isSourceLoaded: boolean }) => void
  const withPendingSources = () => {
    const map = makeMap()
    const handlers: Handler[] = []
    map.isSourceLoaded.mockReturnValue(false)
    map.on.mockImplementation((ev: string, h: Handler) => {
      if (ev === 'sourcedata') handlers.push(h)
    })
    map.off.mockImplementation((_ev: string, h: Handler) => {
      const i = handlers.indexOf(h)
      if (i >= 0) handlers.splice(i, 1)
    })
    const fire = (sourceId: string) =>
      [...handlers].forEach((h) => h({ sourceId, isSourceLoaded: true }))
    return { map, fire }
  }

  beforeEach(() => {
    vi.resetModules()
    state.mode = 'national'
    state.regionId = 'france'
    emit.mockClear()
  })

  it('ignores a vector region that finishes initialising after a raster territory was chosen', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    const { map, fire } = withPendingSources()
    const pending = loadRegion(map as never, 'bretagne')
    await loadRegion(map as never, 'guyane')
    fire('geology-bretagne')
    await pending
    expect(overseasSources(map)).toHaveLength(1)
    expect(state.regionId).toBe('guyane')
    expect(emit).not.toHaveBeenCalledWith('region:loaded', { regionId: 'bretagne' })
  })

  it('keeps the current territory when its own reload is requested during another load', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    const { map, fire } = withPendingSources()
    await loadRegion(map as never, 'martinique')
    const pending = loadRegion(map as never, 'bretagne')
    await loadRegion(map as never, 'martinique')
    fire('geology-bretagne')
    await pending
    expect(overseasSources(map)).toHaveLength(1)
    expect(state.regionId).toBe('martinique')
  })

  it('drops the sourcedata listener of an abandoned vector region', async () => {
    const { loadRegion } = await import('../region-manager.ts')
    const { map, fire } = withPendingSources()
    map.isSourceLoaded.mockReturnValueOnce(true).mockReturnValue(false)
    await loadRegion(map as never, 'bretagne')
    await loadRegion(map as never, 'martinique')
    emit.mockClear()
    fire('geology-bretagne')
    expect(emit).not.toHaveBeenCalledWith('region:loaded', { regionId: 'bretagne' })
  })
})
