// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const focusSheet = vi.fn()
vi.mock('../../../../map/sheets-layer.ts', () => ({
  focusSheet: (...a: unknown[]) => focusSheet(...a),
}))
const goToSheet = vi.fn()
vi.mock('../../../../map/navigate.ts', () => ({ goToSheet: (...a: unknown[]) => goToSheet(...a) }))
const setMapMode = vi.fn()
vi.mock('../../../../map/map-mode.ts', () => ({
  setMapMode: (...a: unknown[]) => setMapMode(...a),
}))

import { store } from '../../../../core/state.ts'
import { bus } from '../../../../core/events.ts'
import type { TileParts } from '../../shell.ts'
import { setupPosition } from '../position.ts'

type Handler = () => void

function makeMap(view: { lng: number; lat: number; zoom: number }) {
  const handlers = new Map<string, Handler>()
  const state = { ...view }
  const map = {
    on: vi.fn((event: string, h: Handler) => void handlers.set(event, h)),
    getCenter: () => ({ lng: state.lng, lat: state.lat }),
    getZoom: () => state.zoom,
    getBounds: () => ({
      getWest: () => state.lng - 0.3,
      getSouth: () => state.lat - 0.2,
      getEast: () => state.lng + 0.3,
      getNorth: () => state.lat + 0.2,
    }),
  } as unknown as maplibregl.Map
  return {
    map,
    move: (next: Partial<typeof state>) => {
      Object.assign(state, next)
      handlers.get('move')?.()
    },
  }
}

const CARHAIX = { lng: -3.5616, lat: 48.2686, zoom: 12 }
let tile: TileParts

function setup(view = CARHAIX) {
  const root = document.createElement('div')
  tile = { root, title: document.createElement('h2'), body: document.createElement('div') }
  root.append(tile.title, tile.body)
  const m = makeMap(view)
  setupPosition(m.map, tile)
  return m
}
const text = (selector: string): string => tile.body.querySelector(selector)!.textContent!
const action = (label: string): HTMLElement =>
  [...tile.body.querySelectorAll<HTMLElement>('.actions > *')].find((a) => a.textContent === label)!

describe('position instrument', () => {
  beforeEach(() => {
    focusSheet.mockClear()
    goToSheet.mockClear()
    setMapMode.mockClear()
    store.setState({ mode: 'national', regionId: 'bretagne' })
  })

  it('shows a scale bar and its length, without a 1 : N ratio', () => {
    setup()
    expect(tile.body.textContent).not.toContain('1 :')
    expect(tile.body.querySelector('.echelle-grande')).toBeNull()
    expect(text('.echelle-km')).toMatch(/^\d+ (m|km)$/)
    expect(tile.body.querySelector<HTMLElement>('.echelle-barre')!.style.width).toMatch(/px$/)
  })

  it('names the printed sheet under the centre from zoom 9.6 and outlines it', () => {
    setup()
    expect(text('.feuille-num')).toBe('Feuille 0277')
    expect(text('strong')).toBe('Carhaix-Plouguer')
    expect(focusSheet).toHaveBeenLastCalledWith(expect.anything(), '0277')
  })

  it('offers the PDF notice, framing and the printed map', () => {
    setup()
    const pdf = action('Notice PDF') as HTMLAnchorElement
    expect(pdf.getAttribute('target')).toBe('_blank')
    expect(pdf.getAttribute('rel')).toBe('noopener noreferrer')
    expect(pdf.getAttribute('href')).toMatch(/^http/)
    action('Cadrer').click()
    expect(goToSheet).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ sheet: '0277' })
    )
    action('Feuille imprimée').click()
    expect(setMapMode).toHaveBeenCalledWith(expect.anything(), 'local')
  })

  it('offers to come back to the interactive map in printed mode', () => {
    store.setState({ mode: 'local' })
    setup()
    action('Carte interactive').click()
    expect(setMapMode).toHaveBeenCalledWith(expect.anything(), 'national')
  })

  it('counts the sheets and names the region when zoomed out', () => {
    setup({ ...CARHAIX, zoom: 8 })
    expect(text('.feuille-num')).toMatch(/^\d+ feuilles? au 1\/50 000$/)
    expect(text('strong')).toBe('Bretagne')
    expect(focusSheet).toHaveBeenLastCalledWith(expect.anything(), null)
    expect(tile.body.querySelector('.actions')).toBeNull()
  })

  it('follows the map when it moves', () => {
    const { move } = setup({ ...CARHAIX, zoom: 8 })
    move({ zoom: 12 })
    expect(text('.feuille-num')).toBe('Feuille 0277')
  })

  it('refreshes when the region or the mode changes', () => {
    setup()
    store.setState({ regionId: 'normandie' })
    bus.emit('region:loaded', { regionId: 'normandie' })
    expect(text('.feuille-num')).toBe('Feuille 0277')
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    expect(action('Carte interactive')).toBeDefined()
  })

  it('shows no sheet on a raster territory', () => {
    store.setState({ regionId: 'martinique' })
    setup({ lng: -61, lat: 14.6, zoom: 11 })
    expect(text('strong')).toBe('Martinique')
    expect(tile.body.querySelector('.actions')).toBeNull()
    expect(focusSheet).toHaveBeenLastCalledWith(expect.anything(), null)
  })
})
