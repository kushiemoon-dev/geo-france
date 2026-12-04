// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const startViewEmitter = vi.fn()
vi.mock('../view-emitter.ts', () => ({ startViewEmitter: (m: unknown) => startViewEmitter(m) }))

const setupSearch = vi.fn()
vi.mock('../search.ts', () => ({ setupSearch: (...a: unknown[]) => setupSearch(...a) }))

const setupSettingsPage = vi.fn()
vi.mock('../settings-page.ts', () => ({
  setupSettingsPage: (...a: unknown[]) => setupSettingsPage(...a),
}))

const setupInstruments = vi.fn()
vi.mock('../instruments/index.ts', () => ({
  setupInstruments: (...a: unknown[]) => setupInstruments(...a),
}))

const setupSheetsPage = vi.fn()
vi.mock('../sheets-page.ts', () => ({
  setupSheetsPage: (...a: unknown[]) => setupSheetsPage(...a),
}))

const setupFormationPage = vi.fn()
vi.mock('../formation-page.ts', () => ({
  setupFormationPage: (...a: unknown[]) => setupFormationPage(...a),
}))

const setupMapNote = vi.fn()
vi.mock('../map-note.ts', () => ({ setupMapNote: (...a: unknown[]) => setupMapNote(...a) }))

import { setupConsole, TILE_IDS } from '../shell.ts'

function makeMap() {
  return { zoomIn: vi.fn(), zoomOut: vi.fn(), resize: vi.fn() }
}

