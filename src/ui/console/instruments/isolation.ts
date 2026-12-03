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

/** Click: keeps the target, or lifts it when it was already the kept one. */
export function toggleIsolation(map: maplibregl.Map, target: Isolation): void {
  const next = sameTarget(store.getState().isolated, target) ? null : target
  store.setState({ isolated: next })
  isolate(map, next)
}

/** A new region or mode redraws the map: lift any isolation. */
export function setupIsolationReset(map: maplibregl.Map): void {
  const reset = (): void => {
    store.setState({ isolated: null })
    isolate(map, null)
  }
  bus.on('region:loaded', reset)
  bus.on('mode:change', reset)
}
