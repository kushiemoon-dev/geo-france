// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { RASTER_NOTICE } from '../../config/regions.ts'

vi.mock('../../config/notices.ts', () => ({
  SHEETS: [
    { sheet: '0002', name: 'B <b>', brgmName: 'B', url: 'u2', regions: ['x'], bbox: [5, 5, 6, 6] },
    { sheet: '0001', name: 'A', brgmName: 'A', url: 'u1', regions: ['x'], bbox: [0, 0, 2, 2] },
    { sheet: '0003', name: 'C', brgmName: 'C', url: 'u3', regions: ['y'], bbox: [50, 50, 60, 60] },
  ],
}))

import { setupNoticesPanel } from '../notices-panel.ts'

type Handler = () => void

function fakeMap(initial: [number, number, number, number]) {
  let b = initial
  const handlers: Record<string, Handler[]> = {}
  const map = {
    getBounds: () => ({
      getWest: () => b[0],
      getSouth: () => b[1],
      getEast: () => b[2],
      getNorth: () => b[3],
    }),
    on: vi.fn((evt: string, fn: Handler) => {
      handlers[evt] = [...(handlers[evt] ?? []), fn]
    }),
  }
  return {
    map: map as never,
    setBounds: (n: [number, number, number, number]) => {
      b = n
    },
    fire: (evt: string) => (handlers[evt] ?? []).forEach((h) => h()),
  }
}

const header = () => document.querySelector('.notices-header')!.textContent
const items = () => Array.from(document.querySelectorAll('.notices-item'))

describe('setupNoticesPanel', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ''
    store.setState({ regionId: 'france' })
  })
  afterEach(() => {
    vi.useRealTimers()
    store.setState({ regionId: 'france' })
  })

  it('renders the sheets in the initial view, sorted', () => {
    setupNoticesPanel(fakeMap([-1, -1, 7, 7]).map)
    expect(header()).toBe('Notices (2)')
    expect(items().map((i) => i.querySelector('a')!.getAttribute('href'))).toEqual(['u1', 'u2'])
  })

  it('updates after moveend once debounced', () => {
    const f = fakeMap([-1, -1, 7, 7])
    setupNoticesPanel(f.map)
    f.setBounds([49, 49, 70, 70])
    f.fire('moveend')
    expect(header()).toBe('Notices (2)')
    vi.advanceTimersByTime(200)
    expect(header()).toBe('Notices (1)')
  })

  it('updates immediately on region:loaded', () => {
    const f = fakeMap([-1, -1, 7, 7])
    setupNoticesPanel(f.map)
    f.setBounds([49, 49, 70, 70])
    bus.emit('region:loaded', { regionId: 'grand-est' })
    expect(header()).toBe('Notices (1)')
  })

  it('opens links safely in a new tab', () => {
    setupNoticesPanel(fakeMap([-1, -1, 7, 7]).map)
    const a = document.querySelector('.notices-item a')!
    expect(a.getAttribute('rel')).toBe('noopener noreferrer')
    expect(a.getAttribute('target')).toBe('_blank')
    expect(a.textContent).toBe('0001 - A')
  })

  it('escapes the sheet name', () => {
    setupNoticesPanel(fakeMap([-1, -1, 7, 7]).map)
    const a = items()[1]!.querySelector('a')!
    expect(a.querySelector('b')).toBeNull()
    expect(a.textContent).toBe('0002 - B <b>')
  })

  it('lists only the current region sheets outside the france view', () => {
    const f = fakeMap([-1, -1, 70, 70])
    setupNoticesPanel(f.map)
    expect(header()).toBe('Notices (3)')
    store.setState({ regionId: 'x' })
    bus.emit('region:loaded', { regionId: 'x' })
    expect(header()).toBe('Notices (2)')
    expect(items().map((i) => i.querySelector('a')!.getAttribute('href'))).toEqual(['u1', 'u2'])
    store.setState({ regionId: 'france' })
    bus.emit('region:loaded', { regionId: 'france' })
    expect(header()).toBe('Notices (3)')
  })

  it('shows the notice on a raster territory and restores the list afterwards', () => {
    const f = fakeMap([-1, -1, 7, 7])
    setupNoticesPanel(f.map)
    store.setState({ regionId: 'martinique' })
    bus.emit('region:loaded', { regionId: 'martinique' })
    expect(document.querySelector('.notices-list')!.textContent).toBe(RASTER_NOTICE)
    expect(items()).toHaveLength(0)
    f.fire('moveend')
    vi.advanceTimersByTime(200)
    expect(document.querySelector('.notices-list')!.textContent).toBe(RASTER_NOTICE)
    store.setState({ regionId: 'france' })
    bus.emit('region:loaded', { regionId: 'france' })
    expect(items()).toHaveLength(2)
  })

  it('adds the scale note for Guyane and applies at mount', () => {
    store.setState({ regionId: 'guyane' })
    setupNoticesPanel(fakeMap([-1, -1, 7, 7]).map)
    expect(document.querySelector('.notices-list')!.textContent).toBe(
      `${RASTER_NOTICE}. Échelle 1/500 000`
    )
  })
})
