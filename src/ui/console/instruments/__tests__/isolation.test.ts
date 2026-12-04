// @vitest-environment happy-dom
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
  setIsolation,
  sameTarget,
  setupIsolationReset,
  syncPressed,
  preserveFocus,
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

  it('announces every kept or lifted isolation', () => {
    const seen: unknown[] = []
    const on = (e: { isolated: unknown }) => seen.push(e.isolated)
    bus.on('isolation:change', on)
    toggleIsolation(map, carb)
    toggleIsolation(map, carb)
    setIsolation(map, quat)
    bus.off('isolation:change', on)
    expect(seen).toEqual([carb, null, quat])
  })

  it('announces the reset on a region change', () => {
    setupIsolationReset(map)
    store.setState({ isolated: carb })
    const on = vi.fn()
    bus.on('isolation:change', on)
    bus.emit('region:loaded', { regionId: 'bretagne' })
    bus.off('isolation:change', on)
    expect(on).toHaveBeenCalledWith({ isolated: null })
  })

  it('switches to another target on a click elsewhere', () => {
    toggleIsolation(map, carb)
    toggleIsolation(map, quat)
    expect(store.getState().isolated).toEqual(quat)
  })

  it('leaves the map alone on a region or mode change when nothing is isolated', () => {
    setupIsolationReset(map)
    isolate.mockClear()
    store.setState({ isolated: null })
    bus.emit('region:loaded', { regionId: 'bretagne' })
    bus.emit('mode:change', { mode: 'national' })
    expect(isolate).not.toHaveBeenCalled()
  })

  it('syncs the pressed state of the buttons in place, without rebuilding them', () => {
    document.body.innerHTML =
      '<ul class="l"><li><button data-unit="carbonifere"></button></li><li><button data-unit="quaternaire"></button></li></ul>'
    const list = document.querySelector<HTMLElement>('.l')!
    const first = list.querySelector('button')!
    store.setState({ isolated: carb })
    syncPressed(list, 'AGE_UNIT', 'unit')
    expect(first.getAttribute('aria-pressed')).toBe('true')
    expect(list.querySelectorAll('[aria-pressed=false]')).toHaveLength(1)
    expect(list.classList.contains('isole')).toBe(true)
    store.setState({ isolated: null })
    syncPressed(list, 'AGE_UNIT', 'unit')
    expect(first.getAttribute('aria-pressed')).toBe('false')
    expect(list.classList.contains('isole')).toBe(false)
    expect(list.querySelector('button')).toBe(first)
  })

  it('refocuses the matching button after the list is rebuilt', () => {
    document.body.innerHTML =
      '<div id="b"><button data-unit="a"></button><button data-unit="b"></button></div>'
    const root = document.getElementById('b')!
    root.querySelectorAll('button')[1]!.focus()
    preserveFocus(root, 'unit', () => {
      root.innerHTML = '<button data-unit="a"></button><button data-unit="b"></button>'
    })
    expect(document.activeElement).toBe(root.querySelectorAll('button')[1])
  })

  it('does not steal focus from elsewhere when rebuilding', () => {
    document.body.innerHTML = '<input id="q"><div id="b"><button data-unit="a"></button></div>'
    const root = document.getElementById('b')!
    document.getElementById('q')!.focus()
    preserveFocus(root, 'unit', () => {
      root.innerHTML = '<button data-unit="a"></button>'
    })
    expect(document.activeElement).toBe(document.getElementById('q'))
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
