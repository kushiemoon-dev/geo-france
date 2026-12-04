import type * as maplibregl from 'maplibre-gl'
import { h } from './dom.ts'
import { initTabs } from './tabs.ts'
import { startViewEmitter } from './view-emitter.ts'
import { setupSearch } from './search.ts'
import { setupSettingsPage } from './settings-page.ts'
import { setupMapNote } from './map-note.ts'
import { setupSheetsPage } from './sheets-page.ts'
import { setupFormationPage } from './formation-page.ts'
import { setupInstruments } from './instruments/index.ts'
import { setupPupitre } from './pupitre.ts'
import { setupIsolationBadge } from './isolation-badge.ts'

export const TILE_IDS = [
  'probe',
  'ages',
  'dips',
  'faults',
  'formations',
  'rocks',
  'position',
] as const
export type TileId = (typeof TILE_IDS)[number]

const TILE_TITLES: Readonly<Record<TileId, string>> = {
  probe: 'Sous le curseur',
  ages: 'Âges dans la vue',
  dips: 'Pendages',
  faults: 'Failles',
  formations: 'Formations dominantes',
  rocks: 'Types de roche',
  position: 'Position',
}

export interface TileParts {
  root: HTMLElement
  title: HTMLElement
  body: HTMLElement
}

export interface ConsoleParts {
  note: HTMLElement
  searchInput: HTMLInputElement
  searchResults: HTMLElement
  sheetsCount: HTMLElement
  drawer: HTMLElement
  pages: { sheets: HTMLElement; settings: HTMLElement; formation: HTMLElement }
  pupitre: HTMLElement
  pupitreToggle: HTMLButtonElement
  tiles: Readonly<Record<TileId, TileParts>>
}

function buildTile(id: TileId, index: number): TileParts {
  const title = h('h2', { class: 'instrument-title' }, TILE_TITLES[id])
  const body = h('div', { class: 'instrument-body' })
  const root = h(
    'div',
    { class: `instrument i-${id}`, 'data-tile': id, style: `--n:${index}` },
    title,
    body
  )
  return { root, title, body }
}

function buildTopBar(): {
  header: HTMLElement
  input: HTMLInputElement
  results: HTMLElement
  count: HTMLElement
} {
  const input = h('input', {
    id: 'q',
    type: 'search',
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder: 'Chercher un lieu, une feuille',
    role: 'combobox',
    'aria-expanded': 'false',
    'aria-controls': 'resultats',
    'aria-autocomplete': 'list',
  })
  const results = h('div', {
    id: 'resultats',
    class: 'resultats',
    role: 'listbox',
    tabindex: '-1',
    hidden: true,
  })
  const count = h('span', { id: 'nb-feuilles' })
  const tab = (target: string, ...label: (Node | string)[]): HTMLElement =>
    h(
      'button',
      { type: 'button', role: 'tab', 'data-tab-target': target, 'aria-selected': 'false' },
      ...label
    )
  const header = h(
    'header',
    { class: 'haut' },
    h(
      'a',
      { class: 'marque', href: '#', 'aria-label': 'GeoFrance, carte géologique de la France' },
      'GeoFrance'
    ),
    h(
      'div',
      { class: 'recherche', role: 'search' },
      h(
        'label',
        { class: 'sr-only', for: 'q' },
        'Chercher une commune, un lieu-dit, une feuille ou une région'
      ),
      input,
      results
    ),
    h(
      'div',
      { class: 'onglets', role: 'tablist', 'aria-label': 'Feuilles et réglages' },
      tab('feuilles', 'Feuilles ', count),
      tab('reglages', 'Réglages')
    )
  )
  return { header, input, results, count }
}

function buildDrawer(): { drawer: HTMLElement; pages: ConsoleParts['pages'] } {
  const sheets = h('section', { class: 'page', 'data-page': 'feuilles' })
  const settings = h('section', { class: 'page page-reglages', 'data-page': 'reglages' })
  const formation = h('article', {
    class: 'page',
    'data-page': 'fiche',
    id: 'fiche',
    tabindex: '-1',
  })
  const drawer = h(
    'aside',
    { class: 'pages', 'aria-label': 'Feuilles, réglages et fiche' },
    sheets,
    settings,
    formation
  )
  return { drawer, pages: { sheets, settings, formation } }
}

/** Mounts the console around the map: top bar and drawer over it, instrument panel below. */
export function setupConsole(map: maplibregl.Map): ConsoleParts {
  const mapEl = document.getElementById('map')!
  const note = h('p', {
    class: 'note-carte',
    id: 'note-carte',
    'aria-live': 'polite',
    hidden: true,
  })
  const { header, input, results, count } = buildTopBar()
  const pupitreToggle = h('button', {
    type: 'button',
    'aria-label': 'Panneau d’analyse',
    'aria-pressed': 'false',
    title: 'Panneau d’analyse (S)',
  })
  // Three bars of different heights: a small histogram.
  pupitreToggle.innerHTML =
    '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M2 9h4v7H2zM7 3h4v13H7zM12 6h4v10h-4z"/></svg>'
  const zoom = h(
    'div',
    { class: 'zoom' },
    h('button', { type: 'button', 'aria-label': 'Zoomer' }, '+'),
    h('button', { type: 'button', 'aria-label': 'Dézoomer' }, '−'),
    pupitreToggle
  )
  zoom.children[0]!.addEventListener('click', () => map.zoomIn())
  zoom.children[1]!.addEventListener('click', () => map.zoomOut())
  const { drawer, pages } = buildDrawer()
  // Before the canvas: search, tabs and zoom come first in the tab order.
  mapEl.prepend(note, header, zoom, drawer)

  const tiles = Object.fromEntries(TILE_IDS.map((id, i) => [id, buildTile(id, i)])) as Record<
    TileId,
    TileParts
  >
  const pupitre = h(
    'section',
    { class: 'pupitre', role: 'region', 'aria-label': 'Instruments', tabindex: '0', hidden: true },
    h(
      'button',
      { class: 'pupitre-fermer', type: 'button', 'aria-label': 'Fermer le panneau d’analyse' },
      'Fermer'
    ),
    ...TILE_IDS.map((id) => tiles[id].root)
  )
  document.body.append(pupitre)

  initTabs(header.querySelector<HTMLElement>('[role=tablist]')!, drawer)
  startViewEmitter(map)

  const parts: ConsoleParts = {
    note,
    searchInput: input,
    searchResults: results,
    sheetsCount: count,
    drawer,
    pages,
    pupitre,
    pupitreToggle,
    tiles,
  }
  setupPupitre(map, parts)
  setupIsolationBadge(map, mapEl)
  setupSearch(map, parts)
  setupSettingsPage(map, parts)
  setupMapNote(map, parts)
  setupSheetsPage(map, parts)
  setupFormationPage(map, parts)
  setupInstruments(map, parts)
  return parts
}
