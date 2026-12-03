import { describe, it, expect } from 'vitest'
import { readableName } from '../readable-name.ts'

describe('readableName', () => {
  it('uses the parenthesised formation name and keeps the lithology line', () => {
    expect(
      readableName(
        'Schistes parfois ardoisiers et grauwackes micacées (Formation de Pont-Buis). Viséen supérieur - Namurien'
      )
    ).toEqual({
      name: 'Formation de Pont-Buis',
      lithoLine: 'Schistes parfois ardoisiers et grauwackes micacées',
    })
  })

  it('takes the first clause when it is short enough', () => {
    expect(
      readableName(
        'Colluvions, colluvions de tête, de versants et de fond de vallons et vallées, coulées de "head" asociées. Holocène'
      )
    ).toEqual({
      name: 'Colluvions',
      lithoLine:
        'Colluvions de tête, de versants et de fond de vallons et vallées, coulées de "head" asociées',
    })
  })

  it('returns the whole first clause when it fits in 46 characters', () => {
    expect(readableName('Granite à biotite. Carbonifère')).toEqual({
      name: 'Granite à biotite',
      lithoLine: '',
    })
  })

  it('cuts a long head on a word boundary with an ellipsis', () => {
    const long =
      'Alternance de grès fins feldspathiques micacés laminés et de siltites noires finement stratifiées'
    const { name, lithoLine } = readableName(long)
    expect(name.endsWith('…')).toBe(true)
    expect(name.length).toBeLessThanOrEqual(57)
    expect(lithoLine).toBe(long)
  })

  it('returns empty strings for an empty description', () => {
    expect(readableName('')).toEqual({ name: '', lithoLine: '' })
    expect(readableName('   ')).toEqual({ name: '', lithoLine: '' })
  })
})
