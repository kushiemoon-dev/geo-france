import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import type { Isolation } from '../../core/types.ts'
import { AGE_UNITS } from '../../utils/age-units.ts'
import { displayNotation } from '../../utils/notation-display.ts'
import { ROCK_TYPE_INFO, type RockType } from '../../utils/rock-type.ts'
import { h } from './dom.ts'
import { setIsolation } from './instruments/isolation.ts'

function nameOf({ prop, value }: Isolation): string {
  if (prop === 'AGE_UNIT') {
    const label = AGE_UNITS.find((u) => u.key === value)?.label ?? value
    return label.replace(/ \(.*\)$/, '')
  }
  return prop === 'ROCK_TYPE'
    ? (ROCK_TYPE_INFO[value as RockType]?.label ?? value)
    : displayNotation(value)
}

/** A kept isolation outlives the closed panel: say so on the map, with a way to lift it. */
export function setupIsolationBadge(map: maplibregl.Map, mapEl: HTMLElement): void {
  const text = h('span', {})
  const lift = h('button', { type: 'button' }, 'Lever l’isolation')
  lift.addEventListener('click', () => setIsolation(map, null))
  const badge = h('div', { class: 'pastille-isolation', role: 'status', hidden: true }, text, lift)
  mapEl.append(badge)

  bus.on('isolation:change', ({ isolated }) => {
    badge.hidden = isolated === null
    if (isolated) text.textContent = `Isolé : ${nameOf(isolated)}`
  })
  const kept = store.getState().isolated
  if (kept) {
    badge.hidden = false
    text.textContent = `Isolé : ${nameOf(kept)}`
  }
}
