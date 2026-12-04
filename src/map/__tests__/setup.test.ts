import { describe, it, expect, vi, beforeEach } from 'vitest'

const created: { options: Record<string, unknown>; map: Record<string, unknown> }[] = []

vi.mock('maplibre-gl', () => ({
  setWorkerUrl: vi.fn(),
  addProtocol: vi.fn(),
  Map: class {
    dragRotate = { disable: vi.fn() }
    touchZoomRotate = { disableRotation: vi.fn() }
    keyboard = { disableRotation: vi.fn() }
    constructor(options: Record<string, unknown>) {
      created.push({ options, map: this as unknown as Record<string, unknown> })
    }
  },
}))
vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url', () => ({ default: '/worker.js' }))
vi.mock('pmtiles', () => ({
  Protocol: class {
    tile = vi.fn()
  },
}))

import { createMap } from '../setup.ts'

describe('createMap', () => {
  beforeEach(() => {
    created.length = 0
  })

  it('keeps the map north-up: there is no compass button to undo a rotation', () => {
    createMap('map')
    const { options, map } = created[0]!
    expect(options.maxPitch).toBe(0)
    expect((map.dragRotate as { disable: () => void }).disable).toHaveBeenCalled()
    expect(
      (map.touchZoomRotate as { disableRotation: () => void }).disableRotation
    ).toHaveBeenCalled()
    expect((map.keyboard as { disableRotation: () => void }).disableRotation).toHaveBeenCalled()
  })

  it('allows zooming out far enough to frame all of France in the map above the instrument panel', () => {
    createMap('map')
    expect(created[0]!.options.minZoom).toBeLessThanOrEqual(4)
  })

  it('keeps the view in the URL hash, under the name z', () => {
    createMap('map')
    expect(created[0]!.options.hash).toBe('z')
  })

  it('adds no built-in navigation or scale control', () => {
    createMap('map')
    expect(created[0]!.map.addControl).toBeUndefined()
  })
})
