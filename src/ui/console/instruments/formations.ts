import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../../core/events.ts'
import { store } from '../../../core/state.ts'
import type { Isolation } from '../../../core/types.ts'
import { legendFeatures } from '../../../map/view-sampler.ts'
import { contrastText } from '../../../utils/contrast.ts'
import { percent } from '../../../utils/format.ts'
import {
  buildLegendEntries,
  capEntries,
  MAX_LEGEND_ROWS,
  type LegendEntry,
} from '../../../utils/legend-entries.ts'
import { readableName } from '../../../utils/readable-name.ts'
import type { ViewContent } from '../../../utils/view-content.ts'
import { isRasterRegion } from '../../../config/regions.ts'
import { h } from '../dom.ts'
import type { TileParts } from '../shell.ts'
import { unavailableNote } from './availability.ts'
import {
  preserveFocus,
  previewIsolation,
  restoreIsolation,
  sameTarget,
  syncPressed,
  toggleIsolation,
} from './isolation.ts'
import { tweenNumber } from './tween.ts'

// Below this zoom the sampled top 5 changes with a small pan: not worth showing.
// Measured 2026-12-04 (64x40 grid, Caen, Clermont-Ferrand, Paris, zooms 7 to 10, pan of 40 px):
// the top 3 is stable on all three sites from zoom 9 only.
export const FORMATIONS_MIN_ZOOM = 9
const TOP_FORMATIONS = 5
const NEUTRAL_COLOR = '#b3b3b3'
const EMPTY = 'Aucune formation dans la vue.'

const targetOf = (el: HTMLElement): Isolation => ({ prop: 'NOTATION', value: el.dataset.notation! })

function legendRow(entry: LegendEntry): HTMLElement {
  const swatch = h('span', { class: 'legend-swatch' })
  swatch.style.backgroundColor = entry.color
  return h(
    'div',
    { class: 'legend-item' },
    swatch,
    h('span', { class: 'legend-notation' }, entry.notation),
    h('span', { class: 'legend-label', title: entry.label }, entry.label)
  )
}

/**
 * Dominant formations of the view (hover to isolate, click to keep). In printed
 * mode the tile becomes the BRGM legend of the formations in view.
 */
export function setupFormations(map: maplibregl.Map, tile: TileParts): void {
  const count = h('b', {}, '0')

  const renderPrinted = (): void => {
    tile.title.textContent = 'Légende de la feuille'
    const { shown, hidden } = capEntries(buildLegendEntries(legendFeatures(map)), MAX_LEGEND_ROWS)
    if (shown.length === 0) {
      tile.body.replaceChildren(h('p', { class: 'instrument-note' }, EMPTY))
      return
    }
    const rows: HTMLElement[] = shown.map(legendRow)
    if (hidden > 0) {
      rows.push(
        h('div', { class: 'legend-more' }, `+${hidden} autres formations, zoomer pour détailler`)
      )
    }
    tile.body.replaceChildren(h('div', { class: 'legend-list' }, ...rows))
  }

  const renderDominant = (view: ViewContent): void => {
    if (map.getZoom() < FORMATIONS_MIN_ZOOM) {
      tile.title.textContent = 'Formations dominantes'
      tile.body.replaceChildren(
        h('p', { class: 'instrument-note' }, 'Zoomez pour voir les formations dominantes')
      )
      return
    }
    tile.title.replaceChildren('Formations dominantes, ', count, ' dans la vue')
    tweenNumber(count, view.formations.length)
    if (view.formations.length === 0) {
      tile.body.replaceChildren(h('p', { class: 'instrument-note' }, unavailableNote() ?? EMPTY))
      return
    }
    const colors = new Map(view.units.map(({ unit }) => [unit.key, unit.color]))
    const isolated = store.getState().isolated
    const items = view.formations.slice(0, TOP_FORMATIONS).map((f) => {
      const color = colors.get(f.unitKey) ?? NEUTRAL_COLOR
      const button = h(
        'button',
        {
          class: 'formation',
          type: 'button',
          'data-notation': f.raw,
          'aria-pressed': String(sameTarget(isolated, { prop: 'NOTATION', value: f.raw })),
        },
        h('b', {}, f.notation),
        h('span', {}, readableName(f.descr).name || 'Sans description'),
        h('i', {}, percent(f.share))
      )
      button.style.setProperty('--c', color)
      button.style.setProperty('--t', contrastText(color))
      return h('li', {}, button)
    })
    tile.body.replaceChildren(
      h('p', { class: 'instrument-unite' }, 'en % de la surface'),
      h(
        'ul',
        { class: `formations mesure${isolated?.prop === 'NOTATION' ? ' isole' : ''}` },
        ...items
      )
    )
  }

  const build = (view: ViewContent): void => {
    if (store.getState().mode === 'local' && !isRasterRegion(store.getState().regionId)) {
      renderPrinted()
    } else {
      renderDominant(view)
    }
  }

  const formationButton = (e: Event): HTMLElement | null =>
    (e.target as HTMLElement).closest<HTMLElement>('[data-notation]')

  tile.body.addEventListener('mouseover', (e) => {
    const button = formationButton(e)
    if (button) previewIsolation(map, targetOf(button))
  })
  tile.body.addEventListener('mouseleave', () => restoreIsolation(map))
  tile.body.addEventListener('click', (e) => {
    const button = formationButton(e)
    if (!button) return
    toggleIsolation(map, targetOf(button))
    // In place: rebuilding would drop the focus of the button just activated.
    syncPressed(tile.body, 'NOTATION', 'notation')
  })

  bus.on('view:change', (view) => preserveFocus(tile.body, 'notation', () => build(view)))
}
