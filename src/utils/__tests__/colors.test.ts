import { describe, it, expect } from 'vitest'
import { buildColorExpression, LEGEND_PERIODS } from '../colors.ts'
import { AGE_UNITS } from '../age-units.ts'
import { SORTED_RULES } from '../geology-data.ts'

const NEUTRAL = '#CCCCCC'
const colorOf = (key: string): string => AGE_UNITS.find((u) => u.key === key)!.color

type Expr = unknown[]
const top = buildColorExpression() as Expr
const matchExpr = top[2] as Expr
const notationCase = top[3] as Expr

function evalCondition(cond: unknown[], notation: string): boolean {
  if (cond[0] !== '==') return false
  const len = (cond[1] as unknown[])[3] as number
  return notation.slice(0, len) === (cond[2] as string)
}

// Colour of a tile feature without AGE_UNIT: the notation branch
function byNotation(notation: string): string {
  for (let i = 1; i < notationCase.length - 1; i += 2) {
    if (evalCondition(notationCase[i] as unknown[], notation)) return notationCase[i + 1] as string
  }
  return notationCase[notationCase.length - 1] as string
}

// Colour of a tile feature with AGE_UNIT: the match branch
function byAgeUnit(key: string): string {
  const pairs = matchExpr.slice(2, -1)
  for (let i = 0; i < pairs.length; i += 2) if (pairs[i] === key) return pairs[i + 1] as string
  return matchExpr[matchExpr.length - 1] as string
}

describe('buildColorExpression, structure', () => {
  it('uses AGE_UNIT when present, otherwise the notation', () => {
    expect(top[0]).toBe('case')
    expect(top[1]).toEqual(['has', 'AGE_UNIT'])
    expect(matchExpr.slice(0, 2)).toEqual(['match', ['get', 'AGE_UNIT']])
    expect(notationCase[0]).toBe('case')
  })

  it('gives each AGE_UNIT the colour of the unit table', () => {
    for (const unit of AGE_UNITS) expect(byAgeUnit(unit.key)).toBe(unit.color)
    expect(matchExpr[matchExpr.length - 1]).toBe(NEUTRAL)
  })

  it('gives an unknown AGE_UNIT the neutral colour', () => {
    expect(byAgeUnit('inconnu')).toBe(NEUTRAL)
  })

  it('keeps the notation branch within the rule count plus the units', () => {
    const branches = (notationCase.length - 2) / 2
    expect(branches).toBeLessThanOrEqual(123 + AGE_UNITS.length)
    expect(branches).toBe(SORTED_RULES.length + 1)
  })
})

describe('buildColorExpression, notation fallback (tiles without AGE_UNIT)', () => {
  const cases: Array<[string, string[]]> = [
    ['brioverien', ['b', 'b1', 'bk', 'b(1)', 'b-o1S', 'bâL', 'bkæ', 'b2-3s', 'bS1-2(s)', 'bKO2']],
    ['brioverien', ['(b2-r)LM']],
    ['jurassique-inf', ['Lã', 'Lã1-2K', 'LMz', 'LMz-T']],
    ['jurassique-moy', ['j3']],
    ['jurassique-sup', ['j7', 'J6', 'J6a1']],
    ['cretace-inf', ['n', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n1-4']],
    ['cretace-sup', ['c2']],
    ['paleogene', ['e5']],
    ['miocene', ['M', 'M1-2', 'MG', 'My', 'Mv', 'Mx', 'Mp']],
    ['quaternaire', ['Q', 'QS', 'Qbr', 'G', 'Gy', 'Gz', 'J', 'Jz', 'T', 'H', 'SGH', 'Fz', 'B-LPS']],
  ]
  for (const [key, notations] of cases) {
    it(`${notations.join(', ')} give ${key}`, () => {
      for (const n of notations) expect(byNotation(n), n).toBe(colorOf(key))
    })
  }

  it('gives neutral to formations without age: crystalline, marine, ambiguous codes', () => {
    const noAge = [
      'ï',
      'ï1',
      'aã',
      'aã1t',
      'ã4',
      'ä',
      'ë',
      'û',
      'Ù',
      'äM',
      'Mz',
      'MzG',
      'HYDRO',
      'A',
      'B',
      'P',
      'zzz999',
    ]
    for (const n of noAge) expect(byNotation(n), n).toBe(NEUTRAL)
  })
})

describe('LEGEND_PERIODS', () => {
  const labels = LEGEND_PERIODS.map((p) => p.label)

  it('is derived from AGE_UNITS, same order and colours', () => {
    expect(LEGEND_PERIODS).toEqual(AGE_UNITS.map(({ label, color }) => ({ label, color })))
  })

  it('no longer lists crystalline rocks', () => {
    expect(labels).not.toContain('Roches cristallines')
  })

  it('lists the Precambrian and recent units', () => {
    for (const l of ['Holocène', 'Pléistocène', 'Pliocène', 'Miocène']) expect(labels).toContain(l)
    expect(labels.some((l) => l.startsWith('Icartien'))).toBe(true)
  })

  it('gives a Carboniferous and a Permian granite distinct colours', () => {
    expect(colorOf('carbonifere')).not.toBe(colorOf('permien'))
  })
})
