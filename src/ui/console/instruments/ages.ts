import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../../core/events.ts'
import { store } from '../../../core/state.ts'
import type { Isolation } from '../../../core/types.ts'
import { contrastText } from '../../../utils/contrast.ts'
import { AGE_UNITS, type AgeUnit } from '../../../utils/age-units.ts'
import { nestUnits, type AgeNode, type AgeShare } from '../../../utils/age-tree.ts'
import { formatMa, percent } from '../../../utils/format.ts'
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
import { tweenNumber } from './tween.ts'

const UNDATED_COLOR = '#b3b3b3'
const MIN_UNDATED_SHARE = 0.005

const targetOf = (el: HTMLElement): Isolation => ({ prop: 'AGE_UNIT', value: el.dataset.unit! })

function row(
  label: string,
  share: number,
  color: string,
  width: number,
  extra: Record<string, string> = {}
): HTMLElement {
  const bar = h('span', { class: 'age-barre' })
  const attrs = { class: 'age', ...extra }
  const content = [
    h('span', { class: 'age-nom' }, label),
    bar,
    h('span', { class: 'age-part' }, percent(share)),
  ]
  const el =
    'data-unit' in extra
      ? h('button', { type: 'button', ...attrs }, ...content)
      : h('div', attrs, ...content)
  el.style.setProperty('--c', color)
  el.style.setProperty('--t', contrastText(color))
  el.style.setProperty('--l', `${width.toFixed(1)}%`)
  return el
}

/** Ages present in the view, hover to isolate on the map, click to keep. */
export function setupAges(map: maplibregl.Map, tile: TileParts): void {
  const count = h('b', {}, '0')
  const word = h('span', {}, ' périodes')
  tile.title.replaceChildren('Âges dans la vue, ', count, word)

  const build = (view: ViewContent): void => {
    const periods = nestUnits(view.units)
    tweenNumber(count, periods.length)
    word.textContent = periods.length === 1 ? ' période' : ' périodes'
    const hasUndated = view.undated > MIN_UNDATED_SHARE
    const note =
      unavailableNote() ??
      (view.units.length === 0 && !hasUndated ? 'Aucune formation dans la vue.' : null)
    if (note) {
      tile.body.replaceChildren(h('p', { class: 'instrument-note' }, note))
      return
    }
    const max = Math.max(...periods.map((p) => p.share), view.undated, 0.01)
    const isolated = store.getState().isolated
    // Under its period a sub-unit drops the period name: "Jurassique sup." gives "sup.".
    const shortLabel = (unit: AgeUnit): string => {
      const label = unit.label.replace(/ \(.*\)$/, '')
      const parent = AGE_UNITS.find((u) => u.key === unit.parent)?.label
      return parent && label.startsWith(`${parent} `) ? label.slice(parent.length + 1) : label
    }
    const unitRow = ({ unit, share }: AgeShare): HTMLElement =>
      row(shortLabel(unit), share, unit.color, (share / max) * 100, {
        'data-unit': unit.key,
        'aria-pressed': String(sameTarget(isolated, { prop: 'AGE_UNIT', value: unit.key })),
        title: `${unit.label}, ${formatMa(unit.startMa, unit.endMa)}`,
      })
    const periodItem = (node: AgeNode): HTMLElement => {
      const subs = node.children.map((child) => h('li', {}, unitRow(child)))
      if (node.children.length > 0 && node.own > 0) {
        subs.push(
          h('li', {}, row('indifférencié', node.own, node.unit.color, (node.own / max) * 100))
        )
      }
      return h(
        'li',
        {},
        unitRow(node),
        ...(subs.length > 0 ? [h('ul', { class: 'sous-ages' }, ...subs)] : [])
      )
    }
    const items = periods.map(periodItem)
    if (hasUndated) {
      const rocks = view.undatedRocks.map(({ label, share }) =>
        h('li', {}, row(label, share, UNDATED_COLOR, (share / max) * 100))
      )
      items.push(
        h(
          'li',
          { class: 'non-date' },
          row('Non daté par le BRGM', view.undated, UNDATED_COLOR, (view.undated / max) * 100),
          ...(rocks.length > 0 ? [h('ul', { class: 'sous-ages' }, ...rocks)] : [])
        )
      )
    }
    const list = h(
      'ul',
      { class: `ages mesure${isolated?.prop === 'AGE_UNIT' ? ' isole' : ''}` },
      ...items
    )
    tile.body.replaceChildren(h('p', { class: 'instrument-unite' }, 'en % de la surface'), list)
  }

  const unitButton = (e: Event): HTMLElement | null =>
    (e.target as HTMLElement).closest<HTMLElement>('[data-unit]')

  tile.body.addEventListener('mouseover', (e) => {
    const button = unitButton(e)
    if (button) previewIsolation(map, targetOf(button))
  })
  tile.body.addEventListener('mouseleave', () => restoreIsolation(map))
  tile.body.addEventListener('click', (e) => {
    const button = unitButton(e)
    if (!button) return
    toggleIsolation(map, targetOf(button))
    // In place: rebuilding would drop the focus of the button just activated.
    syncPressed(tile.body, 'AGE_UNIT', 'unit')
  })

  bus.on('view:change', (view) => preserveFocus(tile.body, 'unit', () => build(view)))
  bus.on('isolation:change', () => syncPressed(tile.body, 'AGE_UNIT', 'unit'))
}
