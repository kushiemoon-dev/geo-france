import { describe, it, expect, vi, beforeEach } from 'vitest'

const BASES = ['geology-fill', 'formation-labels', 'faults-major', 'dip-points']

vi.mock('../styles.ts', () => ({
  FILL_OPACITY: 0.8,
  createLayersForRegion: vi.fn((id: string) =>
    BASES.map((b) => ({ id: `${b}__${id}`, type: 'fill', source: `geology-${id}`, paint: {} }))
  ),
  getRegionLayerIds: vi.fn((id: string) => BASES.map((b) => `${b}__${id}`)),
}))
vi.mock('../map-mode.ts', () => ({ ensureModeAfterRegionLoad: vi.fn() }))
vi.mock('../../ui/shared/loading.ts', () => ({ showMapLoading: vi.fn(), hideMapLoading: vi.fn() }))
vi.mock('../../ui/shared/toast.ts', () => ({ showToast: vi.fn() }))
vi.mock('../../core/events.ts', () => ({ bus: { emit: vi.fn() } }))

const state = { layers: {} as Record<string, boolean>, mode: 'national' }
vi.mock('../../core/state.ts', () => ({
  store: { setState: vi.fn(), getState: () => state },
}))

function makeMap() {
  const layers = new Set<string>()
  return {
    hasImage: vi.fn(() => true),
    addImage: vi.fn(),
    addSource: vi.fn(),
    getSource: vi.fn(() => null),
    addLayer: vi.fn((l: { id: string }) => void layers.add(l.id)),
    getLayer: vi.fn((id: string) => (layers.has(id) ? {} : null)),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
    isSourceLoaded: vi.fn(() => true),
    fitBounds: vi.fn(),
    jumpTo: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  }
}

async function loadBretagne(map: ReturnType<typeof makeMap>) {
  vi.resetModules()
  const { loadRegion, _resetInitializedRegions } = await import('../region-manager.ts')
  _resetInitializedRegions()
  await loadRegion(map as never, 'bretagne')
}

const visibilityOf = (map: ReturnType<typeof makeMap>, id: string): unknown =>
  map.setLayoutProperty.mock.calls.filter((c) => c[0] === id && c[1] === 'visibility').at(-1)?.[2]

describe('layers of a region that becomes visible', () => {
  beforeEach(() => {
    state.layers = {}
    state.mode = 'national'
  })

  it('shows every layer by default', async () => {
    const map = makeMap()
    await loadBretagne(map)
    for (const b of BASES) expect(visibilityOf(map, `${b}__bretagne`)).toBe('visible')
  })

  it('keeps hidden the groups the user turned off in the settings', async () => {
    state.layers = { 'formation-labels': false, 'dip-points': false }
    const map = makeMap()
    await loadBretagne(map)
    expect(visibilityOf(map, 'formation-labels__bretagne')).toBe('none')
    expect(visibilityOf(map, 'dip-points__bretagne')).toBe('none')
    expect(visibilityOf(map, 'faults-major__bretagne')).toBe('visible')
  })

  it('keeps hidden formations transparent instead of switching their layer off', async () => {
    state.layers = { 'geology-fill': false }
    const map = makeMap()
    await loadBretagne(map)
    expect(map.setPaintProperty).toHaveBeenCalledWith('geology-fill__bretagne', 'fill-opacity', 0)
  })

  it('leaves the fill opacity alone in printed mode, where it is kept at 0', async () => {
    state.mode = 'local'
    const map = makeMap()
    await loadBretagne(map)
    expect(map.setPaintProperty).not.toHaveBeenCalledWith(
      'geology-fill__bretagne',
      'fill-opacity',
      expect.anything()
    )
  })
})
