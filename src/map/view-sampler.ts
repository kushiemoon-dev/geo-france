import type * as maplibregl from 'maplibre-gl'
import { AGE_UNITS, formationAge, type AgeUnit } from '../utils/age-units.ts'
import { displayNotation } from '../utils/notation-display.ts'
import { readableName } from '../utils/readable-name.ts'
import { gridPoints, summariseSamples, type ViewContent } from '../utils/view-content.ts'
import type { LineCoords } from '../utils/rose.ts'
import { activeLayers, isVectorMode } from './active-layers.ts'

const FINE_GRID = { cols: 24, rows: 16 }
// The France view stacks 13 regions: each query costs far more, so sample coarser
// (measured 260 ms for the fine grid against a 120 ms budget).
const COARSE_GRID = { cols: 16, rows: 10 }
const MAX_REGIONS_FINE = 3

// ponytail: a point grid, a few percent of precision is enough for a legend.
// Switch to an area computation if exact proportions are ever needed.
export function sampleView(map: maplibregl.Map): ViewContent {
  const layers = isVectorMode() ? activeLayers(map, ['geology-fill']) : []
  if (layers.length === 0) return summariseSamples([])
  const { width, height } = map.getCanvas().getBoundingClientRect()
  const { cols, rows } = layers.length > MAX_REGIONS_FINE ? COARSE_GRID : FINE_GRID
  const samples = gridPoints(width, height, cols, rows).map(
    (point) => map.queryRenderedFeatures(point, { layers })[0]?.properties ?? null
  )
  return summariseSamples(samples)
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
