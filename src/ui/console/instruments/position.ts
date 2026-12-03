import type * as maplibregl from 'maplibre-gl'
import { SHEETS, type Sheet } from '../../../config/notices.ts'
import { getRegion, isRasterRegion } from '../../../config/regions.ts'
import { bus } from '../../../core/events.ts'
import { store } from '../../../core/state.ts'
import { setMapMode } from '../../../map/map-mode.ts'
import { goToSheet } from '../../../map/navigate.ts'
import { focusSheet } from '../../../map/sheets-layer.ts'
import { mapScale } from '../../../utils/map-scale.ts'
import { findSheetAtPoint } from '../../../utils/sheet-at-point.ts'
import { filterSheetsInView } from '../../../utils/sheets-in-view.ts'
import { h } from '../dom.ts'
import type { TileParts } from '../shell.ts'

const SHEET_MIN_ZOOM = 9.6
const SCALE_TARGET_PX = 140

/** Scale, and the printed sheet at the centre of the map with its actions. */
export function setupPosition(map: maplibregl.Map, tile: TileParts): void {
  const ratio = h('p', { class: 'echelle-grande' })
  const bar = h('span', { class: 'echelle-barre' })
  const length = h('span', { class: 'echelle-km' })
  const here = h('div', { class: 'feuille-ici' })
  tile.body.replaceChildren(ratio, h('div', { class: 'echelle' }, bar, length), here)

  let shownKey = ''

  const sheetsInView = (regionId: string): number => {
    const b = map.getBounds()
    const only = regionId === 'france' ? undefined : regionId
    return filterSheetsInView(SHEETS, [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], only)
      .length
  }

  const renderSheet = (sheet: Sheet, local: boolean): void => {
    const toggleLabel = local ? 'Carte interactive' : 'Feuille imprimée'
    here.replaceChildren(
      h('span', { class: 'feuille-num' }, `Feuille ${sheet.sheet}`),
      h('strong', {}, sheet.name),
      h(
        'span',
        { class: 'actions' },
        h('a', { href: sheet.url, target: '_blank', rel: 'noopener noreferrer' }, 'Notice PDF'),
        Object.assign(h('button', { type: 'button' }, 'Cadrer'), {
          onclick: () => void goToSheet(map, sheet),
        }),
        Object.assign(h('button', { type: 'button' }, toggleLabel), {
          onclick: () => setMapMode(map, local ? 'national' : 'local'),
        })
      )
    )
  }

  const renderRegion = (regionId: string, raster: boolean): void => {
    const n = raster ? 0 : sheetsInView(regionId)
    here.replaceChildren(
      ...(raster
        ? []
        : [h('span', { class: 'feuille-num' }, `${n} feuille${n > 1 ? 's' : ''} au 1/50 000`)]),
      h('strong', {}, getRegion(regionId)?.name ?? '')
    )
  }

  const update = (): void => {
    const c = map.getCenter()
    const scale = mapScale(c.lat, map.getZoom(), SCALE_TARGET_PX)
    ratio.textContent = scale.ratio
    length.textContent = scale.label
    bar.style.width = `${scale.px}px`

    const { regionId, mode } = store.getState()
    const raster = isRasterRegion(regionId)
    const sheet =
      !raster && map.getZoom() >= SHEET_MIN_ZOOM ? findSheetAtPoint(SHEETS, c.lng, c.lat) : null
    focusSheet(map, sheet?.sheet ?? null)

    const key = `${sheet?.sheet ?? ''}|${mode}|${regionId}`
    if (sheet) {
      if (key !== shownKey) renderSheet(sheet, mode === 'local')
    } else {
      // The sheet count follows the view, so it is rebuilt every time.
      renderRegion(regionId, raster)
    }
    shownKey = key
  }

  map.on('move', update)
  map.on('moveend', update)
  bus.on('region:loaded', update)
  bus.on('mode:change', update)
  update()
}
