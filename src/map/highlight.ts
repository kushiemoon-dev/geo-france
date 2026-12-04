import type * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification } from 'maplibre-gl'
import { store } from '../core/state.ts'
import type { Isolation } from '../core/types.ts'
import { AGE_UNITS } from '../utils/age-units.ts'
import { activeLayers, isVectorMode } from './active-layers.ts'
import { FILL_OPACITY } from './styles.ts'

const PATTERN_OPACITY = 0.5

// Opacity of the other formations (fill, pattern) for each isolation setting.
const OTHERS = {
  estompe: { fill: 0.15, pattern: 0.12 },
  invisible: { fill: 0, pattern: 0 },
} as const

// A parent age (Quaternaire) isolates its sub-units too (Pléistocène, Holocène).
function matchOf(target: Isolation): ExpressionSpecification {
  if (target.prop !== 'AGE_UNIT') return ['==', ['get', target.prop], target.value]
  const keys = [
    target.value,
    ...AGE_UNITS.filter((u) => u.parent === target.value).map((u) => u.key),
  ]
  return ['in', ['get', 'AGE_UNIT'], ['literal', keys]]
}

const emphasise = (
  match: ExpressionSpecification,
  on: number,
  off: number
): ExpressionSpecification => ['case', match, on, off]

/**
 * Dims everything but one age unit or formation; null restores the normal
 * rendering. Formations the user turned off stay off: nothing to isolate then.
 */
export function isolate(map: maplibregl.Map, target: Isolation | null): void {
  if (!isVectorMode()) return
  const formationsHidden = store.getState().layers['geology-fill'] === false
  if (formationsHidden && target) return
  const match = target ? matchOf(target) : null
  const others = OTHERS[store.getState().isolationDim]
  const base = formationsHidden ? 0 : FILL_OPACITY
  for (const fill of activeLayers(map, ['geology-fill'])) {
    map.setPaintProperty(fill, 'fill-opacity', match ? emphasise(match, 0.95, others.fill) : base)
    const pattern = fill.replace('geology-fill', 'rock-pattern')
    if (map.getLayer(pattern)) {
      map.setPaintProperty(
        pattern,
        'fill-opacity',
        match ? emphasise(match, PATTERN_OPACITY, others.pattern) : PATTERN_OPACITY
      )
    }
  }
}
