import { describe, it, expect } from 'vitest'
import { mapScale, formatCoords } from '../map-scale.ts'

describe('mapScale', () => {
  it('computes a round bar length', () => {
    const s = mapScale(48.27, 11.5, 120)
    expect(s).not.toHaveProperty('ratio')
    expect(s.px).toBeGreaterThan(0)
    expect(s.px).toBeLessThanOrEqual(120)
    expect(s.label).toMatch(/^(1|2|5)0* (m|km)$/)
  })

  it('switches to km above 1000 m', () => {
    expect(mapScale(46, 6, 120).label).toMatch(/km$/)
  })
})

describe('formatCoords', () => {
  it('formats north/west coordinates', () => {
    expect(formatCoords(-3.5616, 48.2686)).toBe('48,2686° N  3,5616° O')
  })

  it('formats south/east coordinates', () => {
    expect(formatCoords(55.5, -21.1)).toBe('21,1000° S  55,5000° E')
  })
})
