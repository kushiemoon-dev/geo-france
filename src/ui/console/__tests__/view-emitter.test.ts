import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const sampleView = vi.fn((..._a: unknown[]) => ({
  units: [],
  undated: 0,
  rocks: [],
  undatedRocks: [],
  formations: [],
  covered: 0.5,
}))
vi.mock('../../../map/view-sampler.ts', () => ({
  sampleView: (...a: unknown[]) => sampleView(...(a as [])),
}))

import { bus } from '../../../core/events.ts'
import { store } from '../../../core/state.ts'
import { startViewEmitter } from '../view-emitter.ts'

type Handler = (e?: unknown) => void

function makeMap() {
  const handlers = new Map<string, Handler>()
  const off = vi.fn()
  return {
    off,
    map: {
      on: vi.fn((event: string, h: Handler) => {
        handlers.set(event, h)
      }),
      off,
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
    store.setState({ pupitreOpen: true })
    bus.on('view:change', received)
  })

  afterEach(() => {
    stop()
    bus.off('view:change', received)
    vi.useRealTimers()
  })

  it('emits the first measure once the map has settled', async () => {
    const { map } = makeMap()
    stop = startViewEmitter(map)
    expect(received).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(received).toHaveBeenCalledTimes(1)
    expect(received.mock.calls[0]![0].covered).toBe(0.5)
  })

  it('merges a burst of moves into a single measure', async () => {
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    await vi.advanceTimersByTimeAsync(200)
    received.mockClear()
    fire('moveend')
    await vi.advanceTimersByTimeAsync(100)
    fire('moveend')
    await vi.advanceTimersByTimeAsync(100)
    expect(received).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('measures when a geology source finishes loading, not for other sources', async () => {
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    await vi.advanceTimersByTimeAsync(200)
    received.mockClear()
    fire('sourcedata', { isSourceLoaded: true, sourceId: 'osm' })
    fire('sourcedata', { isSourceLoaded: false, sourceId: 'geology-bretagne' })
    await vi.advanceTimersByTimeAsync(300)
    expect(received).not.toHaveBeenCalled()
    fire('sourcedata', { isSourceLoaded: true, sourceId: 'geology-bretagne' })
    await vi.advanceTimersByTimeAsync(300)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('measures again when the map goes idle, once symbols are placed', async () => {
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    await vi.advanceTimersByTimeAsync(200)
    received.mockClear()
    fire('idle')
    await vi.advanceTimersByTimeAsync(300)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('ignores idle events caused by repaints only, such as hovering an age', async () => {
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    await vi.advanceTimersByTimeAsync(200)
    fire('idle')
    await vi.advanceTimersByTimeAsync(300)
    received.mockClear()
    fire('idle')
    await vi.advanceTimersByTimeAsync(300)
    expect(received).not.toHaveBeenCalled()
    fire('moveend')
    await vi.advanceTimersByTimeAsync(300)
    received.mockClear()
    fire('idle')
    await vi.advanceTimersByTimeAsync(300)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('stops listening to the map as well as to the bus', async () => {
    const { map, off } = makeMap()
    const stopNow = startViewEmitter(map)
    stopNow()
    expect(off.mock.calls.map((c) => c[0]).sort()).toEqual([
      'idle',
      'moveend',
      'movestart',
      'sourcedata',
    ])
  })

  it('measures again after a region load or a mode change', async () => {
    const { map } = makeMap()
    stop = startViewEmitter(map)
    await vi.advanceTimersByTimeAsync(200)
    received.mockClear()
    bus.emit('region:loaded', { regionId: 'bretagne' })
    await vi.advanceTimersByTimeAsync(300)
    bus.emit('mode:change', { mode: 'local' })
    await vi.advanceTimersByTimeAsync(300)
    expect(received).toHaveBeenCalledTimes(2)
  })

  it('does not measure while the panel is closed, and measures once it opens', async () => {
    store.setState({ pupitreOpen: false })
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    fire('moveend')
    await vi.advanceTimersByTimeAsync(400)
    expect(sampleView).not.toHaveBeenCalled()
    expect(received).not.toHaveBeenCalled()
    store.setState({ pupitreOpen: true })
    bus.emit('pupitre:change', { open: true })
    await vi.advanceTimersByTimeAsync(300)
    expect(received).toHaveBeenCalledTimes(1)
  })

  it('does not measure when the panel closes', async () => {
    const { map } = makeMap()
    stop = startViewEmitter(map)
    await vi.advanceTimersByTimeAsync(200)
    received.mockClear()
    store.setState({ pupitreOpen: false })
    bus.emit('pupitre:change', { open: false })
    await vi.advanceTimersByTimeAsync(300)
    expect(received).not.toHaveBeenCalled()
  })

  it('does not emit the result of a measure cancelled by the next move', async () => {
    let release: (v: unknown) => void = () => {}
    sampleView.mockImplementationOnce(
      (...a: unknown[]) =>
        new Promise((resolve) => {
          release = resolve
          const signal = a[1] as AbortSignal
          signal.addEventListener('abort', () => resolve(null))
        }) as never
    )
    const { map, fire } = makeMap()
    stop = startViewEmitter(map)
    await vi.advanceTimersByTimeAsync(200)
    expect(sampleView).toHaveBeenCalledTimes(1)
    fire('movestart')
    release(null)
    await vi.advanceTimersByTimeAsync(10)
    expect(received).not.toHaveBeenCalled()
  })
})
