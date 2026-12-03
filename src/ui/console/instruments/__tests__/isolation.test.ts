import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const isolate = vi.fn()
vi.mock('../../../../map/highlight.ts', () => ({ isolate: (...a: unknown[]) => isolate(...a) }))

import { store } from '../../../../core/state.ts'
import { bus } from '../../../../core/events.ts'
import {
  previewIsolation,
  restoreIsolation,
  toggleIsolation,
  sameTarget,
  setupIsolationReset,
} from '../isolation.ts'

const map = {} as maplibregl.Map
const carb = { prop: 'AGE_UNIT' as const, value: 'carbonifere' }
const quat = { prop: 'AGE_UNIT' as const, value: 'quaternaire' }

describe('isolation', () => {
  beforeEach(() => {
    isolate.mockClear()
    store.setState({ isolated: null })
  })

  it('compares targets by property and value', () => {
    expect(sameTarget(carb, { ...carb })).toBe(true)
    expect(sameTarget(carb, quat)).toBe(false)
    expect(sameTarget(null, carb)).toBe(false)
    expect(sameTarget(null, null)).toBe(false)
  })

  it('previews a target on hover without storing it', () => {
    previewIsolation(map, carb)
    expect(isolate).toHaveBeenCalledWith(map, carb)
    expect(store.getState().isolated).toBeNull()
  })

  it('returns to the kept isolation when the hover ends', () => {
    store.setState({ isolated: quat })
    restoreIsolation(map)
    expect(isolate).toHaveBeenCalledWith(map, quat)
    store.setState({ isolated: null })
    restoreIsolation(map)
    expect(isolate).toHaveBeenLastCalledWith(map, null)
  })

  it('keeps a clicked target, and lifts it on a second click', () => {
    toggleIsolation(map, carb)
    expect(store.getState().isolated).toEqual(carb)
    expect(isolate).toHaveBeenLastCalledWith(map, carb)
    toggleIsolation(map, carb)
    expect(store.getState().isolated).toBeNull()
    expect(isolate).toHaveBeenLastCalledWith(map, null)
  })

  it('switches to another target on a click elsewhere', () => {
    toggleIsolation(map, carb)
    toggleIsolation(map, quat)
    expect(store.getState().isolated).toEqual(quat)
  })

  it('lifts any isolation when the region or the mode changes', () => {
    setupIsolationReset(map)
    store.setState({ isolated: carb })
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(store.getState().isolated).toBeNull()
    expect(isolate).toHaveBeenLastCalledWith(map, null)
    store.setState({ isolated: carb })
    bus.emit('mode:change', { mode: 'local' })
    expect(store.getState().isolated).toBeNull()
  })
})
