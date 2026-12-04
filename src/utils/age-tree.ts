import { AGE_UNITS, type AgeUnit } from './age-units.ts'

export interface AgeShare {
  unit: AgeUnit
  share: number
}

export interface AgeNode extends AgeShare {
  /** Share of the period itself, apart from its sub-units. */
  own: number
  children: AgeShare[]
}

/**
 * Periods with their sub-units. A parent absent from the view still appears
 * when one of its sub-units does (its own share is then 0). Order of AGE_UNITS.
 */
export function nestUnits(units: readonly AgeShare[]): AgeNode[] {
  const shares = new Map(units.map((u) => [u.unit.key, u.share]))
  return AGE_UNITS.filter((u) => !u.parent).flatMap((unit) => {
    const own = shares.get(unit.key) ?? 0
    const children = AGE_UNITS.filter((c) => c.parent === unit.key && shares.has(c.key)).map(
      (c) => ({ unit: c, share: shares.get(c.key)! })
    )
    if (own === 0 && children.length === 0 && !shares.has(unit.key)) return []
    const share = children.reduce((sum, c) => sum + c.share, own)
    return [{ unit, share, own, children }]
  })
}
