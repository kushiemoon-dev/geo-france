import { describe, it, expect } from 'vitest'
import { AGE_UNITS } from '../age-units.ts'
import { contrastText } from '../contrast.ts'

// WCAG relative luminance and contrast ratio.
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const channel = (v: number): number => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}
const ratio = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe('contrastText accessibility', () => {
  it('reaches WCAG AA (4.5:1) on every age unit colour, light and dark text alike', () => {
    const failures = AGE_UNITS.map((u) => ({
      key: u.key,
      color: u.color,
      ratio: ratio(u.color, contrastText(u.color)),
    })).filter((r) => r.ratio < 4.5)
    expect(failures).toEqual([])
  })

  it('also holds for the neutral colours used for undated formations', () => {
    for (const color of ['#b3b3b3', '#CCCCCC']) {
      expect(ratio(color, contrastText(color))).toBeGreaterThanOrEqual(4.5)
    }
  })
})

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
