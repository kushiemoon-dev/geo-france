import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { store } from '../../core/state.ts'
import { FILL_OPACITY } from '../styles.ts'
import { isolate } from '../highlight.ts'

function makeMap(existing: string[]) {
  return {
    getLayer: vi.fn((id: string) => (existing.includes(id) ? {} : undefined)),
    setPaintProperty: vi.fn(),
  }
}

const asMap = (m: ReturnType<typeof makeMap>) => m as unknown as maplibregl.Map
const target = { prop: 'AGE_UNIT' as const, value: 'carbonifere' }

describe('isolate', () => {
  beforeEach(() => store.setState({ mode: 'national', regionId: 'bretagne' }))

  it('dims every other value on the fill and the rock pattern', () => {
    const map = makeMap(['geology-fill__bretagne', 'rock-pattern__bretagne'])
    isolate(asMap(map), target)
    const match = ['==', ['get', 'AGE_UNIT'], 'carbonifere']
    expect(map.setPaintProperty).toHaveBeenCalledWith('geology-fill__bretagne', 'fill-opacity', [
      'case',
      match,
      0.95,
      0.08,
    ])
    expect(map.setPaintProperty).toHaveBeenCalledWith('rock-pattern__bretagne', 'fill-opacity', [
      'case',
      match,
      0.5,
      0.04,
    ])
  })

  it('restores the normal opacities with null', () => {
    const map = makeMap(['geology-fill__bretagne', 'rock-pattern__bretagne'])
    isolate(asMap(map), null)
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      'geology-fill__bretagne',
      'fill-opacity',
      FILL_OPACITY
    )
    expect(map.setPaintProperty).toHaveBeenCalledWith('rock-pattern__bretagne', 'fill-opacity', 0.5)
  })

  it('touches every loaded region in the France view and skips the missing ones', () => {
    store.setState({ regionId: 'france' })
    const map = makeMap(['geology-fill__bretagne', 'geology-fill__grand-est'])
    isolate(asMap(map), target)
    const ids = map.setPaintProperty.mock.calls.map((c) => c[0])
    expect(ids).toEqual(['geology-fill__bretagne', 'geology-fill__grand-est'])
  })

  it('keeps the formations hidden when the user turned them off', () => {
    store.setState({ layers: { 'geology-fill': false } })
    const map = makeMap(['geology-fill__bretagne', 'rock-pattern__bretagne'])
    isolate(asMap(map), null)
    expect(map.setPaintProperty).toHaveBeenCalledWith('geology-fill__bretagne', 'fill-opacity', 0)
    map.setPaintProperty.mockClear()
    isolate(asMap(map), target)
    expect(map.setPaintProperty).not.toHaveBeenCalled()
    store.setState({ layers: { 'geology-fill': true } })
  })

  it('does nothing in local mode', () => {
    store.setState({ mode: 'local' })
    const map = makeMap(['geology-fill__bretagne'])
    isolate(asMap(map), target)
    expect(map.setPaintProperty).not.toHaveBeenCalled()
  })

  it('does nothing on a raster territory', () => {
    store.setState({ regionId: 'reunion' })
    const map = makeMap(['geology-fill__bretagne'])
    isolate(asMap(map), target)
    expect(map.setPaintProperty).not.toHaveBeenCalled()
  })
})
