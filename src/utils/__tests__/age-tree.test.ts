import { describe, it, expect } from 'vitest'
import { AGE_UNITS } from '../age-units.ts'
import { nestUnits } from '../age-tree.ts'

const unit = (key: string) => AGE_UNITS.find((u) => u.key === key)!

describe('nestUnits', () => {
  const nodes = nestUnits([
    { unit: unit('holocene'), share: 0.1 },
    { unit: unit('pleistocene'), share: 0.2 },
    { unit: unit('quaternaire'), share: 0.05 },
    { unit: unit('miocene'), share: 0.1 },
  ])

  it('groups sub-units under their period and adds the parent missing from the view', () => {
    expect(nodes.map((n) => n.unit.key)).toEqual(['quaternaire', 'neogene'])
    const [quat, neo] = nodes
    expect(quat!.share).toBeCloseTo(0.35)
    expect(quat!.own).toBeCloseTo(0.05)
    expect(quat!.children.map((c) => c.unit.key)).toEqual(['holocene', 'pleistocene'])
    expect(neo!.share).toBeCloseTo(0.1)
    expect(neo!.own).toBe(0)
    expect(neo!.children.map((c) => c.unit.key)).toEqual(['miocene'])
  })

  it('keeps a period without sub-units as a plain root', () => {
    const [carb] = nestUnits([{ unit: unit('carbonifere'), share: 0.4 }])
    expect(carb).toMatchObject({ share: 0.4, own: 0.4, children: [] })
  })

  it('returns nothing for an empty view', () => {
    expect(nestUnits([])).toEqual([])
  })
})
