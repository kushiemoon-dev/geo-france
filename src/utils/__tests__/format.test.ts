import { describe, it, expect } from 'vitest'
import { formatMa, percent } from '../format.ts'

describe('formatMa', () => {
  it('writes the range with French decimals', () => {
    expect(formatMa(358.9, 298.9)).toBe('358,9 à 298,9 Ma')
    expect(formatMa(2.58, 0)).toBe('2,58 à 0 Ma')
  })
})

describe('percent', () => {
  it('rounds to a whole percent', () => {
    expect(percent(0.756)).toBe('76 %')
    expect(percent(1)).toBe('100 %')
  })

  it('says "< 1 %" below one percent, zero included', () => {
    expect(percent(0.004)).toBe('< 1 %')
    expect(percent(0)).toBe('< 1 %')
  })
})
