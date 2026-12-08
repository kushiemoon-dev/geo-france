import type * as maplibregl from 'maplibre-gl'
import { SHEETS, type Sheet } from '../../config/notices.ts'
import { isRasterRegion, rasterNoticeText } from '../../config/regions.ts'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { goToSheet } from '../../map/navigate.ts'
import { focusSheet } from '../../map/sheets-layer.ts'
import { sheetAtCenter, sheetsInView } from '../../map/view-sheets.ts'
import { debounce } from '../../utils/debounce.ts'
import { matchesSheet, matchesSheetGap, NO_MAP_TEXT } from '../../utils/place-search.ts'
import { withSheetGaps, type SheetGap } from '../../utils/sheets-in-view.ts'
import { h } from './dom.ts'
import type { ConsoleParts } from './shell.ts'

const REFRESH_DELAY_MS = 200

function sheetRow(sheet: Sheet, current: Sheet | null): HTMLElement {
  return h(
    'li',
    { class: `feuille${sheet.sheet === current?.sheet ? ' ici' : ''}`, 'data-sheet': sheet.sheet },
    h('span', { class: 'numero' }, sheet.sheet),
    h('button', { type: 'button' }, sheet.name),
    h(
      'a',
      {
        href: sheet.url,
        target: '_blank',
        rel: 'noopener noreferrer',
        'aria-label': `Notice de la feuille ${sheet.name} (PDF)`,
      },
      'notice PDF'
    )
  )
}

// Numbers without a map between two listed sheets: plain text, no outline, no link.
const gapRow = ({ first, last }: SheetGap): HTMLElement =>
  h(
    'li',
    { class: 'sans-carte' },
    h('span', { class: 'numero' }, first === last ? first : `${first} à ${last}`),
    NO_MAP_TEXT
  )

/** The sheets and notices of the area: hover outlines one on the map, a click frames it. */
export function setupSheetsPage(
  map: maplibregl.Map,
  { pages, sheetsCount }: Pick<ConsoleParts, 'pages' | 'sheetsCount'>
): void {
  const page = pages.sheets
  const list = h('ul', { class: 'feuilles' })
  const filter = h('input', {
    type: 'search',
    id: 'filtre-feuilles',
    placeholder: 'Filtrer par nom ou numéro',
    autocomplete: 'off',
  })
  page.replaceChildren(
    h(
      'p',
      { class: 'page-aide' },
      'Survolez pour voir le contour, cliquez pour cadrer la feuille. Les notices sont servies par le site du BRGM, en http seulement.'
    ),
    h('label', { class: 'sr-only', for: 'filtre-feuilles' }, 'Filtrer les feuilles'),
    filter,
    list
  )

  let shown: readonly Sheet[] = []

  const render = (): void => {
    const { regionId } = store.getState()
    if (isRasterRegion(regionId)) {
      shown = []
      sheetsCount.textContent = ''
      list.replaceChildren(
        h('li', { class: 'reste' }, rasterNoticeText(regionId)),
        h('li', { class: 'reste' }, 'Pas de découpage au 1/50 000 pour ce territoire.')
      )
      return
    }
    const sheets = sheetsInView(map)
    const current = sheetAtCenter(map)
    const rows = withSheetGaps(SHEETS, sheets).filter((x) =>
      'numbers' in x ? matchesSheetGap(x.numbers, filter.value) : matchesSheet(x, filter.value)
    )
    shown = rows.filter((x): x is Sheet => !('numbers' in x))
    sheetsCount.textContent = String(sheets.length)
    list.replaceChildren(...rows.map((x) => ('numbers' in x ? gapRow(x) : sheetRow(x, current))))
  }

  const sheetOf = (e: Event): Sheet | undefined => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-sheet]')?.dataset.sheet
    return shown.find((s) => s.sheet === id)
  }

  list.addEventListener('mouseover', (e) => {
    const sheet = sheetOf(e)
    if (sheet) focusSheet(map, sheet.sheet)
  })
  page.addEventListener('mouseleave', () => focusSheet(map, sheetAtCenter(map)?.sheet ?? null))
  list.addEventListener('click', (e) => {
    const sheet = sheetOf(e)
    if (sheet && (e.target as HTMLElement).tagName === 'BUTTON') void goToSheet(map, sheet)
  })

  filter.addEventListener('input', render)
  map.on('moveend', debounce(render, REFRESH_DELAY_MS))
  bus.on('region:loaded', render)
  bus.on('mode:change', render)
  render()
}
