// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const setMapMode = vi.fn()
vi.mock('../../../map/map-mode.ts', () => ({
  setMapMode: (...a: unknown[]) => setMapMode(...a),
}))
const setSheetsVisible = vi.fn()
vi.mock('../../../map/sheets-layer.ts', () => ({
  setSheetsVisible: (...a: unknown[]) => setSheetsVisible(...a),
}))

const setPupitreOpen = vi.fn()
vi.mock('../pupitre.ts', () => ({ setPupitreOpen: (...a: unknown[]) => setPupitreOpen(...a) }))
const isolate = vi.fn()
vi.mock('../../../map/highlight.ts', () => ({ isolate: (...a: unknown[]) => isolate(...a) }))

import { store } from '../../../core/state.ts'
import { bus } from '../../../core/events.ts'
import { getTheme } from '../../theme.ts'
import { setupSettingsPage } from '../settings-page.ts'

function makeMap(existing: string[] = []) {
  return {
    getLayer: vi.fn((id: string) => (existing.includes(id) ? {} : undefined)),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
  }
}

let page: HTMLElement
let map: ReturnType<typeof makeMap>

const radio = (name: string, value: string): HTMLInputElement =>
  page.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`)!
const box = (value: string): HTMLInputElement =>
  page.querySelector<HTMLInputElement>(`input[type=checkbox][value="${value}"]`)!

function setup(): void {
  document.body.innerHTML = '<section id="p"></section>'
  page = document.getElementById('p')!
  map = makeMap(['dip-points__bretagne', 'dip-labels__bretagne'])
  setupSettingsPage(map as unknown as maplibregl.Map, { pages: { settings: page } as never })
}

describe('settings page', () => {
  beforeEach(() => {
    localStorage.clear()
    setMapMode.mockClear()
    setSheetsVisible.mockClear()
    isolate.mockClear()
    setPupitreOpen.mockClear()
    store.setState({
      pupitreOpen: false,
      isolationDim: 'estompe',
      isolated: null,
      mode: 'national',
      regionId: 'bretagne',
      layers: { 'geology-fill': true, 'formation-labels': false },
    })
    setup()
  })

  it('has the three groups', () => {
    expect([...page.querySelectorAll('legend')].map((l) => l.textContent)).toEqual([
      'Fond géologique',
      'Couches',
      'Panneau d’analyse',
      'Apparence',
    ])
  })

  describe('fond géologique', () => {
    it('offers the interactive map and the printed sheets, interactive checked', () => {
      expect(radio('fond', 'national').checked).toBe(true)
      expect(radio('fond', 'local').checked).toBe(false)
      expect(page.textContent).toContain('Carte interactive')
      expect(page.textContent).toContain('Feuilles imprimées')
    })

    it('switches the map mode', () => {
      radio('fond', 'local').click()
      expect(setMapMode).toHaveBeenCalledWith(map, 'local')
    })

    it('follows the mode when it changes elsewhere', () => {
      store.setState({ mode: 'local' })
      bus.emit('mode:change', { mode: 'local' })
      expect(radio('fond', 'local').checked).toBe(true)
    })

    it('is disabled on a raster territory, with the notice', () => {
      store.setState({ regionId: 'martinique' })
      bus.emit('region:loaded', { regionId: 'martinique' })
      expect(radio('fond', 'national').disabled).toBe(true)
      expect(radio('fond', 'local').disabled).toBe(true)
      expect(page.textContent).toContain('formations non interrogeables')
    })
  })

  describe('couches', () => {
    it('lists the six groups and the sheet grid with their stored state', () => {
      const labels = [...page.querySelectorAll('fieldset:nth-of-type(2) label')].map(
        (l) => l.textContent
      )
      expect(labels).toEqual([
        'Formations',
        'Contours',
        'Codes des formations',
        'Failles et contacts',
        'Pendages',
        'Surcharges',
        'Découpage des feuilles',
      ])
      expect(box('formations').checked).toBe(true)
      expect(box('labels').checked).toBe(false)
      expect(box('sheets').checked).toBe(true)
    })

    it('toggles a group on the map', () => {
      box('dips').click()
      expect(map.setLayoutProperty).toHaveBeenCalledWith(
        'dip-points__bretagne',
        'visibility',
        'none'
      )
      expect(store.getState().layers['dip-points']).toBe(false)
    })

    it('toggles the sheet grid', () => {
      box('sheets').click()
      expect(setSheetsVisible).toHaveBeenCalledWith(map, false)
      expect(store.getState().layers['sheets']).toBe(false)
    })

    it('disables the vector groups in printed mode but keeps the sheet grid usable', () => {
      store.setState({ mode: 'local' })
      bus.emit('mode:change', { mode: 'local' })
      expect(box('formations').disabled).toBe(true)
      expect(box('dips').disabled).toBe(true)
      expect(box('sheets').disabled).toBe(false)
    })

    it('disables every group on a raster territory', () => {
      store.setState({ regionId: 'reunion' })
      bus.emit('region:loaded', { regionId: 'reunion' })
      expect(box('formations').disabled).toBe(true)
      expect(box('sheets').disabled).toBe(true)
    })
  })

  describe('apparence', () => {
    it('offers dark and light, dark checked by default', () => {
      expect(radio('theme', 'dark').checked).toBe(true)
      expect(page.textContent).toContain('Sombre')
      expect(page.textContent).toContain('Clair')
    })

    it('applies and remembers the chosen theme', () => {
      radio('theme', 'light').click()
      expect(getTheme()).toBe('light')
      expect(document.documentElement.dataset.theme).toBe('light')
    })

    it('follows a theme change made elsewhere', () => {
      localStorage.setItem('geo-theme', 'light')
      bus.emit('theme:change', { theme: 'light' })
      expect(radio('theme', 'light').checked).toBe(true)
    })
  })

  describe('autres formations pendant l’isolation', () => {
    it('defaults to dimmed', () => {
      expect(radio('isolation', 'estompe').checked).toBe(true)
      expect(page.textContent).toContain('Estompées (15 %)')
      expect(page.textContent).toContain('Invisibles')
    })

    it('stores the choice and redraws a kept isolation at once', () => {
      const kept = { prop: 'AGE_UNIT' as const, value: 'carbonifere' }
      store.setState({ isolated: kept })
      radio('isolation', 'invisible').click()
      expect(store.getState().isolationDim).toBe('invisible')
      expect(localStorage.getItem('geo-isolation')).toBe('invisible')
      expect(isolate).toHaveBeenCalledWith(map, kept)
    })

    it('restores a stored choice at startup', () => {
      localStorage.setItem('geo-isolation', 'invisible')
      setup()
      expect(store.getState().isolationDim).toBe('invisible')
      expect(radio('isolation', 'invisible').checked).toBe(true)
    })
  })

  describe('panneau d’analyse', () => {
    it('has a checkbox that follows the panel state', () => {
      expect(box('pupitre').checked).toBe(false)
      store.setState({ pupitreOpen: true })
      bus.emit('pupitre:change', { open: true })
      expect(box('pupitre').checked).toBe(true)
    })

    it('opens and closes the panel', () => {
      box('pupitre').click()
      expect(setPupitreOpen).toHaveBeenCalledWith(true)
    })
  })
})
