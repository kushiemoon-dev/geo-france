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
  beforeEach(() =>
    store.setState({ mode: 'national', regionId: 'bretagne', isolationDim: 'estompe' })
  )

  it('dims every other value on the fill and the rock pattern', () => {
    const map = makeMap(['geology-fill__bretagne', 'rock-pattern__bretagne'])
    isolate(asMap(map), target)
    const match = ['in', ['get', 'AGE_UNIT'], ['literal', ['carbonifere']]]
    expect(map.setPaintProperty).toHaveBeenCalledWith('geology-fill__bretagne', 'fill-opacity', [
      'case',
      match,
      0.95,
      0.15,
    ])
    expect(map.setPaintProperty).toHaveBeenCalledWith('rock-pattern__bretagne', 'fill-opacity', [
      'case',
      match,
      0.5,
      0.12,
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

  it('isolates a parent age with its sub-units', () => {
    const map = makeMap(['geology-fill__bretagne'])
    isolate(asMap(map), { prop: 'AGE_UNIT', value: 'quaternaire' })
    const expr = JSON.stringify(map.setPaintProperty.mock.calls[0]![2])
    expect(expr).toContain('"quaternaire"')
    expect(expr).toContain('"pleistocene"')
    expect(expr).toContain('"holocene"')
    expect(expr).not.toContain('"pliocene"')
  })

  it('matches a rock type on ROCK_TYPE', () => {
    const map = makeMap(['geology-fill__bretagne'])
    isolate(asMap(map), { prop: 'ROCK_TYPE', value: 'plutonique' })
    expect(map.setPaintProperty.mock.calls[0]![2]).toEqual([
      'case',
      ['==', ['get', 'ROCK_TYPE'], 'plutonique'],
      0.95,
      0.15,
    ])
  })

  it('hides the other formations and their patterns when set to invisible', () => {
    store.setState({ isolationDim: 'invisible' })
    const map = makeMap(['geology-fill__bretagne', 'rock-pattern__bretagne'])
    isolate(asMap(map), target)
    const calls = map.setPaintProperty.mock.calls
    expect((calls[0]![2] as unknown[])[3]).toBe(0)
    expect((calls[1]![2] as unknown[])[3]).toBe(0)
  })
})
