// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const isolate = vi.fn()
vi.mock('../../../map/highlight.ts', () => ({ isolate: (...a: unknown[]) => isolate(...a) }))

import { store } from '../../../core/state.ts'
import { setIsolation } from '../instruments/isolation.ts'
import { setupIsolationBadge } from '../isolation-badge.ts'

const map = {} as maplibregl.Map
let badge: HTMLElement

function setup(): void {
  document.body.innerHTML = '<div id="map"></div>'
  setupIsolationBadge(map, document.getElementById('map')!)
  badge = document.querySelector<HTMLElement>('#map .pastille-isolation')!
}

describe('isolation badge', () => {
  beforeEach(() => {
    store.setState({ isolated: null })
    setup()
  })

  it('is hidden at the start and announces itself politely', () => {
    expect(badge.hidden).toBe(true)
    expect(badge.getAttribute('role')).toBe('status')
  })

  it('names a kept age without its parenthesis', () => {
    setIsolation(map, { prop: 'AGE_UNIT', value: 'quaternaire' })
    expect(badge.hidden).toBe(false)
    expect(badge.textContent).toContain('Isolé : Quaternaire')
    setIsolation(map, { prop: 'AGE_UNIT', value: 'brioverien' })
    expect(badge.textContent).toContain('Isolé : Briovérien')
    expect(badge.textContent).not.toContain('(')
  })

  it('names a kept rock type', () => {
    setIsolation(map, { prop: 'ROCK_TYPE', value: 'impact' })
    expect(badge.textContent).toContain('Isolé : Impact')
  })

  it('lifts the isolation from a keyboard-reachable button', () => {
    setIsolation(map, { prop: 'ROCK_TYPE', value: 'impact' })
    const button = badge.querySelector<HTMLButtonElement>('button')!
    expect(button.type).toBe('button')
    expect(button.textContent).toBe('Lever l’isolation')
    button.click()
    expect(store.getState().isolated).toBeNull()
    expect(badge.hidden).toBe(true)
  })
})
