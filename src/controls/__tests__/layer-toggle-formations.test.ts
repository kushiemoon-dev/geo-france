// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { setupLayerToggle } from '../layer-toggle.ts'
import { store } from '../../core/state.ts'

describe('layer toggle, formations group', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    store.setState({ mode: 'national', regionId: 'bretagne', layers: {} })
  })

  it('switches the rock type layers with the formations', () => {
    const map = {
      getLayer: vi.fn(() => ({})),
      setLayoutProperty: vi.fn(),
      setPaintProperty: vi.fn(),
    }
    setupLayerToggle(map as unknown as maplibregl.Map)
    const formations = document.querySelector('.layer-toggle-item input') as HTMLInputElement
    formations.checked = false
    formations.dispatchEvent(new Event('change'))

    for (const id of ['rock-pattern__bretagne', 'rock-outline__bretagne']) {
      expect(map.setLayoutProperty).toHaveBeenCalledWith(id, 'visibility', 'none')
    }
    expect(store.getState().layers['rock-pattern']).toBe(false)
  })
})
