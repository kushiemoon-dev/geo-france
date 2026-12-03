import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const sampleView = vi.fn(() => ({
  units: [],
  undated: 0,
  rocks: [],
  formations: [],
  covered: 0.5,
}))
vi.mock('../../../map/view-sampler.ts', () => ({ sampleView: () => sampleView() }))

import { bus } from '../../../core/events.ts'
import { startViewEmitter } from '../view-emitter.ts'

type Handler = (e?: unknown) => void

function makeMap() {
  const handlers = new Map<string, Handler>()
  return {
    map: {
      on: vi.fn((event: string, h: Handler) => {
        handlers.set(event, h)
      }),
    } as unknown as maplibregl.Map,
    fire: (event: string, arg?: unknown) => handlers.get(event)?.(arg),
  }
}

describe('startViewEmitter', () => {
  const received = vi.fn()
  let stop: () => void = () => {}

  beforeEach(() => {
    vi.useFakeTimers()
    sampleView.mockClear()
    received.mockClear()
    bus.on('view:change', received)
  })

  afterEach(() => {
    stop()
    bus.off('view:change', received)
    vi.useRealTimers()
  })

  it('emits the first measure once the map has settled', () => {
    const { map } = makeMap()
    stop = startViewEmitter(map)
    expect(received).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    expect(received).toHaveBeenCalledTimes(1)
    expect(received.mock.calls[0]![0].covered).toBe(0.5)
  })

  it('merges a burst of moves into a single measure', () => {
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    vi.advanceTimersByTime(200)
    received.mockClear()
    fire('moveend')
    vi.advanceTimersByTime(100)
    fire('moveend')
    vi.advanceTimersByTime(100)
    expect(received).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('measures when a geology source finishes loading, not for other sources', () => {
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    vi.advanceTimersByTime(200)
    received.mockClear()
    fire('sourcedata', { isSourceLoaded: true, sourceId: 'osm' })
    fire('sourcedata', { isSourceLoaded: false, sourceId: 'geology-bretagne' })
    vi.advanceTimersByTime(300)
    expect(received).not.toHaveBeenCalled()
    fire('sourcedata', { isSourceLoaded: true, sourceId: 'geology-bretagne' })
    vi.advanceTimersByTime(300)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('measures again when the map goes idle, once symbols are placed', () => {
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    vi.advanceTimersByTime(200)
    received.mockClear()
    fire('idle')
    vi.advanceTimersByTime(300)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('measures again after a region load or a mode change', () => {
    const { map } = makeMap()
    stop = startViewEmitter(map)
    vi.advanceTimersByTime(200)
    received.mockClear()
    bus.emit('region:loaded', { regionId: 'bretagne' })
    vi.advanceTimersByTime(300)
    bus.emit('mode:change', { mode: 'local' })
    vi.advanceTimersByTime(300)
    expect(received).toHaveBeenCalledTimes(2)
  })
})
