import { bus } from '../../../core/events.ts'
import { percent } from '../../../utils/format.ts'
import { ROCK_TYPE_INFO } from '../../../utils/rock-type.ts'
import type { ViewContent } from '../../../utils/view-content.ts'
import { h } from '../dom.ts'
import type { TileParts } from '../shell.ts'
import { unavailableNote } from './availability.ts'

const patternLegend = (): string =>
  Object.values(ROCK_TYPE_INFO)
    .map(({ label, pattern }) => `${label} : ${pattern}`)
    .join(' · ')

/** Rock types in the view, and what the patterns drawn on the map mean. */
export function setupRocks(tile: TileParts): void {
  const render = (view: ViewContent): void => {
    const note = unavailableNote()
    const max = Math.max(...view.rocks.map((r) => r.share), 0.01)
    const content = note
      ? h('p', { class: 'instrument-note' }, note)
      : h(
          'ul',
          { class: 'roches mesure' },
          ...view.rocks.map((r) => {
            const row = h(
              'li',
              { class: 'roche', 'data-motif': r.key },
              h('span', { class: 'roche-nom' }, r.label),
              h('span', { class: 'roche-barre' }),
              h('span', { class: 'roche-part' }, percent(r.share))
            )
            row.style.setProperty('--l', `${((r.share / max) * 100).toFixed(1)}%`)
            return row
          })
        )
    tile.body.replaceChildren(content, h('p', { class: 'motifs' }, patternLegend()))
  }
  bus.on('view:change', render)
}
