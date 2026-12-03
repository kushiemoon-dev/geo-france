import type * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification } from 'maplibre-gl'
import { activeLayers, isVectorMode } from './active-layers.ts'
import { FILL_OPACITY } from './styles.ts'

const PATTERN_OPACITY = 0.5

export interface IsolateTarget {
  prop: 'AGE_UNIT' | 'NOTATION'
  value: string
}

const emphasise = (
  match: ExpressionSpecification,
  on: number,
  off: number
): ExpressionSpecification => ['case', match, on, off]

/** Dims everything but one age unit or formation; null restores the normal rendering. */
export function isolate(map: maplibregl.Map, target: IsolateTarget | null): void {
  if (!isVectorMode()) return
  const match: ExpressionSpecification | null = target
    ? ['==', ['get', target.prop], target.value]
    : null
  for (const fill of activeLayers(map, ['geology-fill'])) {
    map.setPaintProperty(fill, 'fill-opacity', match ? emphasise(match, 0.95, 0.08) : FILL_OPACITY)
    const pattern = fill.replace('geology-fill', 'rock-pattern')
    if (map.getLayer(pattern)) {
      map.setPaintProperty(
        pattern,
        'fill-opacity',
        match ? emphasise(match, PATTERN_OPACITY, 0.04) : PATTERN_OPACITY
      )
    }
  }
}
