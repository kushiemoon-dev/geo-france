// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const isolate = vi.fn()
vi.mock('../../../map/highlight.ts', () => ({ isolate: (...a: unknown[]) => isolate(...a) }))

import { store } from '../../../core/state.ts'
import { bus } from '../../../core/events.ts'
import { setupPupitre, setPupitreOpen, togglePupitre } from '../pupitre.ts'

let pupitre: HTMLElement
let toggle: HTMLButtonElement
let close: HTMLButtonElement
let map: { resize: ReturnType<typeof vi.fn> }

function setup(): void {
  document.body.innerHTML =
    '<input id="q"><textarea id="t"></textarea><button id="x">x</button>' +
    '<section class="pupitre"><button class="pupitre-fermer">Fermer</button><div id="tile"><button id="in">i</button></div></section>' +
    '<button id="toggle" type="button"></button>'
  pupitre = document.querySelector<HTMLElement>('.pupitre')!
  toggle = document.getElementById('toggle') as HTMLButtonElement
  close = document.querySelector<HTMLButtonElement>('.pupitre-fermer')!
  map = { resize: vi.fn() }
  setupPupitre(map as unknown as maplibregl.Map, { pupitre, pupitreToggle: toggle })
}

const key = (
  k: string,
  init: KeyboardEventInit = {},
  target: Element = document.body
): KeyboardEvent => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(e)
  return e
}

describe('pupitre', () => {
  beforeEach(() => {
    localStorage.clear()
    isolate.mockClear()
    store.setState({ isolated: null, pupitreOpen: false, tab: 'vue' })
    setup()
  })

  it('is closed on a first visit', () => {
    expect(document.body.dataset.pupitre).toBe('ferme')
    expect(pupitre.hidden).toBe(true)
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(store.getState().pupitreOpen).toBe(false)
  })

  it('opens and closes from the button and the close button, resizing the map', () => {
    toggle.click()
    expect(store.getState().pupitreOpen).toBe(true)
    expect(pupitre.hidden).toBe(false)
    expect(document.body.dataset.pupitre).toBe('ouvert')
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(map.resize).toHaveBeenCalled()
    close.click()
    expect(store.getState().pupitreOpen).toBe(false)
    expect(pupitre.hidden).toBe(true)
  })

  it('announces the change', () => {
    const seen: boolean[] = []
    const on = (e: { open: boolean }) => seen.push(e.open)
    bus.on('pupitre:change', on)
    setPupitreOpen(true)
    togglePupitre()
    bus.off('pupitre:change', on)
    expect(seen).toEqual([true, false])
  })

  it('remembers the choice across a new setup', () => {
    setPupitreOpen(true)
    expect(localStorage.getItem('geo-pupitre')).toBe('ouvert')
    setup()
    expect(store.getState().pupitreOpen).toBe(true)
    expect(pupitre.hidden).toBe(false)
  })

  it('stays closed without error when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => setup()).not.toThrow()
    expect(store.getState().pupitreOpen).toBe(false)
    expect(() => setPupitreOpen(true)).not.toThrow()
    vi.restoreAllMocks()
  })

  it('gives the focus back to the button when it closes with the focus inside', () => {
    setPupitreOpen(true)
    document.getElementById('in')!.focus()
    setPupitreOpen(false)
    expect(document.activeElement).toBe(toggle)
  })

  describe('S key', () => {
    it('toggles the panel and prevents the default', () => {
      const e = key('s')
      expect(store.getState().pupitreOpen).toBe(true)
      expect(e.defaultPrevented).toBe(true)
      key('S')
      expect(store.getState().pupitreOpen).toBe(false)
    })

    it('does nothing in a field, with a modifier, or on repeat', () => {
      key('s', {}, document.getElementById('q')!)
      key('s', {}, document.getElementById('t')!)
      key('s', { ctrlKey: true })
      key('s', { altKey: true })
      key('s', { metaKey: true })
      key('s', { repeat: true })
      expect(store.getState().pupitreOpen).toBe(false)
    })
  })

  describe('Escape', () => {
    const kept = { prop: 'AGE_UNIT' as const, value: 'carbonifere' }

    it('lifts a kept isolation first, then closes the panel', () => {
      setPupitreOpen(true)
      store.setState({ isolated: kept })
      const first = key('Escape')
      expect(store.getState().isolated).toBeNull()
      expect(store.getState().pupitreOpen).toBe(true)
      expect(first.defaultPrevented).toBe(true)
      key('Escape')
      expect(store.getState().pupitreOpen).toBe(false)
    })

    it('does nothing when it was already handled, or when everything is closed', () => {
      setPupitreOpen(true)
      const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      e.preventDefault()
      document.body.dispatchEvent(e)
      expect(store.getState().pupitreOpen).toBe(true)
      setPupitreOpen(false)
      const none = key('Escape')
      expect(none.defaultPrevented).toBe(false)
    })
  })
})