describe('setupConsole', () => {
  let map: ReturnType<typeof makeMap>
  let parts: ReturnType<typeof setupConsole>

  beforeEach(() => {
    document.body.removeAttribute('data-tab')
    document.body.innerHTML =
      '<main id="map"><div class="maplibregl-canvas-container"></div></main>'
    map = makeMap()
    startViewEmitter.mockClear()
    parts = setupConsole(map as unknown as maplibregl.Map)
  })

  it('puts the top bar, zoom buttons and drawer over the map', () => {
    const mapEl = document.getElementById('map')!
    expect(mapEl.querySelector('header.haut')).not.toBeNull()
    expect(mapEl.querySelector('.zoom')).not.toBeNull()
    expect(mapEl.querySelector('aside.pages')).not.toBeNull()
    expect(mapEl.querySelector('#note-carte')).not.toBeNull()
  })

  it('puts the top bar before the map canvas in the tab order', () => {
    const mapEl = document.getElementById('map')!
    const canvas = mapEl.querySelector('.maplibregl-canvas-container')!
    for (const overlay of ['header.haut', '.zoom', 'aside.pages']) {
      const position = mapEl.querySelector(overlay)!.compareDocumentPosition(canvas)
      expect(position & Node.DOCUMENT_POSITION_FOLLOWING, overlay).toBeTruthy()
    }
  })

  it('builds the search combobox with its listbox', () => {
    const input = document.getElementById('q') as HTMLInputElement
    expect(input.getAttribute('role')).toBe('combobox')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(input.getAttribute('aria-controls')).toBe('resultats')
    expect(document.getElementById('resultats')?.getAttribute('role')).toBe('listbox')
    // A scrollable list would otherwise take focus in Chromium, then vanish when the field blurs.
    expect(document.getElementById('resultats')?.getAttribute('tabindex')).toBe('-1')
    expect(document.querySelector('label[for="q"]')?.textContent).toMatch(/Chercher/)
  })

  it('offers the Feuilles and Réglages tabs', () => {
    const tabs = [...document.querySelectorAll<HTMLElement>('[role=tab]')]
    expect(tabs.map((t) => t.dataset.tabTarget)).toEqual(['feuilles', 'reglages'])
    expect(tabs[0]!.textContent).toContain('Feuilles')
    expect(tabs[1]!.textContent).toBe('Réglages')
    expect(tabs.every((t) => t.getAttribute('aria-selected') === 'false')).toBe(true)
  })

  it('wires the labelled zoom buttons to the map', () => {
    document.querySelector<HTMLElement>('[aria-label="Zoomer"]')!.click()
    document.querySelector<HTMLElement>('[aria-label="Dézoomer"]')!.click()
    expect(map.zoomIn).toHaveBeenCalledTimes(1)
    expect(map.zoomOut).toHaveBeenCalledTimes(1)
  })

  it('adds a panel button to the zoom controls and a close button to the panel', () => {
    const button = document.querySelector<HTMLButtonElement>('.zoom button[aria-pressed]')!
    expect(button.getAttribute('aria-label')).toBe('Panneau d’analyse')
    expect(button.getAttribute('title')).toBe('Panneau d’analyse (S)')
    expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(parts.pupitreToggle).toBe(button)
    const close = document.querySelector('section.pupitre')!.firstElementChild!
    expect(close.className).toBe('pupitre-fermer')
    expect(close.getAttribute('aria-label')).toBe('Fermer le panneau d’analyse')
  })

  it('starts with the panel closed', () => {
    expect(document.body.dataset.pupitre).toBe('ferme')
    expect(document.querySelector<HTMLElement>('section.pupitre')!.hidden).toBe(true)
  })

  it('creates the three drawer pages', () => {
    const pages = [...document.querySelectorAll<HTMLElement>('aside.pages [data-page]')]
    expect(pages.map((p) => p.dataset.page)).toEqual(['feuilles', 'reglages', 'fiche'])
    expect(parts.pages.formation.getAttribute('tabindex')).toBe('-1')
  })

  it('creates the instrument panel outside the map with seven titled tiles in order', () => {
    const pupitre = document.querySelector<HTMLElement>('section.pupitre')!
    expect(pupitre.parentElement).toBe(document.body)
    expect(pupitre.getAttribute('role')).toBe('region')
    expect(pupitre.getAttribute('aria-label')).toBe('Instruments')
    expect(pupitre.getAttribute('tabindex')).toBe('0')
    const tiles = [...pupitre.querySelectorAll<HTMLElement>('[data-tile]')]
    expect(tiles.map((t) => t.dataset.tile)).toEqual([
      'probe',
      'ages',
      'dips',
      'faults',
      'formations',
      'rocks',
      'position',
    ])
    expect([...TILE_IDS]).toEqual(tiles.map((t) => t.dataset.tile))
    expect(tiles.map((t) => t.querySelector('h2')!.textContent)).toEqual([
      'Sous le curseur',
      'Âges dans la vue',
      'Pendages',
      'Failles',
      'Formations dominantes',
      'Types de roche',
      'Position',
    ])
  })

  it('exposes each tile with its title and empty body', () => {
    for (const id of TILE_IDS) {
      const tile = parts.tiles[id]
      expect(tile.root.dataset.tile).toBe(id)
      expect(tile.body.children).toHaveLength(0)
      expect(tile.title.tagName).toBe('H2')
    }
  })

  it('wires the search field', () => {
    expect(setupSearch).toHaveBeenCalledWith(map, parts)
  })

  it('wires the map note', () => {
    expect(setupMapNote).toHaveBeenCalledWith(map, parts)
  })

  it('wires the formation page', () => {
    expect(setupFormationPage).toHaveBeenCalledWith(map, parts)
  })

  it('wires the sheets page', () => {
    expect(setupSheetsPage).toHaveBeenCalledWith(map, parts)
  })

  it('wires the instruments', () => {
    expect(setupInstruments).toHaveBeenCalledWith(map, parts)
  })

  it('wires the settings page', () => {
    expect(setupSettingsPage).toHaveBeenCalledWith(map, parts)
  })

  it('starts the single view measure on the map', () => {
    expect(startViewEmitter).toHaveBeenCalledWith(map)
  })

  it('opens and closes the drawer through the tab buttons', () => {
    const settings = document.querySelector<HTMLElement>('[data-tab-target=reglages]')!
    settings.click()
    expect(document.body.dataset.tab).toBe('reglages')
    settings.click()
    expect(document.body.dataset.tab).toBe('vue')
  })
})
