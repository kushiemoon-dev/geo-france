import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../../core/events.ts'
import { store } from '../../../core/state.ts'
import type { Isolation } from '../../../core/types.ts'
import { isolate } from '../../../map/highlight.ts'

export const sameTarget = (a: Isolation | null, b: Isolation | null): boolean =>
  a !== null && b !== null && a.prop === b.prop && a.value === b.value

/** Hover: shows a target alone on the map, without keeping it. */
export function previewIsolation(map: maplibregl.Map, target: Isolation): void {
  isolate(map, target)
}

/** End of a hover: back to the isolation the user kept, if any. */
export function restoreIsolation(map: maplibregl.Map): void {
  isolate(map, store.getState().isolated)
}

/** The one way to keep or lift an isolation: state, map and interface follow. */
export function setIsolation(map: maplibregl.Map, next: Isolation | null): void {
  store.setState({ isolated: next })
  isolate(map, next)
  bus.emit('isolation:change', { isolated: next })
}

/** Click: keeps the target, or lifts it when it was already the kept one. */
export function toggleIsolation(map: maplibregl.Map, target: Isolation): void {
  setIsolation(map, sameTarget(store.getState().isolated, target) ? null : target)
}

/** A new region or mode redraws the map: lift any isolation. */
export function setupIsolationReset(map: maplibregl.Map): void {
  const reset = (): void => {
    if (store.getState().isolated === null) return
    setIsolation(map, null)
  }
  bus.on('region:loaded', reset)
  bus.on('mode:change', reset)
}

/**
 * Updates the pressed state of the isolation buttons of a list in place, so the
 * button a keyboard user just activated keeps its focus.
 */
export function syncPressed(root: HTMLElement, prop: Isolation['prop'], dataKey: string): void {
  const isolated = store.getState().isolated
  root.querySelectorAll<HTMLElement>(`[data-${dataKey}]`).forEach((button) => {
    const pressed = sameTarget(isolated, { prop, value: button.dataset[dataKey]! })
    button.setAttribute('aria-pressed', String(pressed))
  })
  const list = root.matches('ul') ? root : root.querySelector('ul')
  list?.classList.toggle('isole', isolated?.prop === prop)
}

/** Rebuilds a list and puts the focus back on the button that had it. */
export function preserveFocus(root: HTMLElement, dataKey: string, rebuild: () => void): void {
  const active = document.activeElement
  const wanted =
    active instanceof HTMLElement && root.contains(active) ? active.dataset[dataKey] : undefined
  rebuild()
  if (wanted === undefined) return
  root
    .querySelectorAll<HTMLElement>(`[data-${dataKey}]`)
    .forEach(
      (button) => button.dataset[dataKey] === wanted && button.focus({ preventScroll: true })
    )
}
