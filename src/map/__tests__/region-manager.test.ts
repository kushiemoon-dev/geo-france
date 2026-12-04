import { describe, it, expect, vi, beforeEach } from 'vitest'
import { version } from '../../../package.json'

// --- Mocks ---

vi.mock('../styles.ts', () => ({
  FILL_OPACITY: 0.8,
  createLayersForRegion: vi.fn((regionId: string) => [
    {
      id: `geology-fill-${regionId}`,
      type: 'fill',
      source: `geology-${regionId}`,
      'source-layer': 'geology',
      paint: {},
    },
    {
      id: `geology-line-${regionId}`,
      type: 'line',
      source: `geology-${regionId}`,
      'source-layer': 'geology',
      paint: {},
    },
  ]),
  getRegionLayerIds: vi.fn((regionId: string) => [
    `geology-fill-${regionId}`,
    `geology-line-${regionId}`,
  ]),
}))

vi.mock('../map-mode.ts', () => ({
  ensureModeAfterRegionLoad: vi.fn(),
}))

vi.mock('../../ui/shared/loading.ts', () => ({
  showMapLoading: vi.fn(),
  hideMapLoading: vi.fn(),
}))

vi.mock('../../ui/shared/toast.ts', () => ({
  showToast: vi.fn(),
}))

vi.mock('../../core/state.ts', () => ({
  store: { setState: vi.fn(), getState: () => ({ layers: {}, mode: 'national' }) },
}))

vi.mock('../../core/events.ts', () => ({
  bus: { emit: vi.fn() },
}))

// --- Map stub factory ---

function makeMap() {
  const sources = new Map<string, object>()
  const layers = new Map<string, object>()
  const listeners = new Map<string, ((e: object) => void)[]>()
  const images = new Set<string>()

  return {
    hasImage: vi.fn((id: string) => images.has(id)),
    addImage: vi.fn((id: string) => {
      images.add(id)
    }),
    addSource: vi.fn((id: string, spec: object) => {
      sources.set(id, spec)
    }),
    getSource: vi.fn((id: string) => sources.get(id) ?? null),
    addLayer: vi.fn((layer: { id: string }) => {
      layers.set(layer.id, layer)
    }),
    getLayer: vi.fn((id: string) => layers.get(id) ?? null),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
    isSourceLoaded: vi.fn(() => true),
    fitBounds: vi.fn(),
    on: vi.fn((event: string, cb: (e: object) => void) => {
      const list = listeners.get(event) ?? []
      list.push(cb)
      listeners.set(event, list)
    }),
    off: vi.fn((event: string, cb: (e: object) => void) => {
      const list = listeners.get(event) ?? []
      listeners.set(
        event,
        list.filter((fn) => fn !== cb)
      )
    }),
    _sources: sources,
    _layers: layers,
  }
}

// --- Tests ---

describe('region-manager', () => {
  beforeEach(async () => {
    vi.resetModules()
  })

  describe('initRegions', () => {
    it('Cas 1 — france: ajoute les 13 sources', async () => {
      const { initRegions, _resetInitializedRegions } = await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()

      initRegions(map as never, 'france')

      // DATA_REGIONS has 13 entries
      expect(map.addSource).toHaveBeenCalledTimes(13)
    })

    it('Cas 2 — bretagne: ajoute seulement 1 source', async () => {
      const { initRegions, _resetInitializedRegions } = await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()

      initRegions(map as never, 'bretagne')

      expect(map.addSource).toHaveBeenCalledTimes(1) // geology-bretagne
      expect(map.addSource).toHaveBeenCalledWith(
        'geology-bretagne',
        expect.objectContaining({
          url: `pmtiles:///data/bretagne.pmtiles?v=${version}`,
        })
      )
    })

    it('registers the rock patterns once, before the first layer', async () => {
      const { initRegions, _resetInitializedRegions } = await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()

      initRegions(map as never, 'france')

      expect(map.addImage).toHaveBeenCalledTimes(5)
      const lastImage = Math.max(...map.addImage.mock.invocationCallOrder)
      const firstLayer = Math.min(...map.addLayer.mock.invocationCallOrder)
      expect(lastImage).toBeLessThan(firstLayer)
    })

    it('inserts region layers below the sheet grid once it exists', async () => {
      const { initRegions, _resetInitializedRegions } = await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()
      map._layers.set('sheets-line', {})

      initRegions(map as never, 'bretagne')

      expect(map.addLayer).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'geology-fill-bretagne' }),
        'sheets-line'
      )
    })

    it('appends region layers when there is no sheet grid', async () => {
      const { initRegions, _resetInitializedRegions } = await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()

      initRegions(map as never, 'bretagne')

      expect(map.addLayer).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'geology-fill-bretagne' }),
        undefined
      )
    })

    it("Cas 2b — idempotent: appeler deux fois n'ajoute pas de doublon", async () => {
      const { initRegions, _resetInitializedRegions } = await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()

      initRegions(map as never, 'bretagne')
      initRegions(map as never, 'bretagne')

      expect(map.addSource).toHaveBeenCalledTimes(1) // geology-bretagne, no duplicates
    })
  })

  describe('ensureRegionInitialized', () => {
    it('Cas 3 — normandie non initialisée: ajoute la source', async () => {
      const { initRegions, ensureRegionInitialized, _resetInitializedRegions } =
        await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()
      map.isSourceLoaded.mockReturnValue(true)

      initRegions(map as never, 'bretagne')
      await ensureRegionInitialized(map as never, 'normandie')

      const addedSources = map.addSource.mock.calls.map((c: [string, object]) => c[0])
      expect(addedSources).toContain('geology-bretagne')
      expect(addedSources).toContain('geology-normandie')
      expect(map.addSource).toHaveBeenCalledTimes(2)
    })

    it("Cas 3b — région déjà initialisée: n'ajoute pas de doublon", async () => {
      const { initRegions, ensureRegionInitialized, _resetInitializedRegions } =
        await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()

      initRegions(map as never, 'bretagne')
      await ensureRegionInitialized(map as never, 'bretagne')

      expect(map.addSource).toHaveBeenCalledTimes(1) // geology-bretagne
    })
  })

  describe('loadRegion — france', () => {
    it('Cas 4 — depuis bretagne vers france: initialise les 12 manquantes', async () => {
      const { initRegions, loadRegion, _resetInitializedRegions } =
        await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()
      map.isSourceLoaded.mockReturnValue(true)

      initRegions(map as never, 'bretagne')
      expect(map.addSource).toHaveBeenCalledTimes(1) // geology-bretagne

      // Switching to france view initializes the 12 missing regions
      await loadRegion(map as never, 'france')

      expect(map.addSource).toHaveBeenCalledTimes(13) // 12 missing regions + geology-bretagne
    })
  })

  describe('loadRegion framing', () => {
    it('frames the region by default', async () => {
      const { initRegions, loadRegion, _resetInitializedRegions } =
        await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()
      initRegions(map as never, 'bretagne')
      await loadRegion(map as never, 'normandie')
      expect(map.fitBounds).toHaveBeenCalledTimes(1)
    })

    it('does not move the map with frame: false (a view from the URL)', async () => {
      const { initRegions, loadRegion, _resetInitializedRegions } =
        await import('../region-manager.ts')
      _resetInitializedRegions()
      const map = makeMap()
      initRegions(map as never, 'bretagne')
      await loadRegion(map as never, 'normandie', { frame: false })
      await loadRegion(map as never, 'france', { frame: false })
      expect(map.fitBounds).not.toHaveBeenCalled()
    })
  })
})
