import type * as maplibregl from 'maplibre-gl'
import { REGIONS, type RegionConfig } from '../../config/regions.ts'
import { store } from '../../core/state.ts'
import { SHEETS, type Sheet } from '../../config/notices.ts'
import { loadRegion } from '../../map/region-manager.ts'
import { goToPlace, goToSheet } from '../../map/navigate.ts'
import {
  missingSheetNote,
  searchPlaces,
  searchRegions,
  searchSheets,
  type Place,
} from '../../utils/place-search.ts'
import { h } from './dom.ts'
import { showTab } from './tabs.ts'
import type { ConsoleParts } from './shell.ts'

const PLACES_DELAY_MS = 220
const MAX_RESULTS = 5
const SHEETS_TITLE = 'Feuilles au 1/50 000'

interface Item {
  label: string
  detail?: string
  number?: string
  run: () => void
}

interface Group {
  title: string
  items: Item[]
  note?: string
}

const regionItem = (map: maplibregl.Map, r: RegionConfig): Item => ({
  label: r.name,
  run: () => {
    // The current region is not reloaded: picking it again reframes it.
    if (r.id === store.getState().regionId) {
      map.fitBounds(r.bounds, { padding: 40, duration: 1000 })
    } else {
      void loadRegion(map, r.id)
    }
  },
})

const regionItems = (map: maplibregl.Map, overseas: boolean): Item[] =>
  REGIONS.filter((r) => (r.wms !== undefined) === overseas).map((r) => regionItem(map, r))

const sheetItem = (map: maplibregl.Map, sheet: Sheet): Item => ({
  label: sheet.name,
  number: sheet.sheet,
  detail: 'feuille au 1/50 000',
  run: () => void goToSheet(map, sheet),
})

const placeItem = (map: maplibregl.Map, place: Place): Item => ({
  label: place.label,
  detail: place.kind,
  run: () => void goToPlace(map, place),
})

/** The search field: regions when empty, sheets at once, places from the IGN after a pause. */
export function setupSearch(
  map: maplibregl.Map,
  {
    searchInput: input,
    searchResults: results,
  }: Pick<ConsoleParts, 'searchInput' | 'searchResults'>
): void {
  let items: Item[] = []
  let cursor = -1
  let seq = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | null = null

  const render = (item: Item, index: number): HTMLElement => {
    const parts: (Node | string)[] = []
    if (item.number) parts.push(h('span', { class: 'numero' }, item.number))
    parts.push(item.label)
    if (item.detail) parts.push(h('small', {}, item.detail))
    return h(
      'button',
      {
        class: 'resultat',
        type: 'button',
        role: 'option',
        id: `resultat-${index}`,
        // Focus stays on the field; the options are reached with the arrow keys.
        tabindex: '-1',
        'aria-selected': 'false',
        'data-i': index,
      },
      ...parts
    )
  }

  const show = (groups: Group[], empty = ''): void => {
    const shown = groups.filter((g) => g.items.length > 0 || g.note)
    items = shown.flatMap((g) => g.items)
    cursor = -1
    input.removeAttribute('aria-activedescendant')
    let index = 0
    const children: Node[] = shown.flatMap((g) => [
      h('h3', {}, g.title),
      ...(g.note ? [h('p', { class: 'vide' }, g.note)] : []),
      ...g.items.map((item) => render(item, index++)),
    ])
    results.replaceChildren(...(children.length ? children : [h('p', { class: 'vide' }, empty)]))
    results.hidden = false
    input.setAttribute('aria-expanded', 'true')
  }

  const close = (): void => {
    // Whatever is still pending (pause, request) must not reopen the list.
    seq++
    clearTimeout(timer)
    controller?.abort()
    // A closed list has nothing to pick: Enter must not act on invisible results.
    items = []
    cursor = -1
    results.hidden = true
    input.setAttribute('aria-expanded', 'false')
  }

  const showRegions = (): void =>
    show([
      { title: 'Régions', items: regionItems(map, false) },
      { title: 'Outre-mer', items: regionItems(map, true) },
    ])

  const fetchPlaces = async (
    query: string,
    regions: Item[],
    sheets: Item[],
    note: string | null,
    mine: number
  ): Promise<void> => {
    controller = new AbortController()
    let places: Place[] = []
    try {
      places = await searchPlaces(query, controller.signal)
    } catch {
      // The IGN is optional: sheets stay listed, no error is shown.
    }
    if (mine !== seq) return
    show(
      [
        { title: 'Régions', items: regions },
        { title: 'Lieux', items: places.map((p) => placeItem(map, p)) },
        { title: SHEETS_TITLE, items: sheets, ...(note ? { note } : {}) },
      ],
      'Aucun lieu ni feuille à ce nom.'
    )
  }

  const update = (): void => {
    clearTimeout(timer)
    controller?.abort()
    const query = input.value.trim()
    const mine = ++seq
    if (query.length < 2) return showRegions()
    const regions = searchRegions(REGIONS, query).map((r) => regionItem(map, r))
    const sheets = searchSheets(SHEETS, query, MAX_RESULTS).map((s) => sheetItem(map, s))
    const note = missingSheetNote(SHEETS, query)
    show(
      [
        { title: 'Régions', items: regions },
        { title: SHEETS_TITLE, items: sheets, ...(note ? { note } : {}) },
      ],
      'Recherche des lieux…'
    )
    timer = setTimeout(() => void fetchPlaces(query, regions, sheets, note, mine), PLACES_DELAY_MS)
  }

  const pick = (index: number): void => {
    const item = items[index]
    if (!item) return
    showTab('vue')
    item.run()
    close()
    input.blur()
  }

  const move = (step: number): void => {
    if (items.length === 0) return
    cursor = (cursor + step + items.length) % items.length
    results.querySelectorAll<HTMLElement>('[role=option]').forEach((el, i) => {
      el.setAttribute('aria-selected', String(i === cursor))
      if (i === cursor) {
        input.setAttribute('aria-activedescendant', el.id)
        // Scroll the list itself: scrollIntoView would also move hidden ancestors.
        const top = el.offsetTop
        const bottom = top + el.offsetHeight
        if (top < results.scrollTop) results.scrollTop = top
        else if (bottom > results.scrollTop + results.clientHeight) {
          results.scrollTop = bottom - results.clientHeight
        }
      }
    })
  }

  input.addEventListener('input', update)
  input.addEventListener('focus', update)
  input.addEventListener('blur', close)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // Only claim the key when it closes the list: otherwise it closes the drawer.
      if (!results.hidden) e.preventDefault()
      close()
    } else if (e.key === 'Enter') {
      pick(Math.max(cursor, 0))
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      move(e.key === 'ArrowDown' ? 1 : -1)
    }
  })
  // Keep the focus in the field until the click is handled.
  results.addEventListener('mousedown', (e) => e.preventDefault())
  results.addEventListener('click', (e) => {
    const index = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i
    if (index !== undefined) pick(Number(index))
  })
}
