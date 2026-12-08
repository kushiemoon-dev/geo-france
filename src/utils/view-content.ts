import { AGE_UNITS, formationAge, type AgeUnit } from './age-units.ts'
import { HYDRO_NOTATION } from './legend-entries.ts'
import { displayNotation } from './notation-display.ts'
import { isSedimentary, ROCK_TYPE_INFO } from './rock-type.ts'

export type Sample = Readonly<Record<string, unknown>> | null

export interface ViewFormation {
  notation: string
  raw: string
  descr: string
  unitKey: string
  share: number
}

export interface ViewContent {
  units: { unit: AgeUnit; share: number }[]
  undated: number
  rocks: { key: string; label: string; share: number }[]
  /** Rock types of the undated samples, on the same scale: their shares sum to `undated`. */
  undatedRocks: { key: string; label: string; share: number }[]
  formations: ViewFormation[]
  covered: number
}

const rockLabels: Readonly<Record<string, { label: string }>> = {
  ...ROCK_TYPE_INFO,
  sedimentaire: { label: 'Sédimentaire' },
  'non-classe': { label: 'Non classé' },
}

// Rock type of a sample: the tile value, else a client-side split by wording.
function rockKeyOf(props: Readonly<Record<string, unknown>>): string {
  if (typeof props.ROCK_TYPE === 'string' && props.ROCK_TYPE) return props.ROCK_TYPE
  return isSedimentary(text(props.DESCR)) ? 'sedimentaire' : 'non-classe'
}

const text = (value: unknown): string =>
  value === undefined || value === null ? '' : String(value)

function unitKeyOf(props: Readonly<Record<string, unknown>>): string {
  if (typeof props.AGE_UNIT === 'string' && props.AGE_UNIT) return props.AGE_UNIT
  return formationAge(text(props.NOTATION), text(props.DESCR)).unit?.key ?? ''
}

/** Cell centres of a cols x rows grid over a width x height canvas. */
export function gridPoints(
  width: number,
  height: number,
  cols: number,
  rows: number
): [number, number][] {
  const points: [number, number][] = []
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      points.push([((i + 0.5) * width) / cols, ((j + 0.5) * height) / rows])
    }
  }
  return points
}

const increment = (map: Map<string, number>, key: string): void => {
  map.set(key, (map.get(key) ?? 0) + 1)
}

const rockShares = (byRock: Map<string, number>, hits: number): ViewContent['rocks'] =>
  [...byRock.entries()]
    .map(([key, n]) => ({
      key,
      label: rockLabels[key]?.label ?? key,
      share: n / hits,
    }))
    .sort((a, b) => b.share - a.share)

/** Shares of ages, rock types and formations among point samples of the view. */
export function summariseSamples(samples: readonly Sample[]): ViewContent {
  const byUnit = new Map<string, number>()
  const byRock = new Map<string, number>()
  const undatedByRock = new Map<string, number>()
  const byFormation = new Map<
    string,
    { raw: string; descr: string; unitKey: string; hits: number }
  >()
  let hits = 0

  for (const props of samples) {
    if (!props || HYDRO_NOTATION.test(text(props.NOTATION))) continue
    hits++
    const unitKey = unitKeyOf(props)
    increment(byUnit, unitKey)
    const rockKey = rockKeyOf(props)
    increment(byRock, rockKey)
    if (unitKey === '') increment(undatedByRock, rockKey)
    const raw = text(props.NOTATION)
    const descr = text(props.DESCR)
    const id = `${raw}\u0000${descr}`
    const known = byFormation.get(id)
    if (known) known.hits++
    else byFormation.set(id, { raw, descr, unitKey, hits: 1 })
  }

  if (hits === 0) {
    return { units: [], undated: 0, rocks: [], undatedRocks: [], formations: [], covered: 0 }
  }

  return {
    units: AGE_UNITS.filter((u) => byUnit.has(u.key)).map((unit) => ({
      unit,
      share: byUnit.get(unit.key)! / hits,
    })),
    undated: (byUnit.get('') ?? 0) / hits,
    rocks: rockShares(byRock, hits),
    undatedRocks: rockShares(undatedByRock, hits),
    formations: [...byFormation.values()]
      .sort((a, b) => b.hits - a.hits)
      .map(({ raw, descr, unitKey, hits: n }) => ({
        notation: displayNotation(raw),
        raw,
        descr,
        unitKey,
        share: n / hits,
      })),
    covered: hits / samples.length,
  }
}
