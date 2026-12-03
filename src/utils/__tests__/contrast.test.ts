import { describe, it, expect } from 'vitest'
import { contrastText } from '../contrast.ts'

describe('contrastText', () => {
  it('returns dark text on light backgrounds', () => {
    expect(contrastText('#FFFF99')).toBe('#14171a')
    expect(contrastText('#ffffff')).toBe('#14171a')
  })

  it('returns white text on dark backgrounds', () => {
    expect(contrastText('#000000')).toBe('#ffffff')
    expect(contrastText('#812B92')).toBe('#ffffff')
  })
})
