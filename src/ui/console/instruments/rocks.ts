import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../../core/events.ts'
import type { Isolation } from '../../../core/types.ts'
import { percent } from '../../../utils/format.ts'
import { ROCK_TYPE_INFO } from '../../../utils/rock-type.ts'
import type { ViewContent } from '../../../utils/view-content.ts'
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
import { store } from '../../../core/state.ts'

const patternLegend = (): string =>
  Object.values(ROCK_TYPE_INFO)
    .map(({ label, pattern }) => `${label} : ${pattern}`)
    .join(' · ')

const targetOf = (el: HTMLElement): Isolation => ({ prop: 'ROCK_TYPE', value: el.dataset.rock! })

/** Rock types in the view, and what the patterns drawn on the map mean. */
export function setupRocks(map: maplibregl.Map, tile: TileParts): void {
  const render = (view: ViewContent): void => {
    const note = unavailableNote()
    const max = Math.max(...view.rocks.map((r) => r.share), 0.01)
    const isolated = store.getState().isolated
    const content = note
      ? h('p', { class: 'instrument-note' }, note)
      : h(
          'ul',
          { class: `roches mesure${isolated?.prop === 'ROCK_TYPE' ? ' isole' : ''}` },
          ...view.rocks.map((r) => {
            const parts = [
              h('span', { class: 'roche-nom' }, r.label),
              h('span', { class: 'roche-barre' }),
              h('span', { class: 'roche-part' }, percent(r.share)),
            ]
            // Only the types drawn on the map can be isolated.
            const row =
              r.key in ROCK_TYPE_INFO
                ? h(
                    'button',
                    {
                      class: 'roche',
                      type: 'button',
                      'data-motif': r.key,
                      'data-rock': r.key,
                      'aria-pressed': String(
                        sameTarget(isolated, { prop: 'ROCK_TYPE', value: r.key })
                      ),
                    },
                    ...parts
                  )
                : h('div', { class: 'roche', 'data-motif': r.key }, ...parts)
            row.style.setProperty('--l', `${((r.share / max) * 100).toFixed(1)}%`)
            return h('li', {}, row)
          })
        )
    const unit = note ? [] : [h('p', { class: 'instrument-unite' }, 'en % de la surface')]
    tile.body.replaceChildren(...unit, content, h('p', { class: 'motifs' }, patternLegend()))
  }

  const rockButton = (e: Event): HTMLElement | null =>
    (e.target as HTMLElement).closest<HTMLElement>('[data-rock]')

  tile.body.addEventListener('mouseover', (e) => {
    const button = rockButton(e)
    if (button) previewIsolation(map, targetOf(button))
  })
  tile.body.addEventListener('mouseleave', () => restoreIsolation(map))
  tile.body.addEventListener('click', (e) => {
    const button = rockButton(e)
    if (!button) return
    toggleIsolation(map, targetOf(button))
    // In place: rebuilding would drop the focus of the button just activated.
    syncPressed(tile.body, 'ROCK_TYPE', 'rock')
  })

  bus.on('view:change', (view) => preserveFocus(tile.body, 'rock', () => render(view)))
  bus.on('isolation:change', () => syncPressed(tile.body, 'ROCK_TYPE', 'rock'))
}
