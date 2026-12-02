import { describe, expect, it } from 'vitest'
import { displayNotation } from '../notation-display.ts'

describe('displayNotation', () => {
  it('converts a leading Symbol glyph to Greek', () => {
    expect(displayNotation('ã3CAF')).toBe('γ3CAF')
  })

  it('converts a glyph inside the notation', () => {
    expect(displayNotation('Lã1')).toBe('Lγ1')
  })

  it('converts several glyphs', () => {
    expect(displayNotation('âæñ')).toBe('βζρ')
    expect(displayNotation('ÃÆÑ')).toBe('ΓΖΡ')
  })

  it('leaves ASCII unchanged', () => {
    expect(displayNotation('c1c')).toBe('c1c')
  })

  it('handles the empty string', () => {
    expect(displayNotation('')).toBe('')
  })

  it('keeps the French e acute', () => {
    expect(displayNotation('j3bCaVal-Né')).toBe('j3bCaVal-Né')
  })

  it('leaves unmapped characters unchanged', () => {
    expect(displayNotation('¡1')).toBe('¡1')
    expect(displayNotation('û')).toBe('û')
  })

  it('is idempotent on correct Greek', () => {
    expect(displayNotation('γ3CAF')).toBe('γ3CAF')
    expect(displayNotation(displayNotation('ã3CAF'))).toBe('γ3CAF')
  })
})
