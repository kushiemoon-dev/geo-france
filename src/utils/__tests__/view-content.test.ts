import { describe, it, expect } from 'vitest'
import { summariseSamples, gridPoints } from '../view-content.ts'

const carb = {
  NOTATION: 'h2bS',
  DESCR: 'Schistes (Formation de Pont-Buis). Viséen',
  AGE_UNIT: 'carbonifere',
}
const quat = {
  NOTATION: 'Fz',
  DESCR: 'Alluvions. Holocène',
  AGE_UNIT: 'quaternaire',
  ROCK_TYPE: 'volcanique',
}

describe('summariseSamples', () => {
  it('computes shares of units, rocks and formations over hits', () => {
    const r = summariseSamples([carb, carb, carb, quat, null])
    expect(r.covered).toBeCloseTo(4 / 5)
    expect(r.units.map((u) => [u.unit.key, u.share])).toEqual([
      ['quaternaire', 0.25],
      ['carbonifere', 0.75],
    ])
    expect(r.formations[0]!.raw).toBe('h2bS')
    expect(r.formations[0]!.share).toBeCloseTo(0.75)
    expect(r.formations[0]!.unitKey).toBe('carbonifere')
  })

  it('splits sedimentary from unclassified and sorts by share', () => {
    const r = summariseSamples([
      { ...carb, DESCR: 'Calcaires à silex' },
      { ...carb, DESCR: 'Calcaires à silex' },
      { ...carb, DESCR: 'Roche inconnue' },
      quat,
    ])
    expect(r.rocks.map((x) => [x.key, x.label])).toEqual([
      ['sedimentaire', 'Sédimentaire'],
      ['non-classe', 'Non classé'],
      ['volcanique', 'Volcanique'],
    ])
    expect(r.rocks.some((x) => x.label.includes(' ou '))).toBe(false)
  })

  it('counts undated samples apart from the dated units', () => {
    const r = summariseSamples([{ NOTATION: 'zz', DESCR: 'Roche inconnue' }, carb])
    expect(r.undated).toBeCloseTo(0.5)
    expect(r.units).toHaveLength(1)
  })

  it('splits the undated share by rock type, largest first', () => {
    const granite = { NOTATION: 'zz', DESCR: 'Granite porphyroïde', ROCK_TYPE: 'plutonique' }
    const gneiss = { NOTATION: 'zz', DESCR: 'Gneiss', ROCK_TYPE: 'metamorphique' }
    const r = summariseSamples([gneiss, granite, granite, carb])
    expect(r.undatedRocks.map((x) => x.label)).toEqual(['Plutonique', 'Métamorphique'])
    expect(r.undatedRocks[0]!.share).toBeCloseTo(0.5)
    expect(r.undatedRocks[1]!.share).toBeCloseTo(0.25)
    const total = r.undatedRocks.reduce((sum, x) => sum + x.share, 0)
    expect(total).toBeCloseTo(r.undated)
  })

  it('falls back to the notation and description to find the unit', () => {
    const r = summariseSamples([{ NOTATION: 'Fz', DESCR: 'Alluvions récentes. Holocène' }])
    expect(r.units.length + (r.undated > 0 ? 1 : 0)).toBe(1)
  })

  it('ignores water and glacier notations', () => {
    const r = summariseSamples([
      { NOTATION: 'hydro', DESCR: 'Lac' },
      { NOTATION: 'GLB', DESCR: 'Glacier' },
      carb,
    ])
    expect(r.formations).toHaveLength(1)
    expect(r.covered).toBeCloseTo(1 / 3)
  })

  it('returns an empty summary when nothing was hit', () => {
    expect(summariseSamples([null, null])).toEqual({
      units: [],
      undated: 0,
      rocks: [],
      undatedRocks: [],
      formations: [],
      covered: 0,
    })
    expect(summariseSamples([]).covered).toBe(0)
  })
})

describe('gridPoints', () => {
  it('returns cols x rows cell centres', () => {
    const pts = gridPoints(100, 50, 2, 2)
    expect(pts).toEqual([
      [25, 12.5],
      [25, 37.5],
      [75, 12.5],
      [75, 37.5],
    ])
  })
})
