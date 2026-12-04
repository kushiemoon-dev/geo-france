import type * as maplibregl from 'maplibre-gl'
import { AGE_UNITS, formationAge, type AgeUnit } from '../utils/age-units.ts'
import { displayNotation } from '../utils/notation-display.ts'
import { readableName } from '../utils/readable-name.ts'
import {
  gridPoints,
  summariseSamples,
  type Sample,
  type ViewContent,
} from '../utils/view-content.ts'
import type { LineCoords } from '../utils/rose.ts'
import { activeLayers, isVectorMode } from './active-layers.ts'

// Points read per slice never run longer than SLICE_MS (budget of 120 ms per slice),
// then the main thread is given back so that the map stays responsive.
const SLICE_MS = 100
// ponytail: a point grid, a few percent of precision is enough for a legend.
// Switch to an area computation if exact proportions are ever needed.
// Measured 2026-12-04 (1366x768, France view, headless Chromium): 64x40 is the first grid
// that shows Devonien, Silurien and Pliocene; a slice stays near 110 ms, the whole
// reading takes 2 to 3.5 s. Kept by decision after no smaller grid passed the 3-pan test.
export const SAMPLE_GRID = { cols: 64, rows: 40 }

const pause = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

/** Null when the signal is cancelled (the map moved on): the caller drops the result. */
export async function sampleView(
  map: maplibregl.Map,
  signal: AbortSignal,
  grid: { cols: number; rows: number } = SAMPLE_GRID
): Promise<ViewContent | null> {
  const layers = isVectorMode() ? activeLayers(map, ['geology-fill']) : []
  if (layers.length === 0) return summariseSamples([])
  const { width, height } = map.getCanvas().getBoundingClientRect()
  const points = gridPoints(width, height, grid.cols, grid.rows)
  const samples: Sample[] = []
  let next = 0
  while (next < points.length) {
    if (signal.aborted) return null
    const start = performance.now()
    do {
      samples.push(map.queryRenderedFeatures(points[next++]!, { layers })[0]?.properties ?? null)
    } while (next < points.length && performance.now() - start < SLICE_MS)
    if (next < points.length) await pause()
  }
  return signal.aborted ? null : summariseSamples(samples)
}

export interface Peek {
  unit: AgeUnit | null
  notation: string
  name: string
}

/** Age unit, code and readable name of the formation under a screen point. */
export function peekAt(map: maplibregl.Map, point: maplibregl.PointLike): Peek | null {
  const layers = isVectorMode() ? activeLayers(map, ['geology-fill']) : []
  if (layers.length === 0) return null
  const props = map.queryRenderedFeatures(point, { layers })[0]?.properties
  if (!props) return null
  const notation = String(props.NOTATION ?? '')
  const descr = String(props.DESCR ?? '')
  const key = typeof props.AGE_UNIT === 'string' ? props.AGE_UNIT : ''
  const unit = key
    ? (AGE_UNITS.find((u) => u.key === key) ?? null)
    : formationAge(notation, descr).unit
  return { unit, notation: displayNotation(notation), name: readableName(descr).name }
}

/**
 * Formations on screen whatever the mode: in printed mode the fills are
 * transparent but still queryable, which feeds the printed-map legend.
 */
export function legendFeatures(map: maplibregl.Map): { properties: Record<string, unknown> }[] {
  const layers = activeLayers(map, ['geology-fill'])
  return layers.length === 0 ? [] : map.queryRenderedFeatures({ layers })
}

/** Measured dips on screen, once per location. */
export function dipsInView(map: maplibregl.Map): { azimut: number; pendage: number }[] {
  const layers = isVectorMode() ? activeLayers(map, ['dip-points']) : []
  if (layers.length === 0) return []
  const seen = new Set<string>()
  const dips: { azimut: number; pendage: number }[] = []
  for (const f of map.queryRenderedFeatures({ layers })) {
    const azimut = Number(f.properties.AZIMUT)
    const pendage = Number(f.properties.PENDAGE)
    const key = f.geometry.type === 'Point' ? f.geometry.coordinates.join() : ''
    if (!Number.isFinite(azimut) || seen.has(key)) continue
    seen.add(key)
    dips.push({ azimut, pendage })
  }
  return dips
}

/** Fault and contact lines on screen, as arrays of coordinates. */
export function faultLinesInView(map: maplibregl.Map): LineCoords[] {
  const layers = isVectorMode() ? activeLayers(map, ['faults-major', 'faults-minor']) : []
  if (layers.length === 0) return []
  const lines = map.queryRenderedFeatures({ layers }).flatMap((f) => {
    const g = f.geometry
    if (g.type === 'LineString') return [g.coordinates]
    return g.type === 'MultiLineString' ? g.coordinates : []
  })
  // A fault cut by a tile border is returned once per tile: count identical lines once.
  const seen = new Set<string>()
  return lines.filter((line) => {
    const key = JSON.stringify(line)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
