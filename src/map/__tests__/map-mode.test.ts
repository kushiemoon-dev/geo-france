import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

vi.mock('../../ui/shared/toast.ts', () => ({ showToast: vi.fn() }))

function makeMap() {
  return {
    getLayer: vi.fn(() => ({})),
    getSource: vi.fn(() => ({})),
    addSource: vi.fn(),
    addLayer: vi.fn(),
    on: vi.fn(),
    getZoom: vi.fn(() => 12),
    easeTo: vi.fn(),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
  }
}

describe('map mode and the rock type layer', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('hides rock-pattern in local mode and restores it in national mode', async () => {
    const { store } = await import('../../core/state.ts')
    const { setMapMode } = await import('../map-mode.ts')
    store.setState({ mode: 'national', regionId: 'bretagne', layers: {} })
    const map = makeMap()

    setMapMode(map as unknown as maplibregl.Map, 'local')
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      'rock-pattern__bretagne',
      'visibility',
      'none'
    )

    setMapMode(map as unknown as maplibregl.Map, 'national')
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      'rock-pattern__bretagne',
      'visibility',
      'visible'
    )
  })

  it('keeps rock-pattern hidden after restore when its group is switched off', async () => {
    const { store } = await import('../../core/state.ts')
    const { setMapMode } = await import('../map-mode.ts')
    store.setState({ mode: 'local', regionId: 'bretagne', layers: { 'rock-pattern': false } })
    const map = makeMap()

    setMapMode(map as unknown as maplibregl.Map, 'national')
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      'rock-pattern__bretagne',
      'visibility',
      'none'
    )
  })
})
