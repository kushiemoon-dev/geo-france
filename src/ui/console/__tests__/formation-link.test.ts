// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const openFormationFeature = vi.fn()
vi.mock('../../../controls/info-panel.ts', () => ({
  openFormationFeature: (...a: unknown[]) => openFormationFeature(...a),
}))
vi.mock('../../../map/active-layers.ts', () => ({
  activeLayers: () => ['geology-fill__normandie'],
}))

import { bus } from '../../../core/events.ts'
import { restoreFormationFromHash } from '../formation-link.ts'

function makeMap(features: { properties: Record<string, unknown> }[], inside = true) {
  let idle: () => void = () => {}
  return {
    map: {
      project: () => ({ x: inside ? 100 : 5000, y: 80 }),
      getCanvas: () => ({ getBoundingClientRect: () => ({ width: 800, height: 600 }) }),
      queryRenderedFeatures: vi.fn(() => features),
      once: vi.fn((_e: string, cb: () => void) => {
        idle = cb
      }),
    } as unknown as maplibregl.Map,
    fireIdle: () => idle(),
  }
}

describe('restoreFormationFromHash', () => {
  beforeEach(() => {
    openFormationFeature.mockClear()
    history.replaceState(null, '', '/#z=12/49.28/-0.7&f=OE%20L&p=49.28/-0.7')
  })

  it('does nothing without a formation in the URL', () => {
    history.replaceState(null, '', '/#z=12/49.28/-0.7')
    const { map } = makeMap([])
    restoreFormationFromHash(map)
    bus.emit('region:loaded', { regionId: 'normandie' })
    expect(map.once).not.toHaveBeenCalled()
  })

  it('waits for the region, then for the map to be idle, then opens the sheet', () => {
    const feature = { properties: { NOTATION: 'OE L' } }
    const { map, fireIdle } = makeMap([feature])
    restoreFormationFromHash(map)
    expect(map.once).not.toHaveBeenCalled()
    bus.emit('region:loaded', { regionId: 'normandie' })
    expect(openFormationFeature).not.toHaveBeenCalled()
    fireIdle()
    expect(openFormationFeature).toHaveBeenCalledWith(map, feature, { lng: -0.7, lat: 49.28 })
  })

  it('does nothing and cleans the URL when another formation is there', () => {
    const { map, fireIdle } = makeMap([{ properties: { NOTATION: 'Fz' } }])
    restoreFormationFromHash(map)
    bus.emit('region:loaded', { regionId: 'normandie' })
    fireIdle()
    expect(openFormationFeature).not.toHaveBeenCalled()
    expect(location.hash).toBe('#z=12/49.28/-0.7')
  })

  it('does nothing when the point is outside the canvas', () => {
    const { map, fireIdle } = makeMap([{ properties: { NOTATION: 'OE L' } }], false)
    restoreFormationFromHash(map)
    bus.emit('region:loaded', { regionId: 'normandie' })
    fireIdle()
    expect(openFormationFeature).not.toHaveBeenCalled()
    expect(location.hash).toBe('#z=12/49.28/-0.7')
  })

  it('restores once only', () => {
    const { map, fireIdle } = makeMap([{ properties: { NOTATION: 'OE L' } }])
    restoreFormationFromHash(map)
    bus.emit('region:loaded', { regionId: 'normandie' })
    bus.emit('region:loaded', { regionId: 'bretagne' })
    fireIdle()
    expect(map.once).toHaveBeenCalledTimes(1)
  })
})
